// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import { stepProblem } from "../core/controls";
import { applyFiles, checkPath } from "../core/files";
import type { NextSample, Step } from "../core/types";
import { openLab, type Lab } from "../testing/harness";
import { checkBand } from "../timeline/core";
import type { BandSample } from "../timeline/types";
import { SETUP_FIRST_PAGE } from "./first";
import { LAYOUT_ACTIVE } from "./layout";
import { FETCH_CACHE, FETCH_STREAM } from "./data-fetching";
import { RSC_SECRET } from "./rsc";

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

/** 1つのファイルを書き換える操作 */
const write = (path: string, code: string): Step => ({ edit: { [path]: code } });
const PAGE = "app/page.tsx";

describe("はじめのコードから、文のとおりの順に操作する", () => {
  it("force-cacheのあとでrevalidateに変えても、期限の前後を見られる", async () => {
    const { files } = FETCH_CACHE;
    const call = (options: string) => files[PAGE].replace(/fetch\("([^"]+)"\)/, `fetch("$1", ${options})`);
    const steps: Step[] = [
      { reload: true },
      { reload: true },
      write(PAGE, call('{ cache: "force-cache" }')),
      { reload: true },
      write(PAGE, call("{ next: { revalidate: 10 } }")),
      { clock: 10 },
      { reload: true },
      { reload: true },
    ];
    lab = await openLab(FETCH_CACHE);
    const seen: string[] = [];
    for (const step of steps) {
      await lab.run(step);
      seen.push(/在庫は(\d+)冊/.exec(lab.state().text)?.[1] ?? "");
    }
    expect(seen).toEqual(["29", "28", "27", "27", "26", "26", "26", "25"]);
    expect([...lab.achieved()].sort()).toEqual(["every-time", "expire", "keep"]);
  });

  it("1つのSuspenseで囲んだだけでは、別々に囲んだことにならない", async () => {
    lab = await openLab(FETCH_STREAM);
    for (const step of FETCH_STREAM.missions[0].steps) await lab.run(step);
    expect([...lab.achieved()]).toEqual(["wrap"]);
  });

  it("鍵の入ったファイルが、直すまではブラウザに届いた物に並ぶ", async () => {
    lab = await openLab(RSC_SECRET);
    expect(lab.state().delivered.clientFiles).toEqual(["components/sales-panel.tsx", "lib/sales.ts"]);
    await lab.run({ edit: RSC_SECRET.answer });
    expect(lab.state().delivered.clientFiles).toEqual(["components/sales-panel.tsx"]);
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

describe("答えと違う、正しい書き方", () => {
  const NAV = "components/nav.tsx";
  const FIRST = "const isActive = pathname === href;";

  it.each([
    'const isActive = href === "/" ? pathname === "/" : pathname.includes(href);',
    'const isActive = href === `/${pathname.split("/")[1]}`;',
    'const isActive = pathname === href || pathname.indexOf(`${href}/`) === 0;',
  ])("記事でも「ブログ」に印を付ける: %s", async (code) => {
    lab = await openLab(LAYOUT_ACTIVE);
    expect(LAYOUT_ACTIVE.files[NAV]).toContain(FIRST);
    // はじめのコードのまま/aboutを開いても、達成にしない
    await lab.run({ go: "/about" });
    expect([...lab.achieved()]).toEqual([]);
    await lab.run({ edit: { [NAV]: LAYOUT_ACTIVE.files[NAV].replace(FIRST, code) } });
    await lab.run({ go: "/blog/spring" });
    await lab.run({ go: "/about" });
    expect(lab.achieved()).toEqual(new Set(["child", "home"]));
  });

  it.each([
    ["{label}\n", "<span>{label}</span>\n"],
    ['isActive ? "page" : undefined', 'pathname === href ? "page" : isActive ? "true" : undefined'],
  ])("リンクの文字を包んでも、親の印を\"true\"にしても達成になる: %s", async (from, to) => {
    lab = await openLab(LAYOUT_ACTIVE);
    const code = LAYOUT_ACTIVE.files[NAV];
    expect(code).toContain(from);
    await lab.run({ edit: { [NAV]: code.replace(from, to).replace(FIRST, 'const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);') } });
    await lab.run({ go: "/blog/spring" });
    await lab.run({ go: "/about" });
    expect(lab.achieved()).toEqual(new Set(["child", "home"]));
  });

  it.each(["<html lang='ja'>", '<html lang={"ja"}>', '<html className="page" lang="ja-JP">'])("言語を日本語にする: %s", async (tag) => {
    const path = "app/layout.tsx";
    lab = await openLab(SETUP_FIRST_PAGE);
    await lab.run({ edit: { [path]: SETUP_FIRST_PAGE.files[path].replace('<html lang="en">', tag) } });
    await lab.run({ go: "/" });
    expect([...lab.achieved()]).toContain("lang");
  });
});
