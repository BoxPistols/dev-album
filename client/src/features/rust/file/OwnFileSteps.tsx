import type { ReactNode } from "react";
import {
  CornerDownLeft,
  Download,
  FolderX,
  MousePointerClick,
  type LucideIcon,
} from "lucide-react";

const STEPS: { icon: LucideIcon; title: string; text: ReactNode }[] = [
  {
    icon: Download,
    title: "明細を保存する",
    text: "カードの会員ページから、利用明細のCSVを保存します。",
  },
  {
    icon: FolderX,
    title: "プロジェクトの外に置く",
    text: "ダウンロードのフォルダに置いたままにします。プロジェクトのフォルダは、あとのページで公開するので、明細を入れません。",
  },
  {
    icon: MousePointerClick,
    title: "ファイルの場所を渡す",
    text: (
      <>
        <code>cargo run -- </code>
        と、最後の空白まで打ち、CSVをターミナルの画面へドラッグします。多くのターミナルでは、これでファイルの場所が入ります。月ごとに分かれた明細は、空白で区切って、いくつでも並べられます。
      </>
    ),
  },
  {
    icon: CornerDownLeft,
    title: "Enterを押す",
    text: "月・金額・店名が並べば、読めています。合計の行などは、読めずに飛ばした行として番号が出ます。",
  },
];

/** 自分の明細を、アプリに渡すまでの手順 */
export default function OwnFileSteps() {
  return (
    <ol className="not-prose grid gap-2 lg:grid-cols-2">
      {STEPS.map(({ icon: Icon, title, text }, i) => (
        <li
          key={title}
          className="flex gap-3 rounded-xl border border-border bg-card p-4"
        >
          <Icon
            size={20}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-primary"
          />
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground">
              <span aria-hidden="true">{i + 1}. </span>
              {title}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {text}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
