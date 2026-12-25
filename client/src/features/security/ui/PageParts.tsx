import type { ComponentProps, ReactNode } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Crosshair,
  HelpCircle,
  Laptop,
  MapPin,
  ShieldCheck,
  User,
  type LucideIcon,
} from "lucide-react";
import CodeBlock from "@/components/CodeBlock";

/** 本文中のインラインコード */
export function Code({ children }: { children: ReactNode }) {
  return (
    <code className="bg-muted px-1 py-0.5 rounded text-xs">{children}</code>
  );
}

export const TH_CLASS =
  "text-left px-4 py-3 font-semibold text-foreground border-b border-border bg-muted";
export const TD_CLASS =
  "px-4 py-3 text-foreground border-b border-border align-top";

/** ページの見出しと導入。各ページの先頭に置く */
export function PageHeader({
  step,
  title,
  lead,
}: {
  step: number;
  title: string;
  lead: ReactNode;
}) {
  return (
    <>
      <div className="mb-4">
        <span className="step-badge">STEP {step}</span>
      </div>
      <h1 className="text-3xl md:text-4xl font-extrabold text-foreground mb-6">
        {title}
      </h1>
      <div className="text-lg text-muted-foreground mb-8 leading-relaxed space-y-3">
        {lead}
      </div>
    </>
  );
}

export interface FiveW1HRow {
  who: ReactNode;
  what: ReactNode;
  when: ReactNode;
  where: ReactNode;
  why: ReactNode;
  how: ReactNode;
}

const FIVE_W_LABELS: {
  key: keyof FiveW1HRow;
  label: string;
  sub: string;
  icon: LucideIcon;
}[] = [
  { key: "who", label: "誰が", sub: "Who", icon: User },
  { key: "what", label: "何を", sub: "What", icon: Crosshair },
  { key: "when", label: "いつ", sub: "When", icon: Clock },
  { key: "where", label: "どこで", sub: "Where", icon: MapPin },
  { key: "why", label: "なぜ成立するか", sub: "Why", icon: HelpCircle },
  { key: "how", label: "どう防ぐか", sub: "How", icon: ShieldCheck },
];

