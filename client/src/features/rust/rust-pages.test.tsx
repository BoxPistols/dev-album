// ページに載せたコードだけを写していけば、アプリが組み立てられることを確かめる。
import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import type { ComponentType, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { getManualPages } from "@/lib/navigation";
import { readProject } from "./core/record-input";

const TUTORIALS = resolve(import.meta.dirname, "../../../../tutorials/rust");
/** 段階ごとのフォルダ。最後のmeisaiが完成形 */
const FOLDERS = [
  ...readdirSync(TUTORIALS)
    .filter((name) => name.startsWith("step-"))
    .sort(),
  "meisai",
];
/** cargoが作るファイル。読者は書かない */
const MADE_BY_CARGO = new Set(["Cargo.lock", ".gitignore"]);

/** 描画したページが、部品に渡した値 */
const seen = vi.hoisted(() => ({
  path: "",
  folder: "",
  written: [] as { file: string; code: string }[],
}));

vi.mock("./ui/parts", async (original) => ({
  ...(await original<typeof import("./ui/parts")>()),
  WriteCode: (props: { file: string; code: string }) => {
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
      // JSXの中で文を改行すると、半角の空白として表示される
      const text = html
        .replace(/<(pre|textarea)[\s\S]*?<\/\1>/g, "\n")
        .replace(/<code[\s\S]*?<\/code>/g, "■")
        .replace(/<[^>]+>/g, "\n");
      expect(
        text.match(/.{0,8}[■ぁ-んァ-ヶー一-龠、。] +[■ぁ-んァ-ヶ一-龠].{0,8}/g),
      ).toBeNull();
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
      const previous = FOLDERS[FOLDERS.indexOf(folder) - 1];
      const before = new Map(
        previous ? readProject(join(TUTORIALS, previous)) : [],
      );
      const missing: string[] = [];
      for (const [file, code] of readProject(join(TUTORIALS, folder))) {
        // 最初のCargo.tomlは、cargo newが作る
        if (MADE_BY_CARGO.has(file) || (file === "Cargo.toml" && !previous)) {
          continue;
        }
        // 前からあるファイルの写しは、コピーするコマンドだけを載せる
        if (!before.has(file) && [...before.values()].includes(code)) continue;
        const known = new Set(before.get(file)?.split("\n"));
        const shown = new Set(
          written
            .filter((block) => block.file === file)
            .flatMap((block) => block.code.split("\n"))
            .map((line) => line.trim()),
        );
        for (const line of code.split("\n")) {
          if (line.trim() && !known.has(line) && !shown.has(line.trim())) {
            missing.push(`${file}: ${line}`);
          }
        }
      }
      expect(missing).toEqual([]);
    },
  );
});
