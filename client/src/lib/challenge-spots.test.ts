import { describe, expect, it } from "vitest";
import {
  alignLines,
  findSpots,
  judgeSpots,
  spotParts,
  placeSpots,
  spotProgress,
} from "./challenge-spots";

const initialCode = [
  "const total = 0;",
  "const box = make();",
  "",
  "box.y = 0;   // 平均にする",
  "box.z = atan2(0, 2);",
  "render(box);",
].join("\n");
const answer = "box.y = (left + right) / 2;\nbox.z = atan2(right - left, 2);";
const keywords = ["(left + right) / 2", "atan2(right - left, 2)"];
const edits = ["box.y = 0;", "box.z ="];
const spots = findSpots(initialCode, answer, keywords, edits);

const cut = (code: string, line: number, [start, end]: [number, number]) =>
  code.split("\n")[line].slice(start, end);
const judge = (code: string) =>
  judgeSpots(placeSpots(spots, initialCode, code), initialCode, code, keywords);

describe("findSpots: 書き換える行", () => {
  it("空欄のある行を、空欄の場所ごと返す。番号の付いた空欄も数える", () => {
    const code = "git ___ ___ main\n# 説明\n## ___1";
    const found = findSpots(code, "git switch -c main\n# 説明\n## 状態", [
      "switch -c",
      "状態",
    ]);
    expect(found.map(({ line, keywords: needed }) => [line, needed])).toEqual([
      [0, [0]],
      [2, [1]],
    ]);
    expect(found[0].parts.map((part) => cut(code, 0, part))).toEqual([
      "___",
      "___",
    ]);
    expect(found[1].parts.map((part) => cut(code, 2, part))).toEqual(["___1"]);
  });

  it("空欄が無ければeditsの行を返し、模範解答と違う所だけを囲む", () => {
    expect(spots.map(({ line, keywords: needed }) => [line, needed])).toEqual([
      [3, [0]],
      [4, [1]],
    ]);
    expect(
      spots.map(({ line, parts }) => cut(initialCode, line, parts[0])),
    ).toEqual(["0", "0"]);
  });

  it.each([
    ["part.castShadow = false;", "part.castShadow = true;", "false"],
    [
      "new Cylinder(0.5, 0.5, 2.2, 8);",
      "new Cylinder(0.32, 0.5, 2.2, 64);",
      "0.5, 0.5, 2.2, 8",
    ],
    ["mapped = min(c, 1.0);", "mapped = c / (1.0 + c);", "min(c, 1.0)"],
    [
      "make({ color: 1, rough: 0.25 });",
      "make({ color: 1, rough: 0.25, metal: 1 });",
      "0.25",
    ],
    ["const power = 0;", "const power = evening ? 3 : 0;", "0"],
    ["max = Math.PI;", "max = Math.PI / 2;", "Math.PI"],
  ])(
    "%s: 単語や括弧の途中では切らない。書き足すだけの行では、隣の値を囲む",
    (before, after, expected) => {
      const [spot] = findSpots(before, after, [], [before]);
      expect(cut(before, 0, spot.parts[0])).toBe(expected);
    },
  );
});

describe("placeSpots: 書き換えたあとの行", () => {
  it("同じ行は、上や下に行を足しても組になる", () => {
    expect(
      alignLines(
        ["a();", "b();", "c();"],
        ["// 足した", "a();", "b();", "x();", "c();"],
      ),
    ).toEqual([1, 2, 4]);
  });

  it("上に行を足しても、行を消しても、印は元の行に付いていく", () => {
    const code = initialCode
      .replace("const total = 0;\n", "")
      .replace("box.y = 0;", "const y = 1;\nbox.y = y;");
    expect(
      placeSpots(spots, initialCode, code).map(({ start, text }) => [
        start,
        text.trim().slice(0, 9),
      ]),
    ).toEqual([
      [3, "box.y = y"],
      [4, "box.z = a"],
    ]);
  });

  it("すぐ下に書き足した行は、その行の続きとみなす", () => {
    const code = initialCode.replace(
      "box.y = 0;   // 平均にする",
      "box.y =\n  (left + right) / 2;",
    );
    expect(judge(code)).toEqual(["ok", "todo"]);
  });

  it("行を消すと、消えたことが分かる", () => {
    const code = initialCode
      .split("\n")
      .filter((row) => !row.startsWith("box."))
      .join("\n");
    expect(judge(code)).toEqual(["gone", "gone"]);
  });
});

describe("placeSpots: ほかの行を触ったとき", () => {
  const solved = initialCode
    .replace("box.y = 0", "box.y = (left + right) / 2")
    .replace("atan2(0", "atan2(right - left");
  const at = (code: string) =>
    placeSpots(spots, initialCode, code).map(({ start, end }) => [start, end]);

  it("行の終わりの説明を消しても、まだ書き換えていないまま", () => {
    const code = initialCode.replace("   // 平均にする", "");
    expect(at(code)).toEqual([
      [3, 4],
      [4, 5],
    ]);
    expect(judge(code)).toEqual(["todo", "todo"]);
  });

  it("行のあいだに空の行を足しても、続きとみなさない", () => {
    const code = solved.split("\n").join("\n\n");
    expect(at(code)).toEqual([
      [6, 7],
      [8, 9],
    ]);
    expect(judge(code)).toEqual(["ok", "ok"]);
  });

  it("2つの行を入れ替えても、それぞれの行に付いていく", () => {
    const [a, b, c, y, z, end] = solved.split("\n");
    const code = [a, b, c, z, y, end].join("\n");
    expect(at(code)).toEqual([
      [4, 5],
      [3, 4],
    ]);
    expect(judge(code)).toEqual(["ok", "ok"]);
  });

  it("前の行の後ろへつないでも、行を見失わない", () => {
    const code = solved.replace("   // 平均にする\nbox.z", " box.z");
    expect(judge(code)).toEqual(["ok", "ok"]);
  });
});

