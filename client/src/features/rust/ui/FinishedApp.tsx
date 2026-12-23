import { ExternalLink } from "lucide-react";
import LabFrame from "./LabFrame";

const APP = "/apps/meisai/index.html";

/** 読者が作って公開する画面の、完成形 */
export default function FinishedApp({
  title,
  hint,
}: {
  title: string;
  hint: string;
}) {
  return (
    <LabFrame title={title} hint={hint}>
      <iframe
        src={APP}
        title={title}
        loading="lazy"
        className="h-[36rem] w-full rounded-xl border border-border bg-background"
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
