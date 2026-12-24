import { describe, expect, it } from "vitest";
import { hasBlank } from "../core/compile";
import { missionStateOf } from "../core/missions";
import { INITIAL_PREVIEW, type PreviewState } from "../core/preview-state";
import type { Mission, MissionState, VueFile, VueSample } from "../core/types";
import { runFiles, type FrameRun } from "../testing/harness";
import { ALL_EXERCISES, ALL_SAMPLES } from ".";

function stateOf(
  run: FrameRun,
  files: readonly VueFile[],
  sample: VueSample,
): MissionState {
  const preview: PreviewState = {
    ...INITIAL_PREVIEW,
    // 見せている枠があるかだけを見るので、中身は要らない
    shown: {
      id: "test",
      html: "",
      app: { modules: [], css: [], lineMaps: {} },
      files,
    },
    problems: run.problems,
    first: run.first,
    snapshot: run.latest(),
    logs: run.logs.map((text, id) => ({ id, level: "log", text })),
    route: run.routes.at(-1) ?? null,
  };
  return missionStateOf(
    preview,
    files,
    sample.files,
    run.problems.map(({ title }) => title),
  );
}

/** ミッションの手順どおりに書き換え、動かし、操作する */
async function solve(sample: VueSample, mission: Mission) {
  let files = sample.files;
  for (const step of mission.solve) {
    if (!("edit" in step)) continue;
    const target = files.find(({ name }) => name === step.edit);
    if (!target?.code.includes(step.find)) {
      throw new Error(`書き換える所が無い: ${step.edit} ${step.find}`);
    }
    files = files.map((file) =>
      file === target
        ? { ...file, code: file.code.replace(step.find, () => step.to) }
        : file,
    );
  }
  const run = await runFiles(files, { nuxt: sample.nuxt });
  for (const step of mission.solve) {
    if ("edit" in step) continue;
    if ("go" in step) await run.go(step.go);
    else await run.act(step);
  }
  const state = stateOf(run, files, sample);
  run.close();
  return state;
}

describe.each(ALL_SAMPLES.map((sample) => [sample.id, sample] as const))(
  "見本: %s",
  (_, sample) => {
    it("はじめのコードが、間違いも注意も無しに動く", async () => {
      const run = await runFiles(sample.files, { nuxt: sample.nuxt });
      expect(run.mounted).toBe(true);
      expect(run.problems).toEqual([]);
      expect(run.first.text).not.toBe("");
      const state = stateOf(run, sample.files, sample);
      const early = sample.missions.filter(({ done }) => done(state));
      expect(early.map(({ id }) => id)).toEqual([]);
      run.close();
    });

    it("ミッションが2〜4個あり、idが重ならない", () => {
      expect(sample.missions.length).toBeGreaterThanOrEqual(2);
      expect(sample.missions.length).toBeLessThanOrEqual(4);
      const ids = sample.missions.map(({ id }) => id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it.each(sample.missions.map((mission) => [mission.id, mission] as const))(
      "ミッション%sは、書いてあるとおりにすると達成できる",
      async (__, mission) => {
        const state = await solve(sample, mission);
        expect(
          mission.done(state),
          JSON.stringify({ ...state, code: undefined }, null, 2),
        ).toBe(true);
      },
    );
  },
);

describe.each(
  ALL_EXERCISES.map((exercise) => [exercise.id, exercise] as const),
)("問題: %s", (_, exercise) => {
  const answered = exercise.files.map((file) => ({
    ...file,
    code: exercise.answer[file.name] ?? file.code,
  }));

  it("空欄があり、答えには残っていない", () => {
    expect(hasBlank(exercise.files)).toBe(true);
    expect(hasBlank(answered)).toBe(false);
    // 答えに書くのは、空欄のあるファイルだけ
    const blanks = exercise.files.filter((file) => hasBlank([file]));
    expect(Object.keys(exercise.answer).sort()).toEqual(
      blanks.map(({ name }) => name).sort(),
    );
  });

  it("答えのコードは、空欄のほかがはじめのコードと同じ", () => {
    for (const { name, code } of exercise.files) {
      const answer = exercise.answer[name];
      if (!answer) continue;
      const parts = code
        .split("___")
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      expect(answer).toMatch(new RegExp(`^${parts.join("[^\\n]+?")}$`));
    }
  });

  it("答えを入れると、すべての項目が合う", async () => {
    const run = await runFiles(answered, {
      nuxt: exercise.nuxt,
      checks: exercise.checks,
    });
    expect(run.results).toEqual(
      exercise.checks.map(({ name }) => ({ name, ok: true })),
    );
    run.close();
  });

  it("答えのコードが、間違いも注意も無しに動く", async () => {
    const run = await runFiles(answered, { nuxt: exercise.nuxt });
    expect(run.mounted).toBe(true);
    expect(run.problems).toEqual([]);
    run.close();
  });
});
