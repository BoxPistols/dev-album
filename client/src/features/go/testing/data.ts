import dateTest from "@tutorials/go/step-13-testing/date_test.go?raw";
import fetchTest from "@tutorials/go/step-13-testing/fetch_test.go?raw";
import historyTest from "@tutorials/go/step-13-testing/history_test.go?raw";
import { withOutputs } from "../core/records";
import { readOutcomes, testNames } from "./outcome";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";

export const RUNS = withOutputs(SPECS, recorded);

const NAMES = testNames(dateTest, fetchTest, historyTest);

/** 決まりを1つずつ壊したときの、変えたところ・テストの結果・アプリで起きること */
export const BOARDS = [
  {
    label: "変えない",
    run: RUNS.all,
    change: undefined,
    note: "決まりは、どれも守られています。",
  },
  {
    label: "日付を直す前に戻す",
    run: RUNS.failed,
    change: {
      file: "date.go",
      text: "layoutsの上の2行を、time.RFC1123Zとtime.RFC1123に戻す",
    },
    note: "日が1桁の記事が「日時不明」になり、いつの記事か分からなくなります。",
  },
  {
    label: "URLの始まりを確かめない",
    run: RUNS.noScheme,
    change: {
      file: "fetch.go",
      text: "fullURLから、httpとhttpsだけを通す条件を消す",
    },
    note: "javascript:で始まるURLがリンクになり、押すとコードが動いてしまいます。",
  },
  {
    label: "つながらない理由を包まない",
    run: RUNS.noWait,
    change: {
      file: "fetch.go",
      text: "getで、元のエラーを捨てて、errConnectだけを返す",
    },
    note: "時間切れでも「つながりませんでした」と出て、待っても返事が無いことが伝わりません。",
  },
  {
    label: "初めての記事も知らせる",
    run: RUNS.firstUnread,
    change: {
      file: "history.go",
      text: "updateから、初めて読めたとき（!h.Read）の処理を消す",
    },
    note: "サイトを足したときに、前からある記事が、全部未読で並びます。",
  },
].map(({ run, ...board }) => ({
  ...board,
  tests: readOutcomes(NAMES, run.output),
}));

/** テストの名前と、確かめていること */
export const TEST_ROWS = [
  ["TestParseDate", "フィードによって違う日時の書き方を、同じ時刻として読める"],
  ["TestAgo", "59秒は「たった今」、60秒は「1分前」になる"],
  ["TestFetchFeed", "記事のURLが、開ける形になる"],
  ["TestFetchFeedFailure", "404と時間切れを、見分けられる"],
  ["TestUpdate", "初めて読んだ記事は既読、増えた記事は未読になる"],
  ["TestUpdateFromEmpty", "記事が無かったサイトの、最初の1件も知らせる"],
] as const;
