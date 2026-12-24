export type FieldId = "kana" | "phone" | "postal" | "people";

export interface Field {
  id: FieldId;
  label: string;
  /** 受け付ける書き方 */
  accepts: RegExp;
  /** 直し方。画面Bだけが、欄の下に出す */
  help: string;
}

export const FIELDS: readonly Field[] = [
  {
    id: "kana",
    label: "ふりがな",
    accepts: /^[ぁ-んー\s]+$/,
    help: "ひらがなで書きます。例: やまだ はなこ",
  },
  {
    id: "phone",
    label: "電話番号",
    accepts: /^0\d{9,10}$/,
    help: "ハイフンを入れずに、半角の数字だけで書きます。例: 09000000000",
  },
  {
    id: "postal",
    label: "郵便番号",
    accepts: /^\d{3}-\d{4}$/,
    help: "3桁と4桁の間に、半角のハイフンを入れます。例: 123-4567",
  },
  {
    id: "people",
    label: "人数",
    accepts: /^[1-9]$/,
    help: "1〜9の、半角の数字だけで書きます。例: 2",
  },
];

export type Screen = "A" | "B";
export type Values = Record<FieldId, string>;

/**
 * 最初に入っている文字。どちらの画面も、直す所は2つ。
 * 同じ間違いにすると、2つ目は答えを知っているぶん速くなるので、場所を変える
 */
export const START: Record<Screen, Values> = {
  A: {
    kana: "ヤマダ ハナコ",
    phone: "090-0000-0000",
    postal: "123-4567",
    people: "2",
  },
  B: {
    kana: "やまだ はなこ",
    phone: "09000000000",
    postal: "1234567",
    people: "２名",
  },
};

export function invalidFields(values: Values): Field[] {
  return FIELDS.filter(({ id, accepts }) => !accepts.test(values[id].trim()));
}
