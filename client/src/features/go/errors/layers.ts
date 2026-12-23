/** 失敗ごとの、包みの中身と、reasonが見分ける順番。中身は、Goでerrors.Unwrapをくり返して確かめた */
export interface Failure {
  label: string;
  /** 外側から順に、エラーの型と文 */
  layers: readonly { type: string; text: string }[];
  /** CHECKSのうち、当てはまるもの。どれでもなければ最後の1つ */
  hit: number;
  /** 画面に出る文 */
  shown: string;
}

/** reasonが上から順に調べること */
export const CHECKS = [
  {
    code: "errors.Is(err, fs.ErrNotExist)",
    text: "ファイルが無い印が入っているか",
  },
  {
    code: "errors.AsType[charsetError](err)",
    text: "文字コードのエラーが入っているか",
  },
  {
    code: "errors.AsType[*xml.SyntaxError](err)",
    text: "XMLの書き方のエラーが入っているか",
  },
  { code: "err.Error()", text: "どれでもなければ、エラーの文をそのまま使う" },
] as const;

export const FAILURES: readonly Failure[] = [
  {
    label: "ファイルが無い",
    layers: [
      {
        type: "*fs.PathError",
        text: "open samples/closed.xml: no such file or directory",
      },
      { type: "syscall.Errno", text: "no such file or directory" },
    ],
    hit: 0,
    shown: "ファイルがありません",
  },
  {
    label: "文字コードが違う",
    layers: [
      {
        type: "*fmt.wrapError",
        text: 'xml: opening charset "Shift_JIS": charset Shift_JIS',
      },
      { type: "charsetError", text: "charset Shift_JIS" },
    ],
    hit: 1,
    shown: "文字コードがShift_JISのフィードは読めません",
  },
  {
    label: "書きかけで切れている",
    layers: [
      {
        type: "*xml.SyntaxError",
        text: "XML syntax error on line 7: unexpected EOF",
      },
    ],
    hit: 2,
    shown: "7行目で、フィードの書き方が壊れています",
  },
  {
    label: "ふつうのページ",
    layers: [
      {
        type: "errNotFeed",
        text: "記事の一覧（フィード）ではありません",
      },
    ],
    hit: 3,
    shown: "記事の一覧（フィード）ではありません",
  },
];
