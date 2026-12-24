import { describe, expect, it } from "vitest";
import {
  CACHE_MISSIONS,
  freshFor,
  openPage,
  passSeconds,
  rewrite,
  startBrowser,
  type BrowserState,
  type Policy,
} from "./browserCache";

const wait = (seconds: number) => (state: BrowserState) =>
  passSeconds(state, seconds);
const run = (
  policy: Policy,
  ...steps: ((state: BrowserState) => BrowserState)[]
) => steps.reduce((state, step) => step(state), startBrowser(policy));
const routes = ({ views }: BrowserState) => views.map((v) => v.route);
const done = (state: BrowserState) =>
  CACHE_MISSIONS.filter((m) => m.done(state)).map((m) => m.id);

describe("ブラウザの控え", () => {
  it("max-age=60は、60秒未満なら聞かず、過ぎたら確かめる", () => {
    const state = run(
      "max-age=60",
      openPage,
      wait(59),
      openPage,
      wait(1),
      openPage,
    );
    expect(routes(state)).toEqual(["network", "cache", "validated"]);
    // 確かめ直すと、鮮度の残りも最初に戻る
    expect(freshFor(state)).toBe(60);
  });

  it("no-cacheは毎回確かめ、変わっていれば全文を受け取る", () => {
    expect(
      routes(run("no-cache", openPage, openPage, rewrite, openPage)),
    ).toEqual(["network", "validated", "network"]);
  });

  it("no-storeは控えを残さず、毎回全文を受け取る", () => {
    const state = run("no-store", openPage, openPage);
    expect(routes(state)).toEqual(["network", "network"]);
    expect(state.stored).toBeNull();
  });

  it("鮮度のあるうちは、書き換えても前の内容が出る", () => {
    const state = run("max-age=60", openPage, rewrite, openPage);
    expect(state.views.at(-1)).toMatchObject({ revision: 1, latest: 2 });
    expect(done(state)).toEqual(["no-request", "stale"]);
  });

  it("ミッションは、はじめは達成しておらず、書いてある操作で達成する", () => {
    expect(done(startBrowser("max-age=60"))).toEqual([]);
    expect(done(run("max-age=60", openPage))).toEqual([]);
    expect(done(run("max-age=60", openPage, openPage))).toEqual(["no-request"]);
    expect(done(run("no-cache", openPage, openPage))).toEqual(["validate"]);
  });
});
