import { describe, expect, it } from "vitest";
import { replay } from "../engine/replay";
import { FLOWS, isCompared, labelOf, maskOutput } from "./flows";
import recorded from "./recorded.json";

type Recorded = { step: string; ok?: boolean; output?: string };
const flows: Record<string, Recorded[]> = recorded.flows;

// 記録は、本物のgit 2.43で同じ手順を動かした結果。手順を変えたら`pnpm check:git --write`で取り直す
describe("本物のgitの出力と比べる", () => {
  it("比べる流れが、すべて記録にある", () => {
    expect(Object.keys(flows)).toEqual(Object.keys(FLOWS));
  });

  it.each(Object.entries(FLOWS))("%s", (name, flow) => {
    expect(flows[name].map(({ step }) => step)).toEqual(
      flow.steps.map(labelOf),
    );
    const { results } = replay(flow);
    flow.steps.forEach((step, i) => {
      if (!isCompared(step)) return;
      const { ok, output } = results[i];
      expect(
        { step: labelOf(step), ok, output: maskOutput(output) },
        `${name}の${i + 1}番目`,
      ).toEqual(flows[name][i]);
    });
  });
});
