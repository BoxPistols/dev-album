// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import { applyFiles } from "../core/files";
import { openLab, type Lab } from "../testing/harness";
import { ROUTING_HOOKS } from "./routing";

/** 答えと書き方が違っても、同じ動きなら達成にする */

let lab: Lab | null = null;
afterEach(() => lab?.close());

describe("いまのページを示すリンク", () => {
  const NAV = "components/nav.tsx";
  const answer = ROUTING_HOOKS.answer[NAV] ?? "";
  const achieves = async (nav: string) => {
    lab = await openLab({ ...ROUTING_HOOKS, files: applyFiles(ROUTING_HOOKS.files, { [NAV]: nav }) });
    expect(lab.state().problems).toEqual([]);
    await lab.run({ click: 'a[href="/news"]' });
    return lab.achieved().has("current");
  };

  it.each([
    ["文字をspanで囲む", "<span>{label}</span>"],
    ["文字の前に空白を置く", '{" "}{label}'],
    ["印を付ける", '<b aria-hidden="true">●</b> {label}'],
  ])("%s", async (_, label) => {
    expect(await achieves(answer.replace("{label}\n", `${label}\n`))).toBe(true);
  });

  it("すべてのリンクに印が付くときは、達成にしない", async () => {
    expect(await achieves(answer.replace('pathname === href ? "page" : undefined', '"page"').replace("{label}\n", "<span>{label}</span>\n"))).toBe(false);
  });
});
