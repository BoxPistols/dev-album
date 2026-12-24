import type { ReactNode } from "react";
import LabFrame from "@/features/course/ui/LabFrame";
import Missions, { type Mission } from "./Missions";

export interface UxLabProps {
  title: string;
  /** 何をすると何が起きるか */
  hint: ReactNode;
  missions: readonly Mission[];
  /** 本物との違い、作例であること、目安の決め方 */
  note?: ReactNode;
  children: ReactNode;
}

/** 操作できる見本の枠。題・使い方・試すこと・見本・注記の順に並べる */
export default function UxLab({
  title,
  hint,
  missions,
  note,
  children,
}: UxLabProps) {
  return (
    <LabFrame title={title} hint={hint}>
      <Missions missions={missions} />
      <div className="@container space-y-4">{children}</div>
      {note && (
        <p className="text-xs leading-relaxed text-muted-foreground">{note}</p>
      )}
    </LabFrame>
  );
}
