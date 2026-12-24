import { describe, expect, it } from "vitest";
import {
  API_VALUES,
  describeRelease,
  HEADINGS,
  latestOf,
  liveOf,
  release,
  RELEASE_MISSIONS,
  START,
  type ReleaseAction,
  type ReleaseState,
} from "./releases";

const run = (actions: ReleaseAction[], from: ReleaseState = START) => actions.reduce(release, from);
const push: ReleaseAction = { type: "push", heading: HEADINGS[1] };
const env: ReleaseAction = { type: "env", target: "production", value: API_VALUES.production[1] };

describe("プレビューと本番", () => {
  it("pushはプレビューだけを作り、プレビュー用の環境変数を使う", () => {
    const state = run([push]);
    expect(latestOf(state, "preview")).toMatchObject({ heading: HEADINGS[1], api: API_VALUES.preview[0], branch: "feature/title" });
    expect(liveOf(state)).toEqual(START.deployments[0]);
  });

  it("マージは、同じコードを本番用の環境変数で作り直す", () => {
    const state = run([push, { type: "merge" }]);
    expect(liveOf(state)).toMatchObject({ heading: HEADINGS[1], api: API_VALUES.production[0], branch: "main" });
    expect(run([{ type: "merge" }])).toBe(START);
  });

  it("環境変数を変えても、作り直すまで画面は変わらない", () => {
    expect(liveOf(run([env])).api).toBe(API_VALUES.production[0]);
    expect(liveOf(run([env, { type: "redeploy" }]))).toMatchObject({ heading: HEADINGS[0], api: API_VALUES.production[1] });
  });

  it("前の本番に戻すと、環境変数も作ったときの値に戻り、デプロイは増えない", () => {
    const before = run([push, { type: "merge" }, env, { type: "redeploy" }]);
    const after = release(before, { type: "rollback" });
    expect(liveOf(after)).toMatchObject({ heading: HEADINGS[1], api: API_VALUES.production[0] });
    expect(after.deployments).toBe(before.deployments);
    // 戻せるのは、ひとつ前まで
    expect(release(after, { type: "rollback" })).toBe(after);
    expect(release(START, { type: "rollback" })).toBe(START);
  });

  it("前に戻している間は、マージしても本番のURLが変わらず、最新を本番にすると元の動きに戻る", () => {
    const back = run([push, { type: "merge" }, { type: "rollback" }]);
    expect(liveOf(back).id).toBe(1);
    const merged = run([{ type: "push", heading: HEADINGS[2] }, { type: "merge" }], back);
    expect(latestOf(merged, "production")?.heading).toBe(HEADINGS[2]);
    expect(liveOf(merged).heading).toBe(HEADINGS[0]);
    expect(release(merged, { type: "redeploy" })).toBe(merged);
    const promoted = release(merged, { type: "promote" });
    expect(liveOf(promoted).heading).toBe(HEADINGS[2]);
    expect(liveOf(run([{ type: "push", heading: HEADINGS[1] }, { type: "merge" }], promoted)).heading).toBe(HEADINGS[1]);
  });

  it("起きたことを1文で伝える", () => {
    expect(describeRelease(START, push)).toBe("プレビューに「春の写真展」が出ました。本番は「冬の写真展」のままです。");
    expect(describeRelease(START, { type: "merge" })).toContain("ありません");
    expect(describeRelease(START, { type: "rollback" })).toContain("ありません");
  });
});

describe("ミッション", () => {
  it("書いてある順に操作すると、1つずつ達成する", () => {
    let state = START;
    const achieved: string[] = [];
    const act = (action: ReleaseAction) => {
      state = release(state, action);
      for (const { id, done } of RELEASE_MISSIONS) if (!achieved.includes(id) && done(state, action)) achieved.push(id);
    };
    act(push);
    expect(achieved).toEqual(["preview"]);
    act({ type: "merge" });
    expect(achieved).toEqual(["preview", "merge"]);
    act(env);
    expect(achieved).toEqual(["preview", "merge"]);
    act({ type: "redeploy" });
    expect(achieved).toEqual(["preview", "merge", "env"]);
    act({ type: "rollback" });
    expect(achieved).toEqual(["preview", "merge", "env", "rollback"]);
  });
});
