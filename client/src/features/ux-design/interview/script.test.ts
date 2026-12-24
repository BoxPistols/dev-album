import { expect, it } from "vitest";
import { LIMIT, QUESTIONS, eventsOf } from "./script";

it("実際にあった1回を聞いた質問だけが、出来事を返す", () => {
  for (const { style, event } of QUESTIONS) {
    expect(event !== null).toBe(style === "past");
  }
});

it("決まった数の質問で、4つの出来事を集められる", () => {
  const past = QUESTIONS.filter(({ style }) => style === "past");
  expect(past).toHaveLength(LIMIT);
  expect(eventsOf(past)).toHaveLength(4);
});
