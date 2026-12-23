import { FolderOpen, Package } from "lucide-react";
import CaseTable from "@/features/course/ui/CaseTable";

/** 明細を、コンパイルするときに埋め込むか、動かすときに読むか */
export default function EmbedOrRead() {
  return (
    <CaseTable
      corner="書き方"
      columns={["コンパイルするとき", "動かすとき"]}
      cases={[
        {
          icon: Package,
          label: <code>include_str!</code>,
          cells: [
            {
              value: "sample.csvを読む",
              text: "中身を、プログラムに入れる",
            },
            { value: "読まない", text: "入れてある中身を使う" },
          ],
        },
        {
          icon: FolderOpen,
          label: <code>fs::read</code>,
          cells: [
            { value: "読まない", text: "どの明細を読むかも決めない" },
            { value: "渡したファイルを読む", text: "名前は、動かすときに渡す" },
          ],
        },
      ]}
    />
  );
}
