import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import trials from "../../../../../tutorials/blender/trials/results.json";
import { FAULTS, PUZZLES, checksOf, failedIn } from "./models";
import recorded from "./recorded.json";

describe("壊れた灯台を見分ける演習", () => {
  it("選択肢と模型が1対1で対応し、壊れた模型は、その壊れ方の項目だけで落ちる", () => {
    expect(PUZZLES.map(({ model }) => model).sort()).toEqual(FAULTS.map(({ model }) => model).sort());
    expect(Object.fromEntries(PUZZLES.map(({ model }) => [model, failedIn(checksOf(model))]))).toEqual({
      lighthouse: "", flipped: "面の向き", hole: "閉じた形", scale: "回転と拡大率", origin: "原点", heavy: "三角形の数",
    });
  });

  it("検査した模型が、すべて配る場所にある", () => {
    for (const name of Object.keys(recorded.models)) {
      expect(existsSync(resolve(import.meta.dirname, `../../../../public/models/blender/${name}.glb`)), name).toBe(true);
    }
  });

  it("作り直す前と後の扉は、どちらも全項目に合格する", () => {
    expect(failedIn(checksOf("lighthouse"))).toBe("");
    expect(failedIn(checksOf("door-changed"))).toBe("");
    expect(checksOf("lighthouse")).toHaveLength(trials.items);
  });
});
