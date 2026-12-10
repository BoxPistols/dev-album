import type { ComponentProps } from "react";
import type Original from "@/features/threejs/PageLayout";

// 元の部品は本文のまわりにステップ表示・ブックマーク・前後のページへのリンクを描く。本文だけを残す
export default function PageLayout({ children }: ComponentProps<typeof Original>) {
  return <div>{children}</div>;
}
