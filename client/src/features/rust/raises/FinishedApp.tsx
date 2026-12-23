import { ExternalLink } from "lucide-react";
import LabFrame from "../ui/LabFrame";

const APP = "/apps/meisai/index.html";

/** 読者が公開するものと同じ、完成した画面 */
export default function FinishedApp() {
  return (
    <LabFrame
      title="完成した明細アプリ"
      hint="あなたのURLで開くものと同じ画面です。ここでも、自分の明細を選べます。明細は、このブラウザの外へ出ません。"
    >
      <iframe
        src={APP}
        title="完成した明細アプリ"
        loading="lazy"
        className="h-[34rem] w-full rounded-2xl border-4 border-border bg-background"
      />
      <a
        href={APP}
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
