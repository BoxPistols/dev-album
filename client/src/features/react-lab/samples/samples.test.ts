import { afterEach, describe, expect, it } from "vitest";
import { filesWithBlank } from "@/features/nextjs/core/compile";
import { openLab, type TestLab } from "../testing/harness";
import { SAMPLES } from "./index";

let lab: TestLab | undefined;
afterEach(() => lab?.session.close());

describe.each(SAMPLES.map((sample) => [sample.id, sample] as const))("%s", (_, sample) => {
  it("はじめは未達成で、書いてある操作をすると、すべて達成できる", async () => {
    expect(sample.missions.length).toBeGreaterThanOrEqual(2);
    expect(sample.missions.length).toBeLessThanOrEqual(4);
    expect(Object.keys(sample.files)).toContain(sample.open);
    lab = await openLab(sample);
    if (filesWithBlank(sample.files).length === 0) lab.session.setFiles(sample.files);
    await lab.settle();
    expect([...lab.achieved], "はじめから達成しているミッション").toEqual([]);
    for (const { steps } of sample.missions.filter(({ onStart }) => onStart)) for (const step of steps) await lab.run(step);

    lab.session.setFiles({ ...sample.files, ...sample.answer });
    await lab.settle();
    expect(lab.state().problems, "答えのコードのエラー").toEqual([]);
    for (const { steps } of sample.missions.filter(({ onStart }) => !onStart)) for (const step of steps) await lab.run(step);
    expect([...lab.achieved].sort()).toEqual(sample.missions.map(({ id }) => id).sort());
  });
});
