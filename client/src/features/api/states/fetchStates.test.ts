import { describe, expect, it } from "vitest";
import {
  BRANCH_LINE,
  STATE_MISSIONS,
  VIEW_CODE,
  branchOf,
  deliver,
  isMixedUp,
  mount,
  request,
  type FetchState,
} from "./fetchStates";

const done = (state: FetchState) =>
  STATE_MISSIONS.filter((m) => m.done(state)).map((m) => m.id);

describe("fetchの3つの値", () => {
  it("開いた直後は待機中で、どのミッションも達成していない", () => {
    expect(branchOf(mount())).toBe("loading");
    expect(done(mount())).toEqual([]);
    expect(done(mount(true))).toEqual([]);
  });

  it("返事の種類ごとに、出る画面が決まる", () => {
    const after = (outcome: Parameters<typeof deliver>[2]) =>
      deliver(mount(), 1, outcome);
    expect(branchOf(after("success"))).toBe("list");
    expect(branchOf(after("empty"))).toBe("empty");
    expect(branchOf(after("error"))).toBe("error");
    expect(branchOf(after("offline"))).toBe("error");
    expect(done(after("success"))).toEqual([]);
    const both = deliver(request(after("success"), 42), 2, "empty");
    expect(done(both)).toEqual(["list"]);
  });

  it("失敗のあとに取り直すと、待機中に戻って達成する", () => {
    const failed = deliver(mount(), 1, "error");
    expect(done(failed)).toEqual([]);
    const again = request(failed, failed.userId);
    expect(branchOf(again)).toBe("loading");
    expect(again.error).toBeNull();
    expect(done(again)).toEqual(["error"]);
  });

  it("中断しないと、逆の順に届いた古い返事が上書きする", () => {
    let state = request(mount(), 42);
    state = deliver(state, 2, "success");
    expect(isMixedUp(state)).toBe(false);
    state = deliver(state, 1, "success");
    expect(state.dataOf).toBe(41);
    expect(isMixedUp(state)).toBe(true);
    expect(done(state)).toContain("mixed");
  });

  it("中断すると、古いリクエストの返事は使われない", () => {
    let state = request(mount(true), 42);
    expect(state.requests[0].status).toBe("aborted");
    state = deliver(state, 1, "success");
    expect(branchOf(state)).toBe("loading");
    state = deliver(state, 2, "success");
    expect(state.dataOf).toBe(42);
    expect(done(state)).toContain("abort");
    expect(done(state)).not.toContain("mixed");
  });

  it("同じリクエストに、返事は1度しか届かない", () => {
    const state = deliver(mount(), 1, "success");
    expect(deliver(state, 1, "error")).toBe(state);
  });

  it("印を付ける行は、コードの条件と合っている", () => {
    const line = (branch: keyof typeof BRANCH_LINE) =>
      VIEW_CODE.split("\n")[BRANCH_LINE[branch] - 1];
    expect(line("loading")).toContain("loading");
    expect(line("error")).toContain("error");
    expect(line("empty")).toContain("length === 0");
    expect(line("list")).toContain("OrderList");
  });
});
