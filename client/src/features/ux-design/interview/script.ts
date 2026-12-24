export type Style = "yesno" | "if" | "usual" | "past";

export const STYLE_LABEL: Record<Style, string> = {
  yesno: "はい・いいえで答えられる",
  if: "仮定の話を聞く",
  usual: "ふだんの話を聞く",
  past: "実際にあった1回を聞く",
};

export interface Question {
  id: string;
  text: string;
  style: Style;
  reply: string;
  /** 返事から分かった、実際の出来事 */
  event: string | null;
}

/** 宅配アプリを使う、架空の参加者への質問 */
export const QUESTIONS: readonly Question[] = [
  {
    id: "easy",
    text: "このアプリは使いやすいですか？",
    style: "yesno",
    reply: "はい、使いやすいと思います。",
    event: null,
  },
  {
    id: "last",
    text: "最後に注文したときのことを、順番に教えてください。",
    style: "past",
    reply:
      "昨日の夜です。牛乳を入れて、次に前と同じパンを探したんですけど、見つからなくて。名前で検索して、やっと出てきました。",
    event: "前に買ったパンが、履歴から見つからず検索した",
  },
  {
    id: "want",
    text: "買い忘れを知らせる機能があったら、使いますか？",
    style: "if",
    reply: "あれば、使うと思います。",
    event: null,
  },
  {
    id: "forget",
    text: "先週、買い忘れに気づいたとき、どうしましたか？",
    style: "past",
    reply:
      "近所の店に走りました。そのあとは、冷蔵庫の中を写真に撮ってから注文しています。",
    event: "冷蔵庫の写真を、買い物メモの代わりにしている",
  },
  {
    id: "usual",
    text: "ふだんは、どうやって注文していますか？",
    style: "usual",
    reply: "だいたい、週末にまとめて頼んでいます。",
    event: null,
  },
  {
    id: "quit",
    text: "注文を途中でやめた、いちばん最近の1回を教えてください。",
    style: "past",
    reply:
      "火曜日です。全部入れたあとに配達の時間が出て、夜が埋まっていたのでやめました。",
    event: "配達の時間が最後に出て、注文をやめた",
  },
  {
    id: "which",
    text: "一覧と写真の並び、どちらが欲しいですか？",
    style: "if",
    reply: "うーん、写真の方がいいかもしれません。",
    event: null,
  },
  {
    id: "arrive",
    text: "前回、届いた箱を開けたときのことを教えてください。",
    style: "past",
    reply: "卵が2パック入っていました。家族も別のスマホで頼んでいたみたいで。",
    event: "家族と、同じ物を二重に頼んだ",
  },
];

/** 1回のインタビューで聞ける数 */
export const LIMIT = 4;

export const eventsOf = (asked: readonly Question[]) =>
  asked.flatMap(({ event }) => event ?? []);
