// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import { stepProblem } from "../core/controls";
import { applyFiles, checkPath } from "../core/files";
import type { NextSample } from "../core/types";
import { openLab, type Lab } from "../testing/harness";
import { checkBand } from "../timeline/core";
import type { BandSample } from "../timeline/types";

/**
 * すべての見本を、画面と同じ仕組みで動かして確かめる。
 * samples/にファイルを足すだけで、この検査の対象になる。
 */

const isSample = (value: unknown): value is NextSample =>
  typeof value === "object" && value !== null && "missions" in value && "answer" in value;

const isBand = (value: unknown): value is BandSample => typeof value === "object" && value !== null && "plans" in value;

const exported = Object.values(import.meta.glob<Record<string, unknown>>(["./*.ts", "!./*.test.ts"], { eager: true })).flatMap(
  (module) => Object.values(module),
);
const samples = exported.filter(isSample);
const bands = exported.filter(isBand);

let lab: Lab | null = null;
afterEach(() => lab?.close());

const errorsOf = ({ state }: Lab) => state().problems.filter(({ warning }) => !warning);

describe("見本の書き方", () => {
  it("名前が重ならない", () => {
    const ids = [...samples, ...bands].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(samples.map((sample) => [sample.id, sample] as const))("%s: ミッションの数と、候補のファイルがそろっている", (_, sample) => {
    const { missions, templates = [], files, open, manageFiles } = sample;
    expect(missions.length).toBeGreaterThanOrEqual(2);
    expect(missions.length).toBeLessThanOrEqual(4);
    expect(new Set(missions.map(({ id }) => id)).size).toBe(missions.length);
    // 達成までの操作は、どれも学習者が画面から行える
    expect(missions.flatMap(({ steps }) => steps.map((step) => stepProblem(step, sample))).filter(Boolean)).toEqual([]);
    if (open) expect(files).toHaveProperty([open]);
    // 候補は、足せる名前だけを並べる。足す・消す操作が無い見本では使わない
    for (const { path } of templates) expect(checkPath(path, files)).toBeNull();
    if (templates.length > 0) expect(manageFiles).toBe(true);
    const added = Object.keys(sample.answer).filter((path) => !(path in files));
    if (added.length > 0) expect(manageFiles).toBe(true);
  });
});

describe("時間の帯の見本", () => {
  it.each(bands.map((band) => [band.id, band] as const))("%s: 時刻と説明がそろっている", (_, band) => {
    expect(checkBand(band)).toEqual([]);
  });
});

describe("見本を動かす", () => {
  it.each(samples.map((sample) => [sample.id, sample] as const))("%s: はじめは、どのミッションも達成していない", async (_, sample) => {
    lab = await openLab(sample);
    expect([...lab.achieved()]).toEqual([]);
  });

  it.each(samples.map((sample) => [sample.id, sample] as const))("%s: 答えのコードで、すべてのミッションを達成できる", async (_, sample) => {
    const files = applyFiles(sample.files, sample.answer);
    lab = await openLab({ ...sample, files });
    expect(errorsOf(lab)).toEqual([]);
    for (const { id, steps } of sample.missions) {
      for (const step of steps) await lab.run(step);
      expect([...lab.achieved()], `${id}: ${lab.state().url} ${lab.state().text}`).toContain(id);
    }
  });
});
