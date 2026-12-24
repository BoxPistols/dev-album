import { describe, expect, it } from "vitest";
import { CARDS, START, isComplete } from "../card-sort/cards";
import {
  NEW_RUN,
  TASKS,
  isFinished,
  itemsIn,
  openBox,
  pickItem,
  summarize,
  treeOf,
} from "./trees";

describe("木", () => {
  it.each(["staff", "guest"] as const)("%sの木に、全部のカードがある", (id) => {
    const tree = treeOf(id, START);
    expect(tree && isComplete(tree.places)).toBe(true);
    const all = tree ? [0, 1, 2].flatMap((box) => itemsIn(tree, box)) : [];
    expect(all).toHaveLength(CARDS.length);
  });

  it("自分の木は、全部分けて名前が付くまで使えない", () => {
    expect(treeOf("own", START)).toBeNull();
    const places = Object.fromEntries(CARDS.map(({ id }) => [id, 0 as const]));
    expect(treeOf("own", { ...START, places })).not.toBeNull();
    expect(treeOf("own", { names: ["a", " ", "c"], places })).toBeNull();
  });
});

describe("課題の進み方", () => {
  it("違う箱を開いた回数が、課題ごとに残る", () => {
    let run = openBox(NEW_RUN, 1);
    // 同じ箱をもう一度押しても、数えない
    run = openBox(run, 1);
    run = pickItem(run, "parking");
    expect(run.wrong).toBe("parking");
    run = openBox(run, 0);
    expect(run.wrong).toBeNull();
    run = pickItem(run, TASKS[0].goal);
    expect(run).toEqual({ ...NEW_RUN, finished: [2] });
    for (const { goal } of TASKS.slice(1)) {
      run = pickItem(openBox(run, 0), goal);
    }
    expect(isFinished(run)).toBe(true);
    expect(summarize(run)).toEqual({ boxes: 4, direct: 2 });
  });
});
