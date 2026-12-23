import type { ComponentProps } from "react";
import AppFrame from "@/features/course/ui/AppFrame";

/** 更新チェッカーの完成形。通信のところだけを、練習用のサイトに替えてある */
export default function FinishedApp(
  props: Omit<ComponentProps<typeof AppFrame>, "src">,
) {
  return <AppFrame src="/apps/koshin/index.html" {...props} />;
}
