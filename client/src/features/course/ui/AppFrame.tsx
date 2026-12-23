import type { ReactNode } from "react";
import LabFrame from "./LabFrame";
import { NewTabLink } from "./parts";

/** 読者が作るアプリの、完成した画面を埋め込む枠 */
export default function AppFrame({
  src,
  title,
  hint,
}: {
  src: string;
  title: string;
  hint: ReactNode;
}) {
  return (
    <LabFrame title={title} hint={hint}>
      <iframe
        src={src}
        title={title}
        loading="lazy"
        className="h-[36rem] w-full rounded-xl border border-border bg-background"
      />
      <NewTabLink href={src}>別のタブで開く</NewTabLink>
    </LabFrame>
  );
}
