import { expect, it } from "vitest";
import { IDEAS, MAX_IDEAS, chooseProblem, run } from "./story";

it("声が4人までは写真、5人からは空き枠に絞られる", () => {
  const chosen = [1, 2, 3, 4, 5, 6, 7, 8].map(chooseProblem);
  expect(chosen).toEqual([
    "photo",
    "photo",
    "photo",
    "photo",
    "slots",
    "slots",
    "slots",
    "slots",
  ]);
});

it("前半が狭いと、後半を広げても4人どまり", () => {
  expect(run(1, MAX_IDEAS).best.reached).toBe(4);
});

it("前半だけを広げても、案が1つでは4人どまり", () => {
  expect(run(8, 1).best.reached).toBe(4);
});

it("両方を広げると、9人に着く", () => {
  expect(run(5, 4).best.reached).toBe(9);
  expect(run(8, MAX_IDEAS).best.reached).toBe(9);
});

it("課題ごとの案の数がそろっている", () => {
  expect(IDEAS.photo).toHaveLength(IDEAS.slots.length);
});