describe("judgeSpots: 行ごとの判定", () => {
  it("元のままなら「まだ」。空白を変えただけでも「まだ」", () => {
    expect(judge(initialCode)).toEqual(["todo", "todo"]);
    expect(
      judge(initialCode.replace("box.y = 0;   //", "  box.y =  0; //")),
    ).toEqual(["todo", "todo"]);
  });

  it("合っている行と、合っていない行を分ける", () => {
    expect(
      judge(
        initialCode
          .replace("box.y = 0", "box.y = (left+right)/2")
          .replace("atan2(0", "atan2(left"),
      ),
    ).toEqual(["ok", "wrong"]);
  });

  it("要る語をほかの行に書いたときは、間違いと言い切らない", () => {
    const code = initialCode
      .replace("box.y = 0;", "box.y = y;")
      .replace("render(box);", "render(box);\nconst y = (left + right) / 2;");
    expect(judge(code)[0]).toBe("edited");
  });

  it("2つの行の答えを取り違えたら、どちらも直す行になる", () => {
    const code = initialCode
      .replace("box.y = 0", "box.y = atan2(right - left, 2)")
      .replace("atan2(0, 2)", "(left + right) / 2");
    expect(judge(code)).toEqual(["wrong", "wrong"]);
  });

  it("元の行を残して、下に書き足しただけなら、まだ書き換えていない", () => {
    const code = initialCode.replace(
      "box.z = atan2(0, 2);",
      "box.z = atan2(0, 2);\nconst slope = right;",
    );
    expect(judge(code)[1]).toBe("todo");
  });

  it("空欄が2つある行は、1つ埋めても「まだ」で、残りの空欄だけを囲む", () => {
    const git = "git ___ ___ main";
    const [placed] = placeSpots(
      findSpots(git, "git switch -c main", ["switch -c"]),
      git,
      "git switch ___ main",
    );
    expect(spotProgress(placed, git)).toBe("todo");
    expect(
      spotParts(placed, git).map((part) => cut("git switch ___ main", 0, part)),
    ).toEqual(["___"]);
  });

  it("埋めた後は、空欄に入れた物を返す。消えた行には、範囲が無い", () => {
    const filled = initialCode.replace("atan2(0", "atan2(left * 2");
    const [, second] = placeSpots(spots, initialCode, filled);
    expect(
      spotParts(second, initialCode).map((part) => cut(filled, 4, part)),
    ).toEqual(["left * 2"]);
    const [gone] = placeSpots(
      spots,
      initialCode,
      initialCode.replace("box.y = 0;   // 平均にする\n", ""),
    );
    expect(spotParts(gone, initialCode)).toEqual([]);
  });
});

describe("spotParts: 空欄に入れた物", () => {
  const partsIn = (before: string, answerRow: string, after: string) => {
    const [placed] = placeSpots(findSpots(before, answerRow), before, after);
    return spotParts(placed, before).map((part) => cut(after, 0, part));
  };

  it("行の終わりの説明を消しても、空欄に入れた物だけを返す", () => {
    const before =
      "<b style={{ position: '___', top: 0 }}>{/* ← ここを埋める */}";
    const answerRow = "<b style={{ position: 'relative', top: 0 }}>";
    expect(
      partsIn(
        before,
        answerRow,
        "<b style={{ position: 'absolute', top: 0 }}>",
      ),
    ).toEqual(["absolute"]);
  });

  it("空白の入れ方と引用符の種類が違っても、場所が分かる。空にした空欄は、長さ0", () => {
    const before = "make('___',  ___ );";
    const answerRow = "make('box', 2 );";
    expect(partsIn(before, answerRow, 'make( "ball" ,3);')).toEqual([
      "ball",
      "3",
    ]);
    expect(partsIn(before, answerRow, "make('', 2 );")).toEqual(["", "2"]);
  });

  it("後ろの引用符やカンマまで消えて場所が決まらないときは、何も返さない", () => {
    const before = "display: '___',";
    const answerRow = "display: 'flex',";
    expect(partsIn(before, answerRow, "display: 'grid,")).toEqual([]);
    expect(partsIn(before, answerRow, "display: 'grid'")).toEqual([]);
  });

  it("空欄のあいだに空白を続けて打っても、すぐに終わる", () => {
    const before = "claude ___ ___ github --url ___";
    const after = `claude${" ".repeat(400)}s`;
    const [placed] = placeSpots(
      findSpots(before, "claude mcp add github --url https://a.example"),
      before,
      after,
    );
    const start = performance.now();
    spotParts(placed, before);
    expect(performance.now() - start).toBeLessThan(100);
  });
});
