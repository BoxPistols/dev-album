// 演習1本を機械で検証する手順。labs.test.tsが全演習に対して呼ぶ。
// 新しい演習を書くときは、一時的なテストからこの関数を呼んで確かめられる。
//
// 確かめること
// - 脆弱なコード: 攻撃の手順（exploit）で攻撃のミッションがすべて達成でき、攻撃のテストが1件以上落ちる
// - 模範解答: テストがすべて通り、同じ攻撃の手順ではミッションを1つも達成できない
// - 正規のテストは、failsWhenVulnerableを付けたもの以外、脆弱なコードでも通る

import { describe, expect, it } from "vitest";
import { createWorld, runTests } from "../engine/driver";
import type { Scenario } from "../engine/types";

export function verifyScenario(scenario: Scenario): void {
  const attackMissions = scenario.missions.filter((m) => m.phase === "attack");

  describe(`演習 ${scenario.id}`, () => {
    it("構成が揃っている", () => {
      expect(
        scenario.sites.some((site) => site.origin === scenario.target),
      ).toBe(true);
      expect(scenario.missions.some((m) => m.phase === "defend")).toBe(true);
      expect(scenario.tests.some((t) => t.kind === "attack")).toBe(true);
      expect(scenario.tests.some((t) => t.kind === "legit")).toBe(true);
      expect(scenario.solutionNotes.length).toBeGreaterThan(0);
      expect(scenario.exploit, "攻撃の手順（exploit）がない").toBeTypeOf(
        "function",
      );
      for (const mission of attackMissions) {
        expect(mission.check, `${mission.id} に達成判定がない`).toBeTypeOf(
          "function",
        );
      }
      for (const actor of scenario.actors) {
        expect(
          scenario.startUrl[actor],
          `${actor} の開始URLがない`,
        ).toBeTruthy();
      }
      const ids = scenario.tests.map((t) => t.id);
      expect(new Set(ids).size, "テストのidが重複している").toBe(ids.length);
    });

    it("脆弱なコードも模範解答も読み込める", async () => {
      for (const code of [scenario.vulnerableCode, scenario.solutionCode]) {
        const { lab } = await createWorld(scenario, code);
        expect((await lab.state()).compileError).toBeUndefined();
      }
    });

    it("最初の状態では、攻撃のミッションは1つも達成されていない", async () => {
      const { lab } = await createWorld(scenario, scenario.vulnerableCode);
      const state = await lab.state();
      for (const mission of attackMissions) {
        expect(mission.check?.(state), mission.id).toBe(false);
      }
    });

    it("脆弱なコードでは、攻撃の手順でミッションを達成できる", async () => {
      const { lab } = await createWorld(scenario, scenario.vulnerableCode);
      await scenario.exploit?.(lab);
      const state = await lab.state();
      for (const mission of attackMissions) {
        expect(mission.check?.(state), mission.id).toBe(true);
      }
    });

    it("脆弱なコードでは、攻撃のテストが落ちる", async () => {
      const outcomes = await runTests(scenario, scenario.vulnerableCode);
      expect(outcomes.some((o) => o.kind === "attack" && !o.pass)).toBe(true);
      for (const outcome of outcomes.filter((o) => o.kind === "legit")) {
        const test = scenario.tests.find((t) => t.id === outcome.id);
        expect(outcome.pass, `${outcome.id}: ${outcome.detail}`).toBe(
          !test?.failsWhenVulnerable,
        );
      }
    });

    it("模範解答では、テストがすべて通る", async () => {
      const outcomes = await runTests(scenario, scenario.solutionCode);
      for (const outcome of outcomes) {
        expect(outcome.pass, `${outcome.id}: ${outcome.detail}`).toBe(true);
      }
    });

    it("模範解答では、同じ攻撃の手順でミッションを達成できない", async () => {
      const { lab } = await createWorld(scenario, scenario.solutionCode);
      try {
        await scenario.exploit?.(lab);
      } catch {
        // 攻撃の手順が途中で進めなくなるのは、防げている結果として扱う
      }
      const state = await lab.state();
      expect(
        attackMissions.filter((m) => m.check?.(state)).map((m) => m.id),
      ).toEqual([]);
    });

    it("被害者の行動は、初期の入力のままでも失敗せずに動く", async () => {
      for (const action of scenario.victimActions ?? []) {
        const { lab } = await createWorld(scenario, scenario.vulnerableCode);
        await expect(
          action.run(lab, action.input?.initial ?? ""),
        ).resolves.toBeUndefined();
      }
    });
  });
}