/** 攻撃の5W1H。アイコン付きのカードで並べ、広い画面では3列にする */
export function FiveW1H({
  caption,
  row,
}: {
  caption: string;
  row: FiveW1HRow;
}) {
  return (
    <figure className="space-y-2">
      <figcaption className="text-sm text-muted-foreground">
        {caption}
      </figcaption>
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {FIVE_W_LABELS.map(({ key, label, sub, icon: Icon }) => (
          <div
            key={key}
            className={`rounded-xl border bg-card p-4 ${key === "how" ? "border-primary" : "border-border"}`}
          >
            <dt className="flex items-center gap-2 mb-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon size={16} aria-hidden="true" />
              </span>
              <span className="text-sm font-bold text-foreground">{label}</span>
              <span className="text-xs text-muted-foreground">{sub}</span>
            </dt>
            <dd className="text-sm text-muted-foreground leading-relaxed">
              {row[key]}
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}

export interface FlowStep {
  icon: LucideIcon;
  /** 誰・何の段階か（攻撃者、サーバー、データベースなど） */
  actor: string;
  text: ReactNode;
  /** danger: ここで入力が命令・越境になる。safe: ここで止まる */
  mark?: "danger" | "safe";
}

const MARK = {
  danger: {
    icon: AlertTriangle,
    label: "ここで成立",
    className: "text-red-700 dark:text-red-300",
    border: "border-red-700 dark:border-red-300",
  },
  safe: {
    icon: ShieldCheck,
    label: "ここで止まる",
    className: "text-emerald-700 dark:text-emerald-300",
    border: "border-emerald-700 dark:border-emerald-300",
  },
} as const;

function FlowLane({
  title,
  icon: TitleIcon,
  steps,
}: {
  title: string;
  icon: LucideIcon;
  steps: FlowStep[];
}) {
  return (
    <div className="@container space-y-2">
      <p className="flex items-center gap-1.5 text-sm font-bold text-foreground">
        <TitleIcon size={16} aria-hidden="true" />
        {title}
      </p>
      <ol className="flex flex-col md:@min-[40rem]:flex-row md:@min-[40rem]:items-stretch gap-1">
        {steps.map((step, i) => {
          const mark = step.mark ? MARK[step.mark] : null;
          const Icon = step.icon;
          return (
            <li
              key={i}
              className="flex flex-col md:@min-[40rem]:flex-row items-center gap-1 md:@min-[40rem]:flex-1 md:@min-[40rem]:min-w-0"
            >
              <div
                className={`w-full h-full rounded-xl border bg-card p-3 ${mark ? `border-2 ${mark.border}` : "border-border"}`}
              >
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Icon size={14} aria-hidden="true" className="shrink-0" />
                  {step.actor}
                </p>
                <p className="mt-1 text-sm text-foreground leading-snug">
                  {step.text}
                </p>
                {mark && (
                  <p
                    className={`mt-1.5 inline-flex items-center gap-1 text-xs font-bold ${mark.className}`}
                  >
                    <mark.icon size={13} aria-hidden="true" />
                    {mark.label}
                  </p>
                )}
              </div>
              {i < steps.length - 1 && (
                <>
                  <ArrowRight
                    size={16}
                    aria-hidden="true"
                    className="hidden md:@min-[40rem]:block shrink-0 text-muted-foreground"
                  />
                  <ArrowDown
                    size={16}
                    aria-hidden="true"
                    className="md:@min-[40rem]:hidden shrink-0 text-muted-foreground"
                  />
                </>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * 攻撃の流れを図で示す。上に「攻撃が通るとき」、下に「直したあと」を並べ、
 * どの段階で成立し、どの段階で止まるかを印（アイコンと文字）で示す
 */
export function AttackFlow({
  caption,
  vulnerable,
  fixed,
}: {
  caption: string;
  vulnerable: FlowStep[];
  fixed: FlowStep[];
}) {
  return (
    <figure className="rounded-2xl border border-border bg-muted p-4 space-y-4">
      <figcaption className="text-sm font-bold text-foreground">
        {caption}
      </figcaption>
      <FlowLane
        title="攻撃が通るとき"
        icon={AlertTriangle}
        steps={vulnerable}
      />
      <FlowLane title="直したあと" icon={ShieldCheck} steps={fixed} />
    </figure>
  );
}

const CODE_KIND = {
  read: {
    icon: BookOpen,
    label: "読むためのコード例",
    note: "仕組みを説明するための抜粋です。ここで実行・入力はしません",
  },
  project: {
    icon: Laptop,
    label: "自分のプロジェクトで使う例",
    note: "演習には不要です。自分の開発環境に入れるときの書き方です",
  },
} as const;

/**
 * 本文中のコード。演習のエディタと見分けられるよう、何のためのコードかを上に示す
 */
export function ExampleCode({
  kind = "read",
  ...props
}: ComponentProps<typeof CodeBlock> & { kind?: keyof typeof CODE_KIND }) {
  const meta = CODE_KIND[kind];
  return (
    <div>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mb-1.5 text-xs">
        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 font-medium text-foreground">
          <meta.icon size={12} aria-hidden="true" />
          {meta.label}
        </span>
        <span className="text-muted-foreground">{meta.note}</span>
      </p>
      <CodeBlock {...props} />
    </div>
  );
}

/** 防御の要点。チェックのアイコンと文で並べる */
export function DefenseList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li
          key={i}
          className="flex items-start gap-2 text-muted-foreground leading-relaxed"
        >
          <CheckCircle2
            size={18}
            className="mt-1 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span className="min-w-0 [overflow-wrap:anywhere]">{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">
        {title}
      </h2>
      <div className="space-y-4 text-muted-foreground leading-relaxed">
        {children}
      </div>
    </section>
  );
}
