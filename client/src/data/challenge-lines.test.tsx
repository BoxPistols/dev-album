import type { ComponentProps, ComponentType } from "react";
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Router } from "wouter";
import type CodingChallenge from "@/components/CodingChallenge";
import { OSProvider } from "@/contexts/OSContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { gradeChallenge } from "@/lib/challenge-grade";
import {
  codeEnd,
  findSpots,
  placeSpots,
  spotParts,
} from "@/lib/challenge-spots";
import { level1Challenges } from "@/pages/Training";
import { level2Challenges } from "./training-level2";
import { level3Challenges } from "./training-level3";
import { level4Challenges } from "./training-level4";

// ============================================================
// サイトのすべてのコード問題で、書き換える行が示せることと、
// 1行だけ間違えたときに「正解」にならず、その行が指されることを確かめる
// ============================================================

type ChallengeProps = ComponentProps<typeof CodingChallenge>;
type Question = Pick<
  ChallengeProps,
  "title" | "initialCode" | "answer" | "keywords" | "validator" | "edits"
>;

const found: Question[] = [];
vi.mock("@/components/CodingChallenge", async (original) => ({
  ...(await original<object>()),
  default: (props: ChallengeProps) => {
    found.push(props);
    return null;
  },
}));
// コードの色付けは時間がかかり、ここでは見ない
vi.mock("@/components/CodePreview", () => ({ default: () => null }));
vi.mock("@/components/CodeBlock", () => ({ default: () => null }));

/**
 * 何を書いてもよい行。模範解答は一例なので、間違いを決められない。
 * 題名と、模範解答の行の書き出しで示す
 */
const FREE_LINES: Record<string, string[]> = {
  // 好きな名前を書く
  "名前を書いて、画面に出す": ["const name = "],
};

const WRONG = "zzz";

