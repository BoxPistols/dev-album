import { describe, expect, it } from "vitest";
import { gradeChallenge } from "./challenge-grade";
import { findSpots, placeSpots } from "./challenge-spots";

const initialCode = [
  "function App() {",
  "  const onKey = (e) => {",
  "    if (e.key === '___') { // 増やす",
  "      setCount((prev) => prev + 1);",
  "    }",
  "    if (e.key === '___') { // 減らす",
  "      setCount((prev) => prev - 1);",
  "    }",
  "  };",
  "  return <Box title='___' onKey={onKey} />;",
  "}",
].join("\n");
const fill = (...words: string[]) =>
  words.reduce((code, word) => code.replace("___", word), initialCode);
const answer = fill("ArrowUp", "ArrowDown", "数");
const keywords = ["'ArrowUp'", "'ArrowDown'", "title='数'"];
const spots = findSpots(initialCode, answer, keywords);
const grade = (code: string) => {
  const { result, states, troubles } = gradeChallenge(
    { code, answer, initialCode, keywords, previewType: "jsx" },
    placeSpots(spots, initialCode, code),
  );
  return {
    status: result.status,
    states,
    troubles: troubles.map(({ kind, start }) => `${kind}:${start + 1}`),
  };
};

describe("gradeChallenge: コード全体と、行ごとの結果", () => {
  it("正解なら、どの行も合っている", () => {
    expect(grade(answer)).toEqual({
      status: "correct",
      states: ["ok", "ok", "ok"],
      troubles: [],
    });
  });

  it("語がそろっていても、書く行を取り違えていれば正解にしない", () => {
    expect(grade(fill("ArrowDown", "ArrowUp", "数"))).toEqual({
      status: "mismatch",
      states: ["wrong", "wrong", "ok"],
      troubles: [],
    });
  });

  it("空欄のある行を写して増やしたら、書き換える行のほかに残った空欄も示す", () => {
    const code = answer.replace("  return", "  const again = '___';\n  return");
    expect(grade(code)).toEqual({
      status: "blank",
      states: ["ok", "ok", "ok"],
      troubles: ["blank:10"],
    });
  });
});

describe("gradeChallenge: 書き方の誤りがある所", () => {
  it("書き換える行にあれば、その行を直す行にする", () => {
    expect(grade(answer.replace("'ArrowDown'", "'ArrowDown"))).toEqual({
      status: "syntax",
      states: ["edited", "wrong", "edited"],
      troubles: ["faulty:6"],
    });
  });

  it("書き換える行のすぐ下でも、読むのが止まった場所が分からなくても、誤りのある行を示す", () => {
    const wide = answer.replace(
      "setCount((prev) => prev + 1)",
      "setCount（(prev) => prev + 1）",
    );
    expect(grade(wide).troubles).toEqual(["faulty:4"]);
    // Sucraseは、属性の引用符が閉じていないと、場所を言わない
    const open = answer.replace("title='数'", "title='数");
    expect(grade(open).troubles).toEqual(["faulty:10"]);
  });

  it("要る行が消えていれば、消えた場所と、元の行を示す", () => {
    const rows = answer.split("\n");
    expect(grade(rows.toSpliced(8, 1).join("\n")).troubles).toEqual(["gone:9"]);
    expect(grade(rows.toSpliced(2, 1).join("\n"))).toMatchObject({
      states: ["gone", "edited", "edited"],
      troubles: ["gone:3"],
    });
  });

  it("誤りが2か所にあって1つに決まらなければ、読むのが止まった行を示す", () => {
    const code = answer
      .replace("prev + 1)", "prev + 1")
      .replace("prev - 1)", "prev - 1");
    expect(grade(code).troubles).toEqual(["stopped:4"]);
  });
});
