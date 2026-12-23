import { describe, expect, it } from "vitest";
import { SNIPPETS } from "./data";
import { INTEGERS, explain, parseInteger } from "./integer";
import { PARSE_CASES } from "./snippets";

const lines = SNIPPETS.parse.result.output.split("\n");
const ranges = lines.slice(0, INTEGERS.length);
const results = lines.slice(INTEGERS.length);

const KIND = {
  empty: "Empty",
  digit: "InvalidDigit",
  large: "PosOverflow",
  small: "NegOverflow",
};

describe("文字列を数にする図", () => {
  it("型に入る範囲が、Rustの型と同じ", () => {
    expect(INTEGERS.map(({ min, max }) => `${min} ${max}`)).toEqual(ranges);
  });

  it("実物のparseと同じ結果になる", () => {
    const shown = PARSE_CASES.flatMap((text) =>
      INTEGERS.map((type) => {
        const parsed = parseInteger(text, type);
        return parsed.ok
          ? `Ok(${parsed.value})`
          : `Err(ParseIntError { kind: ${KIND[parsed.reason]} })`;
      }),
    );
    expect(shown).toEqual(results);
  });

  it("数にならない理由を、型に合わせて出す", () => {
    const [u8, u16, i64] = INTEGERS;
    expect(explain("300", u8).message).toBe("止まる: 255より大きい");
    expect(explain("-1290", u16).message).toBe(
      "止まる: 0より小さい数は入らない",
    );
    expect(explain("-1290", i64)).toEqual({ ok: true, message: "-1290になる" });
    expect(explain("1,290", i64).message).toBe("止まる: 数字でない文字がある");
  });
});
