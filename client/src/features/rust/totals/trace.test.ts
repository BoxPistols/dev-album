import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { initSync } from "@tutorials/rust/meisai/docs/pkg/meisai.js";
import { analyzeFiles } from "../core/meisai";
import { STATEMENTS, sortByYen, traceTotals } from "./trace";

const WASM = resolve(
  import.meta.dirname,
  "../../../../../tutorials/rust/meisai/docs/pkg/meisai_bg.wasm",
);
const rows = STATEMENTS.flatMap((statement) => statement.rows);

describe("箱に足す図", () => {
  beforeAll(() => {
    initSync({ module: readFileSync(WASM) });
  });

  it("最後の結果は、同じ明細をRustで集計したものと同じ", () => {
    const { report } = analyzeFiles(
      STATEMENTS.map(({ file, rows }) => ({
        name: file,
        text: [
          "日付,店名,金額",
          ...rows.map((row) => `${row.month}-01,${row.shop},${row.yen}`),
        ].join("\n"),
      })),
    );
    expect(report.count).toBe(rows.length);
    expect(traceTotals(rows, (row) => row.month).at(-1)?.boxes).toEqual(
      report.months,
    );
    const shops = traceTotals(rows, (row) => row.shop).at(-1)!.boxes;
    expect(sortByYen(shops)).toEqual(report.shops);
    // 並べ替えたことが、図で見て分かる
    expect(shops).not.toEqual(report.shops);
  });

  it("はじめての名前では箱が無く、2回目からは前の額に足す", () => {
    const states = traceTotals(rows, (row) => row.month);
    expect(states.map((state) => state.before)).toEqual([
      null,
      1290,
      6630,
      null,
      1290,
      5800,
    ]);
  });
});
