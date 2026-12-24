/** 体験教室の予約が伸びない、という作例。人数も結果も架空 */
export type Problem = "photo" | "slots";

export const PROBLEMS: Record<Problem, string> = {
  photo: "教室の写真が少ない",
  slots: "空いている日が分からない",
};

/** 聞いた順の声。最初の2人は、たまたま同じことを言う */
export const VOICES: readonly { problem: Problem; text: string }[] = [
  { problem: "photo", text: "写真が1枚だけで、雰囲気が想像できなかった" },
  { problem: "photo", text: "作品の写真がもっと見たかった" },
  {
    problem: "slots",
    text: "行ける土曜に空きがあるか、電話するまで分からなかった",
  },
  { problem: "slots", text: "日付を1つずつ開くのが大変で、やめた" },
  { problem: "slots", text: "満席の日ばかり押してしまった" },
  { problem: "slots", text: "空いている日だけ、先に知りたかった" },
  { problem: "photo", text: "先生の写真があると安心する" },
  { problem: "slots", text: "予約の画面で、空きの見方が分からなかった" },
];

/** 課題ごとの案と、試作で予約まで着いた人数（10人中）。思いついた順 */
export const IDEAS: Record<
  Problem,
  readonly { text: string; reached: number }[]
> = {
  photo: [
    { text: "写真を3枚に増やす", reached: 3 },
    { text: "作品の一覧を作る", reached: 4 },
    { text: "動画を載せる", reached: 3 },
    { text: "先生の紹介を足す", reached: 4 },
    { text: "写真を大きくする", reached: 3 },
    { text: "参加した人の写真を載せる", reached: 4 },
  ],
  slots: [
    { text: "空きの電話番号を大きく出す", reached: 4 },
    { text: "満席の日に印を付ける", reached: 6 },
    { text: "月の一覧に、空きを出す", reached: 7 },
    { text: "空いている土日だけを並べる", reached: 9 },
    { text: "空きが出たら知らせる", reached: 5 },
    { text: "次に空いている日を1つ出す", reached: 8 },
  ],
};

export const MAX_VOICES = VOICES.length;
export const MAX_IDEAS = IDEAS.slots.length;

/** 聞いた声のうち、いちばん多い課題に絞る。同じ数なら、先に聞いた方 */
export function chooseProblem(voices: number): Problem {
  const heard = VOICES.slice(0, voices);
  const count = (problem: Problem) =>
    heard.filter((v) => v.problem === problem).length;
  return count("slots") > count("photo") ? "slots" : "photo";
}

/** 出した案のうち、いちばん結果の良い案に絞る */
export function run(voices: number, ideas: number) {
  const problem = chooseProblem(voices);
  const best = IDEAS[problem]
    .slice(0, ideas)
    .reduce((a, b) => (b.reached > a.reached ? b : a));
  return { problem, best };
}
