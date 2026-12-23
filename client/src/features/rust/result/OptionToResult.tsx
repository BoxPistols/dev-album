import { CircleCheck, SearchX } from "lucide-react";
import CaseTable from "@/features/course/ui/CaseTable";

const code = (text: string) => <code>{text}</code>;

/** NoneがErr(理由)に変わり、呼び出し元へ返るまで */
export default function OptionToResult() {
  return (
    <CaseTable
      corner="金額の列"
      columns={["position(…)", ".ok_or(理由)", "?"].map(code)}
      cases={[
        {
          icon: CircleCheck,
          label: "ある",
          cells: [
            { value: code("Some(3)"), text: "番号3の列" },
            { value: code("Ok(3)"), text: "中身は同じ" },
            { value: code("3"), text: "取り出して、先へ進む" },
          ],
        },
        {
          icon: SearchX,
          label: "無い",
          cells: [
            { value: code("None"), text: "無いことだけが分かる" },
            { value: code("Err(理由)"), text: "理由が付く" },
            {
              value: code("return Err(理由)"),
              text: "関数を終えて、理由を返す",
            },
          ],
        },
      ]}
    />
  );
}
