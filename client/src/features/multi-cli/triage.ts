/** 指摘を裁く演習。直す・直さない・人が決める、のどれかに分ける */
export type Call = "fix" | "drop" | "ask";

export const CALL_LABEL: Record<Call, string> = {
  fix: "直す",
  drop: "直さない",
  ask: "人が決める",
};

export interface Finding {
  who: string;
  place: string;
  claim: string;
  /** Claude Codeが確かめた結果 */
  checked: string;
  answer: Call;
  why: string;
}

export const FINDINGS: readonly Finding[] = [
  {
    who: "Codexとagy",
    place: "src/cart/total.ts:18",
    claim: "商品が0個のとき、平均の単価がNaNになる",
    checked: "空のカートを渡すテストを書くと、NaNが返って失敗した。",
    answer: "fix",
    why: "再現するテストがあります。2つが同じことを言ったからではなく、失敗を見たから直します。",
  },
  {
    who: "Codexとagy",
    place: "src/api/orders.ts:42",
    claim: "入力を確かめずにSQLへ渡している",
    checked:
      "1つ外側のルーターで、すべての入力をスキーマで検査していた。SQLにも値を分けて渡している。",
    answer: "drop",
    why: "2つとも差分だけを読み、外側の検査を見ていませんでした。同じ物を読むと、同じ見落としをすることがあります。",
  },
  {
    who: "agy",
    place: "src/lib/date.ts:7",
    claim: "月末の日付が1日ずれる",
    checked:
      "引用されたコードが、ファイルにも差分にも無かった。1月31日と2月28日で動かしても、ずれなかった。",
    answer: "drop",
    why: "根拠の行が実在せず、動かしても再現しません。閉じる理由を1行残しておくと、次の回で同じ指摘が来ても迷いません。",
  },
  {
    who: "Codex",
    place: "src/cart/coupon.ts:31",
    claim: "期限が切れたクーポンも、当日中は使える",
    checked:
      "動きは指摘のとおり。仕様書には、期限の当日の扱いが書かれていない。",
    answer: "ask",
    why: "動きは確かめられても、どちらが正しいかはコードから決まりません。人が決めて、仕様書に書きます。",
  },
  {
    who: "agy",
    place: "src/api/refund.ts:55",
    claim: "通信をやり直すと、返金が2回送られる",
    checked:
      "同じ依頼を2回送るテストで、返金の記録が2件できた。Codexは何も言っていない。",
    answer: "fix",
    why: "見つけたのが片方だけでも、再現したので直します。言った数は、直す理由にも直さない理由にもなりません。",
  },
];
