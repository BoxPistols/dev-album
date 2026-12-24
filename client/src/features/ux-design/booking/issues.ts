import type { IssueId } from "./screen";

export type Level = "high" | "low";

export const LEVELS = [
  { label: "高い", value: "high" },
  { label: "低い", value: "low" },
] as const;

export interface Issue {
  id: IssueId;
  text: string;
  /** 作例の5人の記録 */
  record: string;
  /** 作例のチームが付けた影響と頻度 */
  team: { impact: Level; frequency: Level };
  why: string;
  fix: string;
}

export const ISSUES: readonly Issue[] = [
  {
    id: "format",
    text: "日付の書き方が分からず、「入力エラー」で止まる",
    record: "5人中5人が止まり、2人は予約をあきらめた",
    team: { impact: "high", frequency: "high" },
    why: "全員が通る所で止まり、予約まで着けない人が出ている",
    fix: "書き方の例を出し、「1/9」でも受け付ける",
  },
  {
    id: "silent",
    text: "送信しても画面が変わらず、もう一度押して二重に予約される",
    record: "5人中2人が、二重に予約した",
    team: { impact: "high", frequency: "low" },
    why: "起きる人は一部でも、取り消しの連絡が要る",
    fix: "送信中だと伝え、続けて押せないようにする",
  },
  {
    id: "reset",
    text: "「クリア」が「送信」と同じ見た目で隣にあり、入力が消える",
    record: "5人中1人が押したが、入れ直して先へ進んだ",
    team: { impact: "low", frequency: "low" },
    why: "入力が2つなので、入れ直しは短い時間で済んだ",
    fix: "「クリア」を離して、控えめな見た目にする",
  },
];

/** この画面では起きない、まぎらわしい選択肢 */
export const DECOYS = [
  "人数を選ぶ欄が見つからない",
  "予約したあと、予約の件数を確かめられない",
] as const;

/** 本文の「改善の優先度付け」の表と同じ組み合わせ */
export const PRIORITY: Record<Level, Record<Level, string>> = {
  high: { high: "最優先で修正", low: "次のイテレーションで対応" },
  low: { high: "バックログに追加", low: "余裕があれば対応" },
};
