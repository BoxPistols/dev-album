import { FileText, Globe, Hourglass, ListChecks, Scissors } from "lucide-react";
import CaseTable from "@/features/course/ui/CaseTable";

/** 取りに行ってから記事になるまでの、うまくいかないところ */
export default function FetchPath() {
  return (
    <CaseTable
      corner="起きること"
      columns={["どこで分かるか", "どうするか"]}
      cases={[
        {
          icon: Globe,
          label: "つながらない",
          cells: [
            { value: "Doのerr", text: "名前の間違い、サイトが閉じている" },
            { value: "errConnect", text: "理由を包んで返す" },
          ],
        },
        {
          icon: FileText,
          label: "ページが無い",
          cells: [
            {
              value: "StatusCode",
              text: "404でも、errはnil。番号を見て分かる",
            },
            { value: "statusError", text: "番号を持つエラーにして返す" },
          ],
        },
        {
          icon: Scissors,
          label: "大きすぎる",
          cells: [
            { value: "LimitReader", text: "5MBまで読んだところで切る" },
            { value: "SyntaxError", text: "途中で切れたXMLとして読む" },
          ],
        },
        {
          icon: ListChecks,
          label: "フィードではない",
          cells: [
            { value: "parseFeed", text: "前のページまでと同じ" },
            { value: "errNotFeed", text: "前のページまでと同じ" },
          ],
        },
        {
          icon: Hourglass,
          label: "返事が無い",
          cells: [
            { value: "分からない", text: "いまは、ずっと待ち続ける" },
            { value: "STEP 11", text: "待つ時間を決める" },
          ],
        },
      ]}
    />
  );
}
