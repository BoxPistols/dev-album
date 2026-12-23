import storeSource from "@tutorials/go/step-04-functions/store.go?raw";
import { goItem } from "../core/go-source";

export const LIST_SOURCE = goItem(storeSource, "func listSites");

export interface DeferStep {
  /** いま動いている行（1始まり） */
  line: number;
  text: string;
  /** deferで予約した後始末 */
  reserved: boolean;
  /** ファイルが開いているか */
  open: boolean;
}

const at = (part: string) => {
  const line = LIST_SOURCE.split("\n").findIndex((l) => l.includes(part)) + 1;
  if (!line) throw new Error(`「${part}」の行が無い`);
  return line;
};
const last = LIST_SOURCE.split("\n").length;

/** listSitesが動く順番。ファイルがあるときと、無いとき */
export const DEFER_CASES: { label: string; steps: DeferStep[] }[] = [
  {
    label: "ファイルがある",
    steps: [
      {
        line: at("os.Open"),
        text: "ファイルを開く。errには、失敗が無い印のnilが入る",
        reserved: false,
        open: true,
      },
      {
        line: at("if err != nil"),
        text: "errがnilなので、中には入らない",
        reserved: false,
        open: true,
      },
      {
        line: at("defer"),
        text: "閉じる処理を予約する。まだ閉じない",
        reserved: true,
        open: true,
      },
      {
        line: at("scanner.Scan()"),
        text: "開いたまま、1行ずつ読む",
        reserved: true,
        open: true,
      },
      {
        line: at("return count"),
        text: "返す値が決まる",
        reserved: true,
        open: true,
      },
      {
        line: last,
        text: "関数を抜ける直前に、予約した処理が動く",
        reserved: false,
        open: false,
      },
    ],
  },
  {
    label: "ファイルが無い",
    steps: [
      {
        line: at("os.Open"),
        text: "開けない。errに、理由が入る",
        reserved: false,
        open: false,
      },
      {
        line: at("if err != nil"),
        text: "errがnilではないので、中に入る",
        reserved: false,
        open: false,
      },
      {
        line: at("return 0, err"),
        text: "理由を呼び出し元へ返す。予約の行まで進んでいないので、閉じる処理は動かない",
        reserved: false,
        open: false,
      },
    ],
  },
];
