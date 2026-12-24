import { describe, expect, it } from "vitest";
import { behaviorOf, CHANGES, countOk, metMissions, MISSIONS, toggle, VERSIONS } from "./changes";

const NONE = new Set<string>();
const ALL = new Set(CHANGES.map(({ id }) => id));

describe("バージョンごとの違い", () => {
  it("書き直す前は14で全部動き、書き直した後は16で全部動く", () => {
    expect(countOk(NONE, 14)).toBe(CHANGES.length);
    expect(countOk(ALL, 16)).toBe(CHANGES.length);
  });

  it("どの項目も、書き直す前と後のどちらかで、バージョンによる違いが出る", () => {
    for (const change of CHANGES) {
      const outcomes = VERSIONS.map((version) => behaviorOf(change, NONE, version).outcome);
      expect(new Set(outcomes).size, change.id).toBeGreaterThan(1);
    }
  });

  it("書き直しは、もう一度押すと元に戻る", () => {
    const once = toggle(NONE, "proxy");
    expect([...once]).toEqual(["proxy"]);
    expect([...toggle(once, "proxy")]).toEqual([]);
    expect(NONE.size).toBe(0);
  });
});

describe("ミッション", () => {
  it("はじめ（14・書き直しなし）は、どれも満たさない", () => {
    expect(metMissions(NONE, 14)).toEqual([]);
  });

  it("16に切り替える、全部書き直す、15へ戻す、の順に満たせる", () => {
    expect(metMissions(NONE, 16)).toEqual(["sixteen"]);
    expect(metMissions(ALL, 16)).toEqual(["all-ok"]);
    expect(metMissions(ALL, 15)).toEqual(["back"]);
  });

  it("説明に書いた「16で止まる3つ」と「15で止まる2つ」が、表と合っている", () => {
    const brokenOn = (fixed: ReadonlySet<string>, version: 15 | 16) =>
      CHANGES.filter((change) => behaviorOf(change, fixed, version).outcome === "broken").map(({ id }) => id);
    expect(brokenOn(NONE, 16)).toEqual(["params", "webpack", "node"]);
    expect(brokenOn(ALL, 15)).toEqual(["proxy", "webpack"]);
  });

  it("15から16で変わらない項目を、6つとも書き直したあとの説明で断っている", () => {
    const same = CHANGES.filter(({ before }) => before.on[15].outcome === before.on[16].outcome).map(({ id }) => id);
    expect(same).toEqual(["fetch"]);
    const note = MISSIONS.find(({ id }) => id === "all-ok")?.note;
    for (const id of same) expect(note).toContain(`\`${id}\``);
  });
});
