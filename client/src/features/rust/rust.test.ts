import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { getManualPages } from "@/lib/navigation";
import { searchIndex } from "@/lib/searchIndex";
import wasmRecord from "./core/wasm-input.json";
import { loadMeisai } from "./core/load-meisai";
import { analyze, analyzeFiles, decodeCsv } from "./core/meisai";
import {
  readProject,
  runInput,
  snippetInput,
  wasmInput,
} from "./core/record-input";
import type { RecordedFile, RunSpec } from "./core/records";
import { SAMPLE_FILE } from "./home/sample";
import type { Fix } from "@/features/course/ui/FixLab";
import type { Scene } from "./ui/OwnershipStepper";

const TUTORIALS = resolve(import.meta.dirname, "../../../../tutorials/rust");
const MEISAI = join(TUTORIALS, "meisai");

const sources = import.meta.glob<{ SOURCES: Record<string, string> }>(
  "./*/snippets.ts",
  { eager: true },
);
const runs = import.meta.glob<{ RUNS: Record<string, RunSpec> }>(
  "./*/runs.ts",
  { eager: true },
);
const recorded = import.meta.glob<{ default: RecordedFile }>(
  "./*/recorded.json",
  { eager: true },
);
const data = import.meta.glob<{ FIXES?: Record<string, Fix> }>("./*/data.ts", {
  eager: true,
});
const scenes = import.meta.glob<{ SCENES: Record<string, Scene> }>(
  "./*/scenes.ts",
  { eager: true },
);

describe("コード例とターミナルの記録", () => {
  // 違うときは`pnpm check:rust --write`で取り直す
  it.each(Object.keys(recorded))("%sは、いまのコードで取った記録", (path) => {
    const folder = path.replace("recorded.json", "");
    const record = recorded[path].default;
    const inputs = (entries: Record<string, { input: string }>) =>
      Object.fromEntries(
        Object.entries(entries).map(([id, entry]) => [id, entry.input]),
      );
    expect(inputs(record.snippets)).toEqual(
      Object.fromEntries(
        Object.entries(sources[`${folder}snippets.ts`]?.SOURCES ?? {}).map(
          ([id, source]) => [id, snippetInput(source)],
        ),
      ),
    );
    expect(inputs(record.runs)).toEqual(
      Object.fromEntries(
        Object.entries(runs[`${folder}runs.ts`]?.RUNS ?? {}).map(
          ([id, spec]) => [id, runInput(spec, TUTORIALS)],
        ),
      ),
    );
  });

  it.each(Object.keys(recorded))(
    "%s: 出てくるエラーの番号で、そのページを検索できる",
    (path) => {
      const [, folder] = path.split("/");
      const page = getManualPages("rust").find((p) =>
        p.path.endsWith(`/${folder}`),
      )!;
      const codes = Object.values(recorded[path].default.snippets).flatMap(
        ({ errorCode }) => errorCode ?? [],
      );
      expect(searchIndex[page.path]).toEqual(expect.arrayContaining(codes));
    },
  );

  it("演習は、直す前がエラーで、動く直し方と動かない直し方の両方がある", () => {
    const fixes = Object.values(data).flatMap(({ FIXES }) =>
      Object.values(FIXES ?? {}),
    );
    expect(fixes.length).toBeGreaterThan(0);
    for (const fix of fixes) {
      expect(fix.broken.result.kind, fix.title).not.toBe("ok");
      const kinds = fix.choices.map((c) => c.snippet.result.kind === "ok");
      expect(new Set(kinds), fix.title).toEqual(new Set([true, false]));
    }
  });
});

describe("所有権の図", () => {
  const all = Object.values(scenes).flatMap(({ SCENES }) =>
    Object.values(SCENES),
  );
  it.each(all.map((scene) => [scene.title, scene] as const))(
    "%s: 行・値・持ち主の数が合う",
    (_, scene) => {
      const lines = scene.source.split("\n");
      for (const step of scene.steps) {
        expect(lines[step.line - 1]?.trim()).toBeTruthy();
        step.heap.forEach((heap, i) => {
          const owners = step.vars.filter(
            (v) => v.state === "owner" && v.heap === i,
          );
          expect(owners).toHaveLength(heap.freed ? 0 : 1);
          const writers = step.vars.filter(
            (v) => v.state === "borrowMut" && v.heap === i,
          );
          const readers = step.vars.filter(
            (v) => v.state === "borrow" && v.heap === i,
          );
          // 書き換える借用は1つだけで、読む借用と同時には無い
          expect(writers.length).toBeLessThanOrEqual(readers.length ? 0 : 1);
        });
        for (const v of step.vars) {
          if (v.heap !== undefined) expect(step.heap[v.heap]).toBeDefined();
        }
      }
    },
  );
});

