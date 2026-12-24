/** 図書館の予約アプリの作例。声も、試作の結果も架空 */
export type OptionId = "notice" | "longer" | "station" | "point";

export interface Option {
  id: OptionId;
  label: string;
  /** 試作で、本を受け取れた人数（10人中） */
  received: number;
  /** 声から見たときの、結果の理由 */
  reason: string;
}

export const OPTIONS: readonly Option[] = [
  {
    id: "notice",
    label: "お知らせを毎日送る",
    received: 3,
    reason: "お知らせは、もう届いていた。行ける時間は変わらない",
  },
  {
    id: "longer",
    label: "取り置きを1週間のばす",
    received: 5,
    reason: "休みの日に行ける人には届いた。土日も仕事の人には届かない",
  },
  {
    id: "station",
    label: "駅の棚でも受け取れるようにする",
    received: 9,
    reason: "毎日通る場所なので、開館時間に間に合わなくても受け取れた",
  },
  {
    id: "point",
    label: "受け取るとポイントが付く",
    received: 3,
    reason: "受け取りたい気持ちは、はじめからあった",
  },
];

export const VOICES = [
  { who: "会社員", text: "仕事が終わる頃には、もう閉まっています。" },
  { who: "看護師", text: "お知らせは見ています。行ける日が無いだけです。" },
  { who: "大学生", text: "駅は毎日通りますが、図書館は反対の方向です。" },
  { who: "店員", text: "期限は知っています。土日も仕事なので。" },
  { who: "保護者", text: "借りたい本はあるんです。5分だけ寄れたらいいのに。" },
] as const;

export function optionOf(id: OptionId): Option {
  const option = OPTIONS.find((o) => o.id === id);
  if (!option) throw new Error(`案が無い: ${id}`);
  return option;
}

/** 声を読む前と後で選んだ案の、結果の差を1文にする */
export function compare(before: OptionId, after: OptionId): string {
  const difference = optionOf(after).received - optionOf(before).received;
  if (before === after)
    return "前と同じ案です。声を読んだので、選んだ理由を説明できます。";
  if (difference > 0)
    return `声を読んだあとの案の方が、${difference}人多く受け取れました。`;
  if (difference < 0)
    return `前の案の方が、${-difference}人多く受け取れました。もう一度、声と見比べてみます。`;
  return "人数は同じでした。もう一度、声と見比べてみます。";
}
