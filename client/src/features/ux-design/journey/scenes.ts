export interface Scene {
  phase: string;
  did: string;
  said: string;
}

/** 本文のジャーニーマップと同じ5つの場面。発言は架空の作例 */
export const SCENES: readonly Scene[] = [
  {
    phase: "認知",
    did: "友達の写真を見て、商品を知る",
    said: "こんなのがあるんだ。ちょっと良さそう。",
  },
  {
    phase: "検討",
    did: "タブを5つ開いて、ほかの商品と比べる",
    said: "違いがよく分からなくて、少し疲れました。",
  },
  {
    phase: "購入",
    did: "最後の画面で、送料を初めて見る",
    said: "え、送料がこんなに？ やめようかと思いました。",
  },
  {
    phase: "利用",
    did: "届いた箱を開けて、使い始める",
    said: "思ったより使いやすい。買ってよかったです。",
  },
  {
    phase: "推奨",
    did: "レビューを書こうとして、欄を探す",
    said: "おすすめしたいのに、どこに書くんだろう。",
  },
];

export const MIN = -2;
export const MAX = 2;

export const FEELING: Record<number, string> = {
  [-2]: "とても悪い",
  [-1]: "悪い",
  0: "ふつう",
  1: "良い",
  2: "とても良い",
};

export interface Fix {
  label: string;
  /** SCENESの番号 */
  scene: number;
  lift: number;
}

export const FIXES: readonly Fix[] = [
  { label: "送料を、商品の画面で見せる", scene: 2, lift: 2 },
  { label: "ほかの商品との比較表を置く", scene: 1, lift: 1 },
  { label: "箱に、お礼の手紙を入れる", scene: 3, lift: 1 },
];

export type Scores = readonly number[];

export function applyFix(scores: Scores, fix: Fix | null): Scores {
  if (!fix) return scores;
  return scores.map((score, i) =>
    i === fix.scene ? Math.min(MAX, score + fix.lift) : score,
  );
}

/** 曲線の読み取り */
export function readCurve(scores: Scores) {
  const lowest = Math.min(...scores);
  const drops = scores.slice(1).map((score, i) => scores[i] - score);
  const steepest = Math.max(0, ...drops);
  return {
    average: scores.reduce((sum, score) => sum + score, 0) / scores.length,
    lowest,
    /** いちばん低い場面。同じ高さなら、全部 */
    lowestPhases: SCENES.filter((_, i) => scores[i] === lowest).map(
      ({ phase }) => phase,
    ),
    /** 隣の場面へ移るときの、いちばん大きな下がり方 */
    steepest,
    steepestAt:
      steepest === 0
        ? null
        : `${SCENES[drops.indexOf(steepest)].phase}→${SCENES[drops.indexOf(steepest) + 1].phase}`,
  };
}
