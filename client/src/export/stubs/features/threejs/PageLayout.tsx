import type { ComponentProps } from "react";
import { useLocation } from "wouter";
import PageSourcesSection from "@/components/PageSourcesSection";
import type Original from "@/features/threejs/PageLayout";

// 元の部品は本文のまわりにステップ表示・ブックマーク・前後のページへのリンクを描く。本文と出典欄だけを残す
export default function PageLayout({ children }: ComponentProps<typeof Original>) {
  const [path] = useLocation();
  return (
    <div>
      {children}
      <PageSourcesSection path={path} />
    </div>
  );
}
