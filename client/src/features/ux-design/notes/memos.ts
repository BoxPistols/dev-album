export type Kind = "fact" | "guess";

export const KIND_LABEL: Record<Kind, string> = {
  fact: "事実",
  guess: "解釈",
};

export interface Memo {
  id: string;
  text: string;
  kind: Kind;
  why: string;
}

/** 予約アプリの操作を見ながら書いたメモ。架空の作例 */
export const MEMOS: readonly Memo[] = [
  {
    id: "stop",
    text: "日付の欄で、27秒手が止まった",
    kind: "fact",
    why: "録画を見れば、誰でも同じ秒数を確かめられます。",
  },
  {
    id: "unused",
    text: "アプリの操作に慣れていない",
    kind: "guess",
    why: "見えたのは手の動きだけです。慣れているかは、聞かないと分かりません。",
  },
  {
    id: "said",
    text: "「これで取れたのかな」と言った",
    kind: "fact",
    why: "言葉をそのまま書いているので、録音で確かめられます。",
  },
  {
    id: "small",
    text: "ボタンが小さくて、押しにくそうだった",
    kind: "guess",
    why: "「押しにくそう」は、見た人の受け取り方です。2回押し直した、のように書くと事実になります。",
  },
  {
    id: "back",
    text: "予約のあと、一覧の画面を2回開いた",
    kind: "fact",
    why: "開いた画面と回数は、記録で確かめられます。",
  },
  {
    id: "hurry",
    text: "早く終わらせたかったようだ",
    kind: "guess",
    why: "「ようだ」は推測の印です。何を見てそう思ったかを、隣に書いておきます。",
  },
  {
    id: "press",
    text: "「予約する」を3回押した",
    kind: "fact",
    why: "押した回数は、数えられます。",
  },
  {
    id: "like",
    text: "このデザインが気に入っている",
    kind: "guess",
    why: "本人が言ったのでなければ、見た人の考えです。",
  },
];

export interface Claim {
  id: string;
  text: string;
  /** 支えになる事実 */
  basis: readonly string[];
  /** 同じ事実から立てられる、別の解釈 */
  other: string;
  /** どちらかを確かめる質問 */
  ask: string;
}

export const CLAIMS: readonly Claim[] = [
  {
    id: "unsure",
    text: "予約が終わったか、自信が持てなかった",
    basis: ["said", "back", "press"],
    other: "友達の分も取ろうとして、くり返していた",
    ask: "「一覧を開いたとき、何を見ようとしていましたか？」",
  },
  {
    id: "date",
    text: "日付の書き方が分からなかった",
    basis: ["stop"],
    other: "行ける日を、頭の中で考えていた",
    ask: "「日付の欄で、何を考えていましたか？」",
  },
];

/** 選んだ事実が、解釈の支えとして足りているか */
export function supports(claim: Claim, picked: ReadonlySet<string>) {
  return {
    missing: claim.basis.filter((id) => !picked.has(id)).length,
    unrelated: [...picked].filter((id) => !claim.basis.includes(id)).length,
  };
}
