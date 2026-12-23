import type { ReactNode } from "react";
import { ArrowDown, ArrowRight, CheckCircle2, Flag } from "lucide-react";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import { getPageByPath } from "@/lib/navigation";

interface Goal {
  /** このページを始める時点で、アプリができること */
  before: string;
  /** このページを終えると、できるようになること */
  after: string;
}

/** アプリが「いまできること」から「このページを終えるとできること」へ進む図 */
function GoalCard({ before, after }: Goal) {
  return (
    <div className="flex flex-col items-stretch gap-2 lg:flex-row lg:items-center">
      <div className="flex-1 rounded-xl border border-border bg-card p-4">
        <p className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
          <CheckCircle2 size={14} aria-hidden="true" />
          いまできること
        </p>
        <p className="text-sm leading-relaxed text-foreground">{before}</p>
      </div>
      <ArrowRight
        size={20}
        aria-hidden="true"
        className="hidden shrink-0 text-primary lg:block"
      />
      <ArrowDown
        size={20}
        aria-hidden="true"
        className="mx-auto shrink-0 text-primary lg:hidden"
      />
      <div className="flex-1 rounded-xl border border-primary bg-card p-4">
        <p className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Flag size={14} aria-hidden="true" className="text-primary" />
          このページを終えると
        </p>
        <p className="text-sm font-bold leading-relaxed text-foreground">
          {after}
        </p>
      </div>
    </div>
  );
}

/** アプリを作る講座のページの枠。STEP番号と出典は、pathから引く */
export default function CoursePage({
  path,
  title,
  lead,
  goal,
  startHere,
  children,
}: {
  /** navigation.tsのpath */
  path: string;
  title: string;
  lead: ReactNode;
  goal?: Goal;
  /** 途中のページから始める人に、先に要るものの場所を示す文 */
  startHere?: ReactNode;
  children: ReactNode;
}) {
  const step = getPageByPath(path)?.step;
  return (
    // scheme-darkで、選択肢の丸やつまみなど、ブラウザが描く部品の色もテーマに合わせる
    <div className="min-h-screen bg-background page-enter dark:scheme-dark">
      {/* 狭い幅では、左上の「サイドバーを開く」ボタンがSTEPの印に重ならないように、上を空ける */}
      <div className="max-w-4xl mx-auto px-4 md:px-8 pt-20 pb-12 md:py-12">
        <div className="mb-4">
          <span className="step-badge">STEP {step}</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold text-foreground mb-4">
          {title}
        </h1>
        <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
          {lead}
        </p>
        {goal && (
          <div className="mb-10 space-y-3">
            <GoalCard {...goal} />
            {startHere}
          </div>
        )}
        <div className="space-y-14">
          {children}
          <PageSources path={path} />
        </div>
        <PageNavigation />
      </div>
    </div>
  );
}
