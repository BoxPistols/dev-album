import { useLocation } from "wouter";
import { getManualPages, getPageByPath } from "@/lib/navigation";

/**
 * ページの見出しの上に出す「STEP 3 / 82」。番号の正本はlib/navigation.ts。
 * ページに番号を書くと、ページを足したときにずれるので、必ずこの部品を使う（step-numbers.test.tsが検査する）
 */
export default function StepBadge() {
  const [location] = useLocation();
  const page = getPageByPath(location);
  if (!page) return null;
  return (
    <span className="step-badge">
      STEP {page.step} / {getManualPages(page.manualId).length}
    </span>
  );
}
