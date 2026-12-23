import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { initSync } from "@tutorials/rust/meisai/docs/pkg/meisai.js";
import mainSource from "@tutorials/rust/step-14-page/docs/main.js?raw";
import { STAGES, STATEMENTS, follow } from "./flow";

const WASM = resolve(
  import.meta.dirname,
  "../../../../../tutorials/rust/meisai/docs/pkg/meisai_bg.wasm",
);

const hex = (bytes: Uint8Array) =>
  [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join(" ");

describe("選んだファイルが画面に出るまでの図", () => {
  beforeAll(() => {
    initSync({ module: readFileSync(WASM) });
  });

  it("段階の書き方と画面の文字は、読者が書くmain.jsと同じ", () => {
    for (const { code } of STAGES) expect(mainSource).toContain(code);
    for (const text of ["件を集計しました", "か月連続", "`月$"]) {
      expect(mainSource).toContain(text);
    }
  });

  it("どの明細にも、段階と同じ数の説明がある", () => {
    for (const { notes } of STATEMENTS) {
      expect(notes).toHaveLength(STAGES.length);
    }
  });

  it("文字コードが違っても、文字にしたあとは同じになる", () => {
    const [shiftJis, utf8] = STATEMENTS;
    expect(shiftJis.bytes).not.toEqual(utf8.bytes);
    expect(follow(shiftJis)).toEqual(follow(utf8));
  });

  it("「日付」のバイトは、説明に書いたとおり", () => {
    const [shiftJis, utf8] = STATEMENTS;
    for (const [{ bytes, notes }, length] of [
      [shiftJis, 4],
      [utf8, 6],
    ] as const) {
      expect(notes[0]).toContain(
        `${hex(bytes.slice(0, length))}の${length}バイト`,
      );
    }
  });

  it("rowsとして見せる行は、Rustが集計した行と同じ", () => {
    for (const statement of STATEMENTS) {
      const { report } = follow(statement);
      expect(report.count).toBe(statement.rows.length);
      expect(report.months).toEqual(
        statement.rows.map(({ month, yen }) => ({ name: month, yen })),
      );
    }
  });

  it("金額の列が無ければ、Rustが返した理由が残る", () => {
    expect(follow(STATEMENTS[2]).note.message).toBe(
      "「金額」の列が見つかりません",
    );
  });
});
