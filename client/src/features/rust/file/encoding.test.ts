import { describe, expect, it } from "vitest";
import cardB from "../result/card-b.csv?raw";
import { bytesOf, readAsShiftJis, readAsUtf8 } from "./encoding";
import recorded from "./recorded.json";
import { NAMES } from "./runs";

const TEXTS = [...NAMES, cardB];
const codes = (text: string) => [...text].map((c) => c.codePointAt(0)!);

/** 実物のRustの結果。TEXTSの順に、[保存したバイト, read_textの結果, UTF-8のバイトをShift_JISとして読んだ結果] */
const RUST = recorded.runs.encodings.output
  .split("\n")
  .filter((line) => line.startsWith("[["))
  .map((line) => JSON.parse(line) as [number[], number[], number[]]);

describe("文字コードの図", () => {
  it("記録が、店名の数だけある", () => {
    expect(RUST).toHaveLength(TEXTS.length);
  });

  it.each(TEXTS.map((text, i) => ({ text, rust: RUST[i] })))(
    "Rustと同じバイトで保存し、同じ文字に読む: $text",
    ({ text, rust: [bytes, read, garbled] }) => {
      const file = [...text].flatMap((c) => bytesOf(c, "Shift_JIS")!);
      expect(file).toEqual(bytes);
      const saved = Uint8Array.from(file);
      expect(codes(readAsUtf8(saved) ?? readAsShiftJis(saved))).toEqual(read);
      const utf8 = new TextEncoder().encode(text);
      expect(codes(readAsShiftJis(utf8))).toEqual(garbled);
    },
  );

  it("UTF-8で保存した文字は、UTF-8として読める", () => {
    for (const text of TEXTS) {
      const file = [...text].flatMap((c) => bytesOf(c, "UTF-8")!);
      expect(readAsUtf8(Uint8Array.from(file))).toBe(text);
    }
  });

  it("Shift_JISに無い文字は、保存できない", () => {
    expect(bytesOf("한", "Shift_JIS")).toBeNull();
    expect(bytesOf("𠮷", "Shift_JIS")).toBeNull();
  });
});
