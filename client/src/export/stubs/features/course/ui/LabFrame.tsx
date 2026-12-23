import type { ComponentProps } from "react";
import type Original from "@/features/course/ui/LabFrame";
import InteractiveNote from "../../../../InteractiveNote";

// 図は操作して見るものなので、書き出しでは題だけを残す。
// 文章として残すものがある図は、その部品ごとに置き換えを作る
export default function LabFrame({ title }: ComponentProps<typeof Original>) {
  return <InteractiveNote kind="操作できる図" label={title} />;
}
