import type { ReactNode } from "react";
import Verdict from "@/features/course/ui/Verdict";
import { Code } from "@/features/course/ui/parts";

const SHOP = "<b>半額</b>セール";

function Shown({
  code,
  ok,
  verdict,
  children,
}: {
  code: string;
  ok: boolean;
  verdict: string;
  /** 画面での見え方 */
  children: ReactNode;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4">
      <p className="text-xs text-foreground">
        <code>{code}</code>
      </p>
      <p className="rounded-lg border border-border bg-background p-3 text-base text-foreground">
        {children}
      </p>
      <Verdict ok={ok}>{verdict}</Verdict>
    </div>
  );
}

/** 同じ店名を、innerHTMLとtextContentで入れたときの見え方 */
export default function ShopText() {
  return (
    <div className="not-prose space-y-3">
      <p className="text-sm text-foreground">
        明細の店名が<Code>{SHOP}</Code>だったとき
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Shown
          code="span.innerHTML = text"
          ok={false}
          verdict="タグがHTMLとして働く"
        >
          <b>半額</b>セール
        </Shown>
        <Shown
          code="span.textContent = text"
          ok
          verdict="明細に書いてあるとおりに出る"
        >
          <span>{SHOP}</span>
        </Shown>
      </div>
    </div>
  );
}
