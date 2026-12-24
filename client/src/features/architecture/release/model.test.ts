import { describe, expect, it } from "vitest";
import { bumpOf, CHANGES, changelogOf, changesWith, commitOf, largestBump, metMissions, nextVersion } from "./model";

const pick = (...ids: string[]) => CHANGES.filter(({ id }) => ids.includes(id));

describe("バージョン番号", () => {
  it("上げた桁より下を0に戻す", () => {
    expect(nextVersion("1.4.2", "patch")).toBe("1.4.3");
    expect(nextVersion("1.4.2", "minor")).toBe("1.5.0");
    expect(nextVersion("1.4.2", "major")).toBe("2.0.0");
    expect(nextVersion("1.9.9", "minor")).toBe("1.10.0");
    expect(nextVersion("1.4.2", "none")).toBe("1.4.2");
  });

  it("いちばん大きい変更に合わせる", () => {
    expect(largestBump(pick("hover", "docs"))).toBe("patch");
    expect(largestBump(pick("hover", "tooltip"))).toBe("minor");
    expect(largestBump(pick("hover", "tooltip", "variant"))).toBe("major");
    expect(largestBump(pick("docs"))).toBe("none");
    expect(largestBump([])).toBe("none");
  });

  it("古い名前を残すと、破壊的変更ではなくなる", () => {
    const [hard] = pick("variant");
    const soft = changesWith(true).find(({ id }) => id === "variant");
    expect(bumpOf(hard)).toBe("major");
    expect(soft && bumpOf(soft)).toBe("minor");
    expect(commitOf(hard)).toMatch(/^feat\(Button\)!: /);
  });
});

describe("変更履歴", () => {
  it("使う側に関わる変更だけを、種類ごとに並べる", () => {
    const text = changelogOf(pick("hover", "variant", "docs"));
    expect(text).toContain("## [2.0.0]");
    expect(text.indexOf("BREAKING CHANGES")).toBeLessThan(text.indexOf("### 修正"));
    expect(text).not.toContain("使い方の例");
    expect(changelogOf(pick("docs"))).toBe("");
  });
});

describe("ミッション", () => {
  it("はじめは未達成で、書いてある操作で満たす", () => {
    expect(metMissions([], false)).toEqual([]);
    expect(metMissions(pick("hover"), false)).toEqual(["patch"]);
    expect(metMissions(pick("hover", "tooltip"), false)).toEqual(["minor"]);
    expect(metMissions(pick("variant"), false)).toEqual(["major"]);
    expect(metMissions(changesWith(true).filter(({ id }) => id === "variant"), true)).toEqual(["soft"]);
  });
});
