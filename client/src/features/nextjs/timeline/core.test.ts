import { describe, expect, it } from "vitest";
import { checkBand, milestonesOf, momentAt, spansOf, stageAt, stepTo } from "./core";
import type { BandPlan, BandSample } from "./types";

const plan: BandPlan = {
  id: "p",
  label: "",
  parts: [
    { label: "見出し", stages: [[0, "server"], [100, "shown"], [300, "ready"]] },
    { label: "一覧", stages: [[0, "idle"], [100, "fallback"], [500, "ready"]] },
  ],
  moments: [0, 100, 300, 500].map((at) => ({ at, text: `${at}` })),
};

describe("時間の帯", () => {
  it("その時刻の段階と、描く区間を出す", () => {
    expect([0, 99, 100, 299, 900].map((t) => stageAt(plan.parts[0], t))).toEqual(["server", "server", "shown", "shown", "ready"]);
    expect(spansOf(plan.parts[1], 1000)).toEqual([
      { stage: "fallback", from: 100, to: 500 },
      { stage: "ready", from: 500, to: 1000 },
    ]);
  });

  it("段送りは、説明のある時刻で止まり、端では動かない", () => {
    expect(stepTo(plan, 0, 1)).toBe(100);
    expect(stepTo(plan, 250, -1)).toBe(100);
    expect(stepTo(plan, 500, 1)).toBe(500);
    expect(stepTo(plan, 0, -1)).toBe(0);
    expect(momentAt(plan, 299).at).toBe(100);
  });

  it("見え始める時刻と、すべてそろう時刻を出す", () => {
    expect(milestonesOf(plan)).toEqual({ seen: 100, complete: 500 });
  });

  it("書き方の間違いを見つける", () => {
    const sample = (patch: Partial<BandPlan>): BandSample => ({ id: "s", title: "", lead: "", length: 1000, plans: [{ ...plan, ...patch }] });
    expect(checkBand(sample({}))).toEqual([]);
    expect(checkBand(sample({ moments: plan.moments.slice(0, 3) }))[0]).toContain("500ミリ秒の説明がありません");
    expect(checkBand(sample({ parts: [{ label: "a", stages: [[0, "server"]] }] }))[0]).toContain("ready");
  });
});