describe("明細アプリ（WebAssembly）", () => {
  beforeAll(loadMeisai);

  it("wasmは、いまのRustのコードから作ったもの", () => {
    // 違うときは`pnpm build:rust`で作り直す
    expect(wasmRecord.input).toBe(wasmInput(TUTORIALS));
  });

  it("画面が読むサンプルは、ターミナルで読むサンプルと同じ", () => {
    const files = new Map(readProject(MEISAI));
    expect(files.get("docs/sample.csv")).toBe(files.get("sample.csv"));
  });

  it("サンプルから、毎月の支払いと値上げを見つける", () => {
    const sample = readFileSync(join(MEISAI, "sample.csv"), "utf8");
    const report = analyze(sample);
    expect(report.count).toBe(30);
    // 最後の合計の行は、店名が空なので飛ばす
    expect(report.skipped).toEqual([sample.trimEnd().split("\n").length]);
    expect(report.recurring).toEqual([
      { shop: "ジム駅前", yen: 7700, months: 6 },
      { shop: "動画見放題", yen: 1290, months: 3 },
      { shop: "クラウド保存", yen: 250, months: 6 },
    ]);
    expect(report.raises).toEqual([
      { shop: "動画見放題", before: 990, after: 1290, since: "2026-09" },
    ]);
    const sum = (items: { yen: number }[]) =>
      items.reduce((total, item) => total + item.yen, 0);
    expect(sum(report.months)).toBe(107_250);
    expect(sum(report.shops)).toBe(107_250);
  });

  it("最初のページが先に出しておく結果は、いまのアプリの結果と同じ", async () => {
    // 違うときは`pnpm test rust.test -u`で取り直す
    const result = JSON.stringify(analyzeFiles([SAMPLE_FILE]), null, 2);
    await expect(`${result}\n`).toMatchFileSnapshot(
      "./home/sample-result.json",
    );
  });

  it("空の明細と、列の足りない明細は理由を投げる", () => {
    expect(() => analyze("")).toThrow("明細が空です");
    expect(() => analyze("日付,店名\n")).toThrow(
      "「金額」の列が見つかりません",
    );
  });

  it("月ごとに分かれた明細を足して集計し、読めない明細は理由を残す", () => {
    const month = (n: number) => ({
      name: `${n}月.csv`,
      text: `日付,店名,金額\n2026-${n}-05,動画見放題,990\n合計,,990\n`,
    });
    const { report, notes } = analyzeFiles([
      month(12),
      month(10),
      { name: "写真.csv", text: "" },
      month(11),
    ]);
    expect(report.count).toBe(3);
    expect(report.recurring).toEqual([
      { shop: "動画見放題", yen: 990, months: 3 },
    ]);
    expect(notes).toEqual([
      { name: "12月.csv", skipped: [3] },
      { name: "10月.csv", skipped: [3] },
      { name: "写真.csv", skipped: [], message: "明細が空です" },
      { name: "11月.csv", skipped: [3] },
    ]);
  });

  it("大きい明細を続けて渡しても、結果が変わらない", () => {
    const big = "日付,店名,金額\n" + "2026-10-01,喫茶,1\n".repeat(100_000);
    for (let i = 0; i < 3; i++) {
      expect(analyze(big).months).toEqual([{ name: "2026-10", yen: 100_000 }]);
    }
  });

  it("円の記号が、¥ではなく\\で入っている金額を読む", () => {
    const { shops } = analyze("日付,店名,金額\n2026-10-01,喫茶,\\300\n");
    expect(shops).toEqual([{ name: "喫茶", yen: 300 }]);
  });

  it("Shift_JISの明細を読む", () => {
    // 「日付」のShift_JIS
    const sjis = new Uint8Array([0x93, 0xfa, 0x95, 0x74]);
    expect(decodeCsv(sjis.buffer)).toBe("日付");
  });
});
