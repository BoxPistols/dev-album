import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import HandoffBoard from "./HandoffBoard";
import TriageLab from "./TriageLab";
import { canHappen, SCENES, STEPS, stepsFor, TROUBLES } from "./handoff";
import { CALL_LABEL, FINDINGS } from "./triage";

afterEach(cleanup);
const press = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

describe("受け渡しの手順", () => {
  const all = SCENES.flatMap(({ value: scene }) =>
    TROUBLES.filter(({ value }) => canHappen(scene, value)).map(
      ({ value: trouble }) => ({ scene, trouble }),
    ),
  );

  it.each(all)(
    "$scene / $trouble: 読むだけの依頼は、読み取り専用か使い捨ての場所で動かす",
    ({ scene, trouble }) => {
      for (const { by, run = "" } of stepsFor(scene, trouble)) {
        if (by === "agy") {
          expect(run).toContain("cd ../app-agy && agy -p");
          expect(run).toContain("--sandbox");
          expect(run).toMatch(/worktree add [^\n]+ &&\n/);
          expect(run).toContain("git worktree remove --force ../app-agy");
        }
        if (by === "codex" && run.includes("workspace-write"))
          expect(run).toContain("-C ../app-codex");
      }
    },
  );

  it("順調なときは、どの場面でも手順が変わらない", () => {
    for (const { value } of SCENES)
      expect(
        stepsFor(value, "none").map(({ state: _, ...step }) => step),
      ).toEqual(STEPS[value]);
  });

  it("困りごとは、選んだCLIの手順だけを変える", () => {
    const changed = (steps: ReturnType<typeof stepsFor>) =>
      steps.flatMap(({ state }, i) => (state === "same" ? [] : [i]));
    expect(changed(stepsFor("review", "limit"))).toEqual([1]);
    expect(changed(stepsFor("review", "login"))).toEqual([2]);
    expect(changed(stepsFor("review", "timeout"))).toEqual([2]);
    expect(changed(stepsFor("review", "split"))).toEqual([3]);
    expect(changed(stepsFor("build", "limit"))).toEqual([1, 3, 4]);
    expect(canHappen("build", "split")).toBe(false);
  });
});

describe("HandoffBoard", () => {
  it("起きない困りごとは出さず、場面を替えたら順調に戻す", () => {
    render(<HandoffBoard />);
    press("2つの答えが食い違う");
    expect(screen.getByText("やり方を変える")).toBeTruthy();
    press("実装を分ける");
    expect(
      screen.queryByRole("button", { name: "2つの答えが食い違う" }),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "順調" }).getAttribute("aria-pressed"),
    ).toBe("true");
    press("Codexの利用枠が切れた");
    expect(screen.getAllByText("やり方を変える")).toHaveLength(3);
  });
});

describe("TriageLab", () => {
  it("全部を正しく分けると、直す件数を伝える", () => {
    render(<TriageLab />);
    for (const { claim, answer } of FINDINGS) {
      const group = screen.getByRole("group", { name: `${claim}の扱い` });
      const button = [...group.querySelectorAll("button")].find(
        ({ textContent }) => textContent === CALL_LABEL[answer],
      );
      fireEvent.click(button!);
    }
    expect(
      screen.getByText("5件とも分けられました。直すのは2件です。"),
    ).toBeTruthy();
    press("はじめから");
    expect(screen.getByText("0 / 5件")).toBeTruthy();
  });
});
