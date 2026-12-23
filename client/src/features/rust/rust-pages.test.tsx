// ページに載せたコードだけを写していけば、アプリが組み立てられることを確かめる。
import { join, resolve } from "node:path";
import type { ComponentType, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  missingLines,
  straySpaces,
  type Written,
} from "@/features/course/pages-check";
import { getManualPages } from "@/lib/navigation";
import { readProject } from "./core/record-input";
import { STEP_FOLDERS } from "./core/step-files";

const TUTORIALS = resolve(import.meta.dirname, "../../../../tutorials/rust");
/** cargoが作るファイル。読者は書かない */
const MADE_BY_CARGO = new Set(["Cargo.lock", ".gitignore"]);

/** 描画したページが、部品に渡した値 */
const seen = vi.hoisted(() => ({
  path: "",
  folder: "",
  written: [] as Written[],
}));

vi.mock("@/features/course/ui/parts", async (original) => ({
  ...(await original<typeof import("@/features/course/ui/parts")>()),
  WriteCode: (props: Written) => {
    seen.written.push(props);
    return null;
  },
}));
vi.mock("./ui/StepFiles", () => ({
  default: ({ step }: { step: string }) => {
    seen.folder = step;
    return null;
  },
}));
vi.mock("./ui/RustPage", () => ({
  default: ({
    path,
    lead,
    children,
  }: {
    path: string;
    lead: ReactNode;
    children: ReactNode;
  }) => {
    seen.path = path;
    return (
      <>
        {lead}
        {children}
      </>
    );
  },
}));
vi.mock("@/contexts/OSContext", () => ({
  useOS: () => ({ selectedOS: "mac", setSelectedOS: () => {} }),
}));

const modules = import.meta.glob<{ default: ComponentType }>(
  "../../pages/rust/*/*.tsx",
);

const loaded = await Promise.all(
  Object.values(modules).map(async (load) => (await load()).default),
);
// 描画は同期で終わるので、部品に渡された値がページどうしで混ざらない
const rendered = loaded.map((Page) => {
  Object.assign(seen, { path: "", folder: "", written: [] });
  const html = renderToStaticMarkup(<Page />);
  return { html, ...seen };
});

describe("Rustのページ", () => {
  it("目次にある全ページを描画できる", () => {
    const paths = getManualPages("rust").map((page) => page.path);
    expect(rendered.map((page) => page.path).sort()).toEqual(
      paths.filter((path) => path !== "/rust").sort(),
    );
  });

  it.each(rendered.map((page) => [page.path, page.html]))(
    "%s: 日本語の文の途中に、半角の空白が入っていない",
    (_, html) => {
      expect(straySpaces(html)).toBeNull();
    },
  );
});

describe("ページに載せたコード", () => {
  const steps = getManualPages("rust").flatMap(({ step, path }) => {
    const page = rendered.find((r) => r.path === path);
    return page?.folder ? [{ step, ...page }] : [];
  });

  it("全コードのフォルダは、ページのSTEPと同じ番号", () => {
    const last = getManualPages("rust").length;
    for (const { step, folder } of steps) {
      const number = String(step).padStart(2, "0");
      const prefix = step === last ? "meisai" : `step-${number}-`;
      expect(folder.startsWith(prefix), `${folder}は${prefix}`).toBe(true);
    }
  });

  it.each(steps.map((page) => [page.path, page]))(
    "%s: 前のページから増えた行が、すべて載っている",
    (_, { folder, written }) => {
      const previous = STEP_FOLDERS[STEP_FOLDERS.indexOf(folder) - 1];
      const before = new Map(
        previous ? readProject(join(TUTORIALS, previous)) : [],
      );
      const after = readProject(join(TUTORIALS, folder)).filter(
        ([file, code]) =>
          !MADE_BY_CARGO.has(file) &&
          // 最初のCargo.tomlは、cargo newが作る
          !(file === "Cargo.toml" && !previous) &&
          // 前からあるファイルの写しは、コピーするコマンドだけを載せる
          (before.has(file) || ![...before.values()].includes(code)),
      );
      expect(missingLines(before, after, written)).toEqual([]);
    },
  );
});
