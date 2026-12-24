import { expect, it } from "vitest";
import { FIELDS, START, invalidFields } from "./rules";

const ids = (values: Parameters<typeof invalidFields>[0]) =>
  invalidFields(values).map(({ id }) => id);

it("2つの画面で、直す所の数は同じ、場所は違う", () => {
  expect(ids(START.A)).toEqual(["kana", "phone"]);
  expect(ids(START.B)).toEqual(["postal", "people"]);
});

it("直し方の例のとおりに書くと、通る", () => {
  for (const { accepts, help } of FIELDS) {
    const example = help.split("例: ")[1];
    expect(example).toMatch(accepts);
  }
});
