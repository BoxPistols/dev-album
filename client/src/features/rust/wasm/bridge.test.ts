import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { initSync } from "@tutorials/rust/meisai/docs/pkg/meisai.js";
import libSource from "@tutorials/rust/step-13-wasm/src/lib.rs?raw";
import { rustItem } from "../core/rust-source";
import { METHODS, SCENES, cross } from "./bridge";

const PKG = resolve(
  import.meta.dirname,
  "../../../../../tutorials/rust/meisai/docs/pkg",
);

describe("JavaScriptとRustの受け渡しの図", () => {
  beforeAll(() => {
    initSync({ module: readFileSync(join(PKG, "meisai_bg.wasm")) });
  });

  it("TypeScriptから見た形は、wasm-packが作った型と同じ", () => {
    const types = readFileSync(join(PKG, "meisai.d.ts"), "utf8");
    const [, ...methods] = METHODS.map((method) => method.ts);
    for (const method of methods) expect(types).toContain(`${method};`);
  });

  it.each(SCENES.map((scene) => [scene.label, scene] as const))(
    "%s: 説明の数と、動かした結果の数が合う",
    (_, scene) => {
      const results = cross(scene.texts);
      expect(results).toHaveLength(scene.steps.length);
      const lines = scene.source.split("\n");
      scene.steps.forEach(({ line }, i) => {
        const name = /pub fn (\w+)/.exec(results[i].rust ?? "")?.[1];
        const call = name === "new" ? "new Meisai()" : `meisai.${name}(`;
        expect(lines[line - 1].includes(call)).toBe(name !== undefined);
      });
    },
  );

  it("説明に書いた件数・行番号・理由は、Rustの結果と同じ", () => {
    const [months, noYen] = SCENES.map((scene) => cross(scene.texts));
    expect(months.map((step) => step.rows.length)).toEqual([0, 1, 2, 3, 3, 3]);
    expect(months.slice(1, 4).map((step) => step.returned)).toEqual([
      "[]",
      "[]",
      "[3]",
    ]);
    expect(noYen[1].thrown).toBe("「金額」の列が見つかりません");
  });

  it("JSONの項目は、このページで書くReportと同じ", () => {
    const [months] = SCENES.map((scene) => cross(scene.texts));
    const report = JSON.parse(months[4].returned ?? "");
    const fields = rustItem(libSource, "struct Report").matchAll(/(\w+): /g);
    expect(Object.keys(report)).toEqual([...fields].map(([, name]) => name));
    // Rustの側に残っている行として見せたものと、集計した件数・金額が合う
    expect(report.count).toBe(months[4].rows.length);
    expect(report.months).toEqual(
      months[4].rows.map(({ month, yen }) => ({ name: month, yen })),
    );
  });
});