function check({
  title,
  initialCode,
  answer,
  keywords,
  validator,
  edits,
}: Question) {
  const rows = initialCode.split("\n");
  for (const edit of edits ?? [])
    expect(
      rows.filter((row) => row.trim().startsWith(edit)),
      `${title}: editsの「${edit}」`,
    ).toHaveLength(1);
  const spots = findSpots(initialCode, answer, keywords, edits);
  expect(
    spots.length,
    `${title}: 書き換える行を示せない。空欄（___）を置くか、editsに行の書き出しを並べる`,
  ).toBeGreaterThan(0);

  // 構文は、書き換えた行の採点とは別に確かめる（editor-validation.test.ts、challenge-check.test.ts）
  const grade = (code: string) =>
    gradeChallenge(
      {
        code,
        answer,
        initialCode,
        keywords,
        validator,
        previewType: "terminal",
      },
      placeSpots(spots, initialCode, code),
    );
  const passes = (code: string) => grade(code).result.status === "correct";
  /** 書き換える行に、指定した行を入れたコード。指定の無い行には模範解答を入れる */
  const fill = (changed: Record<number, string> = {}) =>
    rows
      .map((row, line) => {
        const index = spots.findIndex((spot) => spot.line === line);
        return index < 0 ? row : (changed[index] ?? spots[index].answer);
      })
      .join("\n");

  expect(passes(fill()), `${title}: 模範解答が正解にならない`).toBe(true);

  // 説明の行にも空欄がある問題では、説明にして残した元の行と見分けが付かない
  const asked = rows.some((row) => /^\s*\/\/.*___/.test(row));
  /** 模範解答のうち、書き換える行のほかを触ったコード */
  const solved = fill().split("\n");
  const at = placeSpots(spots, initialCode, fill());
  const touched: Record<string, string[]> = {
    説明を消した: solved.map((row) => row.slice(0, codeEnd(row))),
    行のあいだを空けた: solved.flatMap((row) => [row, ""]),
    元の行を説明にして残した: solved.flatMap((row, line) => {
      const placed = at.find(({ start }) => start === line);
      return placed && !asked
        ? [`// ${rows[placed.spot.line].trim()}`, row]
        : [row];
    }),
  };
  for (const [name, lines] of Object.entries(touched))
    expect(
      passes(lines.join("\n")),
      `${title}: ${name}だけで、正解にならない`,
    ).toBe(true);
  // 書き換える行を1つ消したら、その行だけが「消えた」になる
  at.forEach(({ start, end }, index) => {
    if (end - start !== 1) return;
    const code = solved.toSpliced(start, 1).join("\n");
    const lost = placeSpots(spots, initialCode, code).flatMap((placed, i) =>
      placed.end === placed.start ? [i] : [],
    );
    expect(lost, `${title}: ${start + 1}行目を消したとき`).toEqual([index]);
  });

  const free = FREE_LINES[title] ?? [];
  const strict = spots.flatMap(({ answer: row }, index) =>
    free.some((start) => row.trim().startsWith(start)) ? [] : [index],
  );
  /** 書き換える所を、並べた文字に替えた行 */
  const put = (index: number, words: readonly string[]) => {
    const { line, parts } = spots[index];
    let from = 0;
    const filled = parts.map(([start, end], i) => {
      const before = rows[line].slice(from, start);
      from = end;
      return before + words[i];
    });
    return filled.join("") + rows[line].slice(from);
  };
  /** 模範解答で、書き換える所に入っている文字。行の形ごと変わる模範解答では空 */
  const words = spots.map((spot, index) => {
    const row = spot.answer;
    return row.includes("\n")
      ? []
      : spotParts({ spot, start: 0, end: 1, text: row }, initialCode).map(
          ([start, end]) => row.slice(start, end),
        );
  });
  /** 間違えたコードが正解にならず、間違えた行のどれかだけが指されることを確かめる */
  const fails = (what: string, changed: Record<number, string>) => {
    const code = fill(changed);
    const { result, states } = grade(code);
    const pointed = states.flatMap((state, i) =>
      state === "wrong" ? [i] : [],
    );
    expect(result.status, `${title}: ${what}、正解になる\n${code}`).not.toBe(
      "correct",
    );
    if (validator) return;
    expect(
      [pointed.length > 0, pointed.filter((index) => !(index in changed))],
      `${title}: ${what}、その行が正しく指されない\n${code}`,
    ).toEqual([true, []]);
  };

  for (const index of strict) {
    const { line, parts } = spots[index];
    const where = `${line + 1}行目`;
    fails(`${where}を間違えても`, {
      [index]: put(
        index,
        parts.map(() => WRONG),
      ),
    });
    // 1行に空欄が2つ以上あれば、1つだけ間違えたときも確かめる
    if (parts.length > 1 && words[index].length === parts.length)
      parts.forEach((_, part) =>
        fails(`${where}の${part + 1}つ目の空欄だけを間違えても`, {
          [index]: put(index, words[index].with(part, WRONG)),
        }),
      );
  }
  // 2つの行の答えを、取り違えて書いたとき
  for (const a of strict)
    for (const b of strict) {
      if (b <= a || words[a].length === 0) continue;
      if (words[a].length !== words[b].length) continue;
      if (words[a].join() === words[b].join()) continue;
      fails(
        `${spots[a].line + 1}行目と${spots[b].line + 1}行目を取り違えても`,
        {
          [a]: put(a, words[b]),
          [b]: put(b, words[a]),
        },
      );
    }
}

const sources = import.meta.glob<string>("../pages/**/*.tsx", {
  query: "?raw",
  import: "default",
  eager: true,
});
const pages = import.meta.glob<{ default: ComponentType }>("../pages/**/*.tsx");
const paths = Object.keys(pages).filter(
  (path) =>
    sources[path].includes("<CodingChallenge") &&
    !path.endsWith("/Training.tsx"),
);

describe("コード問題の、書き換える行", () => {
  beforeEach(() => {
    found.length = 0;
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }));
    class Observer {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal("IntersectionObserver", Observer);
    vi.stubGlobal("ResizeObserver", Observer);
  });
  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it.each(paths)("%s", async (path) => {
    // WSLのページは、Windowsを選んだときだけ中身が出る
    if (path.includes("/WSL2")) localStorage.setItem("selectedOS", "windows");
    const Page = (await pages[path]()).default;
    render(
      <ThemeProvider>
        <OSProvider>
          <Router>
            <Page />
          </Router>
        </OSProvider>
      </ThemeProvider>,
    );
    expect(found.length).toBeGreaterThan(0);
    new Map(found.map((question) => [question.title, question])).forEach(check);
  });

  it.each([
    ["レベル1", level1Challenges],
    ["レベル2", level2Challenges],
    ["レベル3", level3Challenges],
    ["レベル4", level4Challenges],
  ] as [string, Question[]][])("トレーニングの%s", (_, questions) =>
    questions.forEach(check),
  );
});
