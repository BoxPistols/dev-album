import { Copy, Folder, Package, PencilLine } from "lucide-react";
import RowTable from "@/features/course/ui/RowTable";

const WRITE = { icon: PencilLine, label: "自分で書く" };

const FILES = [
  { name: "index.html", role: "画面", by: WRITE },
  { name: "style.css", role: "見た目", by: WRITE },
  { name: "main.js", role: "画面の動き", by: WRITE },
  {
    name: "sample.csv",
    role: "サンプルの明細",
    by: { icon: Copy, label: "写す" },
  },
  {
    name: "pkg/",
    role: "Rustで書いた集計",
    by: { icon: Package, label: "wasm-packが作る" },
  },
];

/** docsフォルダの中身と、それぞれをだれが作るか */
export default function DocsFiles() {
  return (
    <RowTable
      title={
        <>
          <Folder size={16} aria-hidden="true" className="text-primary" />
          <span>
            <code>docs</code>フォルダの中
          </span>
        </>
      }
      heads={["ファイル", "役割", "作り方"]}
      rows={FILES.map(({ name, role, by: { icon: Icon, label } }) => [
        <code className="text-xs">{name}</code>,
        role,
        <span className="flex items-start gap-1.5">
          <Icon
            size={16}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-primary"
          />
          {label}
        </span>,
      ])}
    />
  );
}
