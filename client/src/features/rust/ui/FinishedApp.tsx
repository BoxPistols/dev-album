import type { ComponentProps } from "react";
import AppFrame from "@/features/course/ui/AppFrame";

/** 読者が作って公開する画面の、完成形 */
export default function FinishedApp(
  props: Omit<ComponentProps<typeof AppFrame>, "src">,
) {
  return <AppFrame src="/apps/meisai/index.html" {...props} />;
}
