import type { ComponentProps } from "react";
import type Original from "@/features/course/ui/AppFrame";

// 書き出しでは画面を触れないので、画面へのリンクと説明を残す
export default function AppFrame({
  src,
  title,
  hint,
}: ComponentProps<typeof Original>) {
  return (
    <>
      <p>
        <a href={src}>{title}</a>
      </p>
      <p>{hint}</p>
    </>
  );
}
