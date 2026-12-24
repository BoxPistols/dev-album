import type { ReactNode } from "react";
import { Link } from "wouter";
import { ArrowRight, Keyboard } from "lucide-react";
import { modKey } from "@/lib/keyLabels";

/** 講座の1ページ目で共通に使う部品。中身の文章と、講座だけの節は各Home.tsxに置く */

export interface SectionCard {
  number: number;
  title: string;
  steps: string;
  description: string;
  href: string;
  icon: ReactNode;
}

function StartLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
    >
      {children}
      <ArrowRight size={20} />
    </Link>
  );
}

/** 冒頭。講座の名前と説明、最初のページへのリンク */
export function ManualHero({
  label,
  title,
  startHref,
  children,
}: {
  label: string;
  title: string;
  startHref: string;
  /** 説明文 */
  children: ReactNode;
}) {
  return (
    <section className="pt-20 pb-16 px-4 md:px-8">
      <div className="max-w-4xl mx-auto text-center">
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="inline-block px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
            <span className="text-primary font-medium text-sm">{label}</span>
          </div>
        </div>
        <h1 className="text-5xl md:text-6xl font-sans font-bold text-foreground mb-6 leading-tight">
          {title}
        </h1>
        <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
          {children}
        </p>
        <StartLink href={startHref}>学習を始める</StartLink>
      </div>
    </section>
  );
}

/** 章のカードの一覧 */
export function SectionCards({ cards }: { cards: readonly SectionCard[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {cards.map((card) => (
        <Link key={card.number} href={card.href} className="group block">
          <div className="bg-card border border-border rounded-xl p-6 hover:shadow-sm transition-shadow h-full">
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-sans font-bold text-sm">
                  {card.number}
                </span>
              </div>
              <div className="text-primary">{card.icon}</div>
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">
              {card.title}
            </h3>
            <p
              className="text-xs text-primary font-medium mb-2"
              style={{ fontSize: 13 }}
            >
              {card.steps}
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {card.description}
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}

/** カリキュラムの節 */
export function Curriculum({
  cards,
  children,
}: {
  cards: readonly SectionCard[];
  /** カードの下に足すもの */
  children?: ReactNode;
}) {
  return (
    <section className="py-16 px-4 md:px-8">
      <div className="max-w-5xl mx-auto">
        <h2 className="text-3xl font-sans font-bold text-center text-foreground mb-12">
          カリキュラム
        </h2>
        <SectionCards cards={cards} />
        {children}
      </div>
    </section>
  );
}

/** キーボードショートカットの案内 */
export function ShortcutGuide({
  heading: Heading = "h3",
}: {
  /** 前後の見出しに合わせる */
  heading?: "h2" | "h3";
}) {
  // KeyboardNav.tsxが受け付けるキーと同じ組み合わせを書く。修飾キーは閲覧中のOSの表記に合わせる
  const mod = modKey();
  const shortcuts = [
    { keys: [`${mod}+←`, `${mod}+→`], label: "前後のページに移動" },
    { keys: [`${mod}+K`], label: "ページ検索" },
    { keys: [`${mod}+Shift+D`], label: "テーマ切り替え" },
  ];
  return (
    <section className="py-12 px-4 md:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="bg-muted border border-border rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Keyboard size={18} className="text-muted-foreground" />
            <Heading className="text-sm font-bold text-foreground">
              キーボードショートカット
            </Heading>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {shortcuts.map((s) => (
              <div key={s.label} className="flex items-center gap-2">
                <div className="flex gap-1">
                  {s.keys.map((k) => (
                    <kbd
                      key={k}
                      className="inline-block px-2 py-0.5 rounded border border-border bg-card text-xs font-mono text-foreground"
                      style={{ fontSize: 13 }}
                    >
                      {k}
                    </kbd>
                  ))}
                </div>
                <span className="text-sm text-muted-foreground">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** ページの最後の、最初のページへの案内 */
export function StartCta({
  title,
  startHref,
  children,
}: {
  title: string;
  startHref: string;
  children: ReactNode;
}) {
  return (
    <section className="py-16 px-4 md:px-8">
      <div className="max-w-3xl mx-auto bg-primary/5 border border-primary/10 rounded-2xl p-8 md:p-12 text-center">
        <h2 className="text-3xl font-sans font-bold text-foreground mb-4">
          {title}
        </h2>
        <p className="text-muted-foreground mb-8">{children}</p>
        <StartLink href={startHref}>今すぐ始める</StartLink>
      </div>
    </section>
  );
}
