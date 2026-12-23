import { ExternalLink } from "lucide-react";
import LabFrame from "../ui/LabFrame";

const URL = "/apps/meisai/index.html";

/** 読者が作る画面の完成形 */
export default function FinishedApp() {
  return (
    <LabFrame
      title="明細アプリの画面"
      hint="はじめは、架空の明細の結果が出ています。自分のCSVを選ぶと、結果が入れ替わります。「値上げ」の欄は、STEP 16で足します。"
    >
      <iframe
        src={URL}
        title="明細アプリの画面"
        loading="lazy"
        className="h-[36rem] w-full rounded-xl border border-border bg-background"
      />
      <a
        href={URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm text-primary underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <ExternalLink size={14} aria-hidden="true" />
        別のタブで開く
      </a>
    </LabFrame>
  );
}
