import { lazy, Suspense } from "react";

const PageSources = lazy(() => import("./PageSources"));

/** ページの下に置く出典欄。全ページ分の出典を持つデータが大きいので、本文を待たせずに後から読み込む */
export default function PageSourcesSection({ path }: { path: string }) {
  return (
    <Suspense fallback={null}>
      <PageSources path={path} />
    </Suspense>
  );
}
