import type { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";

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

const FIVE_W_LABELS: { key: keyof FiveW1HRow; label: string; sub: string }[] = [
  { key: "who", label: "誰が", sub: "Who" },
  { key: "what", label: "何を", sub: "What" },
  { key: "when", label: "いつ", sub: "When" },
  { key: "where", label: "どこで", sub: "Where" },
  { key: "why", label: "なぜ成立するか", sub: "Why" },
  { key: "how", label: "どう防ぐか", sub: "How" },
];

/** 攻撃の5W1H。縦に6行で並べる */
export function FiveW1H({
  caption,
  row,
}: {
  caption: string;
  row: FiveW1HRow;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border border-border rounded-lg">
        <caption className="text-left text-sm text-muted-foreground mb-2">
          {caption}
        </caption>
        <tbody>
          {FIVE_W_LABELS.map(({ key, label, sub }) => (
            <tr key={key}>
              <th scope="row" className={`${TH_CLASS} w-36 whitespace-nowrap`}>
                {label}
                <span className="block text-xs font-normal text-muted-foreground">
                  {sub}
                </span>
              </th>
              <td className={TD_CLASS}>{row[key]}</td>
            </tr>
          ))}
        </tbody>
      </table>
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
          <span>{item}</span>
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
