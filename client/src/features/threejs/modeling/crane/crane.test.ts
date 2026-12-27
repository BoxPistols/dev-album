import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Box3, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import trials from "../../../../../../tutorials/blender/crane/trials/results.json";
import { failedIn } from "../models";
import { DECK, SLOTS, START, grab, loadedIn, move, nextTarget, release, type Harbor } from "./cargo";
import { FAULTS, PUZZLES, checksOf, type CraneName } from "./models";
import { REST, applyPose, findJoints, hookAt, longest, type Pose } from "./pose";
import recorded from "./recorded.json";

const load = async (name: string) => {
  const file = readFileSync(resolve(import.meta.dirname, `../../../../../public/models/blender/crane/${name}.glb`));
  const { scene } = await new GLTFLoader().parseAsync(new Uint8Array(file).buffer, "");
  return scene;
};
const POSES: Pose[] = [REST, { turn: 90, lift: 0, length: 2 }, { turn: -135, lift: 60, length: 18 }, { turn: 40, lift: 25, length: 9.5 }];

describe("壊れたクレーンを見分ける演習", () => {
  it("選択肢と模型が1対1で対応し、正しい模型だけが全項目に合格する", () => {
    expect(PUZZLES.map(({ model }) => model).sort()).toEqual(FAULTS.map(({ model }) => model).sort());
    expect(PUZZLES.filter(({ model }) => failedIn(checksOf(model)) === "").map(({ model }) => model)).toEqual(["crane"]);
  });

  it("4回目の模型は、測定の後に足した項目だけで落ちる", () => {
    expect(failedIn(checksOf("floating"))).toBe("浮いた形");
    expect(checksOf("floating")).toHaveLength(trials.items + 1);
  });

  it("検査した模型が、すべて配る場所にあり、動かす部品がそろっている", async () => {
    for (const name of Object.keys(recorded.models) as CraneName[]) findJoints(await load(name));
  });

  it("ロープの長さの上限まで伸ばしても、フックは地面に当たらない", () => {
    for (let lift = 0; lift <= 60; lift++) expect(hookAt({ turn: 0, lift, length: longest(lift) }).y).toBeGreaterThan(1.1);
  });
});

describe("クレーンの姿勢", () => {
  it("計算したフックの位置が、GLBを動かしたときの位置と一致する", async () => {
    const crane = await load("crane"), joints = findJoints(crane);
    for (const pose of POSES) {
      applyPose(joints, pose);
      crane.updateMatrixWorld(true);
      const { x, y, z } = hookAt(pose), at = joints.hook.getWorldPosition(new Vector3());
      expect(at.distanceTo(new Vector3(x, y, z)), JSON.stringify(pose)).toBeLessThan(0.02);
      const rope = new Box3().setFromObject(joints.rope, true);
      expect(rope.min.y, "ロープの下の端").toBeCloseTo(y, 1);
      expect(rope.max.y, "ロープの上の端").toBeCloseTo(hookAt(pose).top, 1);
    }
  });
});

/** 画面に出る目標の数値だけを見て、腕・旋回・ロープの順に動かす */
function aim(harbor: Harbor): Harbor {
  const goal = nextTarget(harbor)!;
  const lift = (Math.acos((goal.reach - 1.5) / 16) * 180) / Math.PI;
  const up = move(harbor, { length: 2 });
  const over = move(move(up, { lift: Math.round(lift) }), { turn: Math.round(goal.turn) });
  return move(over, { length: 18 });
}

describe("荷物を船に積む操作", () => {
  it("目標の数値のとおりに動かすと、3つとも積める", () => {
    let harbor = START;
    for (let turn = 1; turn <= 3; turn++) {
      harbor = grab(aim(harbor));
      expect(harbor.held, harbor.message).not.toBeNull();
      harbor = aim(harbor);
      expect(loadedIn(harbor), "下ろしただけでは数えない").toBe(turn - 1);
      harbor = release(harbor);
      expect(harbor.held, harbor.message).toBeNull();
      expect(loadedIn(harbor)).toBe(turn);
    }
    expect(harbor.message).toBe("3つとも船倉に積めました。");
    expect(harbor.cargos.map((spot) => spot.y)).toEqual(SLOTS.map((slot) => slot.y));
  });

  it("荷物の上で止まり、離れた所ではつかめない", () => {
    expect(grab(START).held).toBeNull();
    const down = aim(START);
    expect(down.message).toContain("荷物に当たる手前");
    expect(hookAt(down.pose).y).toBeCloseTo(1.8 + 1.1, 1);
  });

  it("低いまま船へ回すと、船の縁で止まる", () => {
    const low = move(grab(aim(START)), { turn: 90 });
    expect(low.message).toBe("船の縁に当たる手前で止めました。先に巻き上げてください。");
    expect(low.pose.turn).toBeLessThan(90);
  });

  it("船首の甲板を突き抜けない", () => {
    const bow = [{ lift: 60 }, { turn: 146 }, { lift: 5 }, { length: 18 }].reduce(move, move(START, { length: 2 }));
    expect(bow.message).toBe("船の縁に当たる手前で止めました。");
    expect(hookAt(bow.pose).y).toBeGreaterThanOrEqual(DECK + 1.1);
  });

  it("つり上げた荷物は、腕に食い込む手前で止まる", () => {
    const near = move(move(move(START, { length: 2 }), { lift: 34 }), { turn: 6 });
    const held = grab(move(near, { length: 18 }));
    expect(held.held, held.message).toBe(1);
    const steep = move(move(held, { length: 2 }), { lift: 60 });
    expect(steep.message).toBe("クレーンの腕に当たる手前で止めました。先にロープを伸ばしてください。");
    expect(move(move(steep, { length: 6 }), { lift: 60 }).pose.lift).toBe(60);
  });

  it("巻き上げきっているときは、腕を上げるように案内する", () => {
    const level = move(move(START, { length: 2 }), { lift: 0 });
    expect(move(level, { turn: 50 }).message).toBe("船の操舵室に当たる手前で止めました。先に腕を上げてください。");
  });

  it("浮いているときと、水面の上では放せない", () => {
    const high = move(grab(aim(START)), { length: 2 });
    expect(release(high).message).toMatch(/^まだ[\d.]+m浮いています/);
    const sea = { ...high, cargos: high.cargos.map((spot, at) => at === high.held ? { x: 40, y: 0, z: 0 } : spot) };
    expect(release(sea)).toMatchObject({ held: high.held, message: expect.stringContaining("水面") });
  });
});
