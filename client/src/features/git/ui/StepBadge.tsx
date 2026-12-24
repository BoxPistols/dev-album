import { useLocation } from "wouter";
import { getManualPages, getPageByPath } from "@/lib/navigation";

/** 本文の先頭に出す、マニュアルの中の位置。番号と総数はnavigation.tsの並びから出す */
export default function StepBadge() {
  const [location] = useLocation();
  const page = getPageByPath(location);
  if (!page) return null;
  return (
    <p className="mb-4 inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
      STEP {page.step} / {getManualPages(page.manualId).length}
    </p>
  );
}
