import { Copy, Folder, Package, PencilLine } from "lucide-react";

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
    <div className="not-prose overflow-hidden rounded-xl border border-border bg-card">
      <p className="flex items-center gap-1.5 px-3 pt-3 text-sm font-bold text-foreground">
        <Folder size={16} aria-hidden="true" className="text-primary" />
        <span>
          <code>docs</code>フォルダの中
        </span>
      </p>
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-muted-foreground">
          <tr>
            {["ファイル", "役割", "作り方"].map((name) => (
              <th key={name} scope="col" className="px-3 pt-2 font-medium">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {FILES.map(({ name, role, by: { icon: Icon, label } }) => (
            <tr key={name} className="align-top">
              <td className="px-3 py-2 text-foreground">
                <code className="text-xs">{name}</code>
              </td>
              <td className="px-3 py-2">{role}</td>
              <td className="px-3 py-2">
                <span className="flex items-start gap-1.5">
                  <Icon
                    size={16}
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-primary"
                  />
                  {label}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
