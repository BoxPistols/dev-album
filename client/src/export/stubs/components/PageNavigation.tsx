import { useLocation } from "wouter";
import PageSourcesSection from "@/components/PageSourcesSection";

// 元の部品は、出典欄・完了のボタン・メモ・前後のページへのリンクを描く。本文にあたる出典欄だけを残す
export default function PageNavigation() {
  const [path] = useLocation();
  return <PageSourcesSection path={path} />;
}
