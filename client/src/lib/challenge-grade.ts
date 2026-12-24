import {
  blankCounts,
  checkChallenge,
  collapse,
  isReadable,
  type ChallengeInput,
  type ChallengeResult,
} from "./challenge-check";
import {
  changesAround,
  judgeSpots,
  type Change,
  type PlacedSpot,
  type SpotState,
} from "./challenge-spots";

// ============================================================
// 「チェックする」を押したときの採点（specs/coding-challenge.md）
// コード全体の結果と、書き換える行ごとの結果を、食い違わないように決める
// ============================================================

/**
 * 書き換える行の結果だけでは示せない所。書き換える行と重なることもある。
 * blank: 空欄が残っている / faulty: 書き方の誤りがある / stopped: 読むのが止まった / gone: 要る行が消えている
 */
export interface Trouble {
  kind: "blank" | "faulty" | "stopped" | "gone";
  /** いまのコードの範囲。[はじめ, 終わり)。行が消えていれば、長さ0 */
  start: number;
  end: number;
  /** その行のコード。消えていれば、元のコードの行 */
  text: string;
}

export interface Grade {
  result: ChallengeResult;
  /** 書き換える行ごとの結果 */
  states: SpotState[];
  troubles: Trouble[];
}

/** 書き換える行のほかに残っている空欄 */
export function strayBlanks(
  placed: readonly PlacedSpot[],
  initialCode: string,
  code: string,
): Trouble[] {
  const rows = code.split("\n");
  return blankCounts(code, initialCode).flatMap((count, row): Trouble[] =>
    count === 0 || placed.some(({ start, end }) => row >= start && row < end)
      ? []
      : [{ kind: "blank", start: row, end: row + 1, text: rows[row] }],
  );
}

/**
 * 書き方の誤りがある所を探す。
 * 1か所だけを、元の行（書き換える行は模範解答）に戻して読めるようになれば、誤りはそこにある。
 * 1つに決まらないときは、読むのが止まった行を返す
 */
function findFault(
  { code, answer, previewType }: ChallengeInput,
  placed: readonly PlacedSpot[],
  initialCode: string,
  line: number | undefined,
): Trouble[] {
  const rows = code.split("\n");
  const reads = ({ start, end, text }: Change) =>
    isReadable(
      rows.toSpliced(start, end - start, text).join("\n"),
      answer,
      previewType,
    );
  const fixes = [
    ...placed.map(({ spot, start, end }) => ({
      start,
      end,
      text: spot.answer,
    })),
    ...changesAround(placed, initialCode, code),
  ].filter(reads);
  // 続きの行まで含めて戻した物より、狭い範囲で直る方を採る
  const tight = fixes.filter(
    (fix) =>
      !fixes.some(
        ({ start, end }) =>
          end - start < fix.end - fix.start &&
          start >= fix.start &&
          end <= fix.end,
      ),
  );
  const stop = line === undefined ? -1 : line - 1;
  const [fix] = tight;
  // 書き足した続きの中で止まっているときは、止まった行の方が近い
  if (tight.length === 1 && !(stop > fix.start && stop < fix.end)) {
    const gone = fix.end === fix.start;
    return [
      {
        kind: gone ? "gone" : "faulty",
        start: fix.start,
        end: fix.end,
        text: gone ? fix.text.split("\n")[0] : rows[fix.start],
      },
    ];
  }
  return stop < 0
    ? []
    : [
        {
          kind: "stopped",
          start: stop,
          end: stop + 1,
          text: rows[stop] ?? "",
        },
      ];
}

/** 採点する。語がそろっていても、書く行を取り違えていれば正解にしない */
export function gradeChallenge(
  input: ChallengeInput & { initialCode: string },
  placed: readonly PlacedSpot[],
): Grade {
  const { code, answer, initialCode, keywords, validator } = input;
  const judged = judgeSpots(placed, initialCode, code, keywords);
  const result = checkChallenge(input);
  switch (result.status) {
    case "correct": {
      const trusted = validator || collapse(code) === collapse(answer);
      return !trusted && judged.includes("wrong")
        ? { result: { status: "mismatch" }, states: judged, troubles: [] }
        : { result, states: judged.map(() => "ok"), troubles: [] };
    }
    case "blank":
      return {
        result,
        states: judged,
        troubles: strayBlanks(placed, initialCode, code),
      };
    case "syntax": {
      const troubles = findFault(input, placed, initialCode, result.line);
      const [fault] = troubles;
      const states = judged.map((state, i): SpotState => {
        if (state === "gone") return state;
        if (fault?.kind === "faulty" && fault.start === placed[i].start)
          return "wrong";
        // 読めないコードは動かせないので、語がそろっている行も「合っています」とは言わない
        if (state === "ok" || state === "edited")
          return fault ? "edited" : "wrong";
        return state;
      });
      return { result, states, troubles };
    }
    case "mismatch": {
      // どの行も間違いと言い切れないときは、書き換えた行をすべて見直してもらう
      const unclear = judged.every(
        (state) => state === "ok" || state === "edited",
      );
      return {
        result,
        states: unclear ? judged.map(() => "wrong") : judged,
        troubles: [],
      };
    }
    default:
      return { result, states: judged, troubles: [] };
  }
}
