import { ArrowRight, Compass, Dumbbell, Code2, type LucideIcon } from "lucide-react";
import { Link } from "wouter";
import { useLastPage } from "@/hooks/useLastPage";
import { useProgress } from "@/hooks/useProgress";
import { useSolvedChallenges } from "@/hooks/useSolvedChallenges";
import { useStreak } from "@/hooks/useStreak";
import { getManualById, getManualPages } from "@/lib/navigation";
import { findResumePage } from "@/lib/resume";

const FIRST_STEPS: { href: string; icon: LucideIcon; title: string; description: string }[] = [
  {
    href: "/react/react-basics/hello-react",
    icon: Code2,
    title: "1行書いて、画面を変える",
    description: "Reactの最初のページ。何もインストールせずに、ブラウザの中で書き換えて結果を見る。",
  },
  {
    href: "/training",
    icon: Dumbbell,
    title: "短い問題を解く",
    description: "UIトレーニング。中央寄せやカードの横並びなど、よくある画面を空欄を埋めて作る。",
  },
  {
    href: "/learning",
    icon: Compass,
    title: "学ぶ順番を決める",
    description: "学び方マニュアル。初めての分野で、何をどの順に調べて試すかを決める。",
  },
];

/** トップの入口。記録があれば「続きから」、無ければ最初の3つの行き先を出す。仕様はspecs/learning-records.md */
export default function StartOrResume() {
  const lastPath = useLastPage();
  const { completedPaths, getProgressStats } = useProgress();
  const { solved } = useSolvedChallenges();
  const { currentStreak } = useStreak();
  const page = findResumePage(lastPath, completedPaths);

  if (!page) {
    return (
      <section className="border-b border-border">
        <div className="max-w-5xl mx-auto px-6 py-12 md:py-16">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">はじめてならここから</h2>
          <ul className="grid gap-4 md:grid-cols-3">
            {FIRST_STEPS.map(({ href, icon: Icon, title, description }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="group flex h-full flex-col rounded border border-border bg-card p-5 hover:border-primary/50 transition-colors"
                >
                  <Icon size={20} className="text-primary" aria-hidden="true" />
                  <span className="mt-3 font-bold text-foreground group-hover:text-primary transition-colors">{title}</span>
                  <span className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  }

  const manualPages = getManualPages(page.manualId);
  const { count, total, percentage } = getProgressStats(manualPages.map((p) => p.path));
  const records = [
    { label: "連続して学習した日", value: currentStreak, unit: "日" },
    { label: "完了したステップ", value: completedPaths.length, unit: "件" },
    { label: "解いたコード問題", value: solved.length, unit: "問" },
  ];

  return (
    <section className="border-b border-border">
      <div className="max-w-5xl mx-auto px-6 py-12 md:py-16">
        <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">続きから</h2>
        <div className="rounded border border-border bg-card p-6">
          <p className="text-sm text-muted-foreground">
            {getManualById(page.manualId)?.shortTitle}・STEP {page.step} / {total}
          </p>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xl font-bold text-foreground">{page.title}</p>
            <Link
              href={page.path}
              className="inline-flex items-center gap-2 rounded bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
            >
              続きを開く
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="h-full rounded-full bg-primary" style={{ width: `${percentage}%` }} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            このマニュアルは、{total}ステップのうち{count}ステップを完了
          </p>
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-4">
          {records.map(({ label, value, unit }) => (
            <div key={label} className="flex flex-col-reverse rounded border border-border bg-card px-4 py-3">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-sm text-foreground">
                <span className="mr-0.5 text-2xl font-bold">{value}</span>
                {unit}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
