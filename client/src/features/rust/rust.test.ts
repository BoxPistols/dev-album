import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { FIXES } from "./fixes";
import { SAMPLE_CSV, analyzeWith, decodeCsv, type MeisaiExports } from "./meisai";
import recorded from "./recorded.json";
import { resultOf } from "./recorded";
import { SCENES, type Scene } from "./scenes";
import { SNIPPETS } from "./snippets";

describe("Rustのコードの記録", () => {
  it("全コードに、いまのコードで取った記録がある", () => {
    const sources = Object.fromEntries(
      Object.entries(recorded.results).map(([id, r]) => [id, r.source]),
    );
    // 違うときは`pnpm check:rust --write`で取り直す
    expect(sources).toEqual(SNIPPETS);
  });

  it("演習は、直す前がエラーで、動く直し方と動かない直し方の両方がある", () => {
    for (const fix of Object.values(FIXES)) {
      expect(resultOf(fix.broken).ok).toBe(false);
      const results = fix.choices.map((c) => resultOf(c.snippet).ok);
      expect(new Set(results)).toEqual(new Set([true, false]));
    }
  });
});

describe("所有権の図", () => {
  it.each(Object.entries(SCENES))("%s: 行・値・持ち主の数が合う", (_, value) => {
    const scene: Scene = value;
    const lines = SNIPPETS[scene.snippet].split("\n");
    for (const step of scene.steps) {
      expect(lines[step.line - 1]?.trim()).toBeTruthy();
      step.heap.forEach((heap, i) => {
        const owners = step.vars.filter(
          (v) => v.state === "owner" && v.heap === i,
        );
        expect(owners).toHaveLength(heap.freed ? 0 : 1);
      });
      for (const v of step.vars) {
        if (v.heap !== undefined) expect(step.heap[v.heap]).toBeDefined();
      }
    }
  });
});

describe("明細アプリ（WebAssembly）", () => {
  let rust: MeisaiExports;

  beforeAll(async () => {
    const bytes = readFileSync(resolve(import.meta.dirname, "meisai.wasm"));
    const { instance } = await WebAssembly.instantiate(new Uint8Array(bytes));
    rust = instance.exports as unknown as MeisaiExports;
  });

  it("サンプルから毎月の支払いを見つける", () => {
    const result = analyzeWith(rust, SAMPLE_CSV);
    if (!result.ok) throw new Error(result.message);
    expect(result.skipped).toEqual([]);
    expect(result.months.map((m) => m.name)).toEqual([
      "2026-09",
      "2026-10",
      "2026-11",
    ]);
    expect(result.recurring).toEqual([
      { shop: "ジム駅前", yen: 7700, months: 3 },
      { shop: "動画見放題", yen: 990, months: 3 },
      { shop: "クラウド保存", yen: 250, months: 3 },
    ]);
  });

  it("空の明細と、列の足りない明細は理由を返す", () => {
    expect(analyzeWith(rust, "")).toEqual({ ok: false, message: "明細が空です" });
    expect(analyzeWith(rust, "日付,店名\n")).toEqual({
      ok: false,
      message: "1行目に「金額」の列が見つかりません",
    });
  });

  it("大きい明細を続けて渡しても、結果が変わらない", () => {
    const big =
      "日付,店名,金額\n" + "2026-10-01,喫茶,1\n".repeat(100_000);
    for (let i = 0; i < 3; i++) {
      const result = analyzeWith(rust, big);
      expect(result.ok && result.months).toEqual([
        { name: "2026-10", yen: 100_000 },
      ]);
    }
  });

  it("Shift_JISの明細を読む", () => {
    // 「日付」のShift_JIS
    const sjis = new Uint8Array([0x93, 0xfa, 0x95, 0x74]);
    expect(decodeCsv(sjis.buffer)).toBe("日付");
  });
});
