import LabFrame from "@/features/course/ui/LabFrame";
import { NewTabLink } from "@/features/course/ui/parts";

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
      <NewTabLink href={APP}>別のタブで開く</NewTabLink>
    </LabFrame>
  );
}
