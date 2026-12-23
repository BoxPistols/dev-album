import type { ReactNode } from "react";
import {
  ArrowDown,
  Globe,
  Library,
  Minus,
  Plus,
  SquareTerminal,
  type LucideIcon,
} from "lucide-react";

const MARK = {
  add: { icon: Plus, label: "足す" },
  remove: { icon: Minus, label: "消す" },
} as const;

/** このページで変わる行。足すか消すかを、記号と文字で示す */
function Change({ kind, code }: { kind: keyof typeof MARK; code: string }) {
  const { icon: Icon, label } = MARK[kind];
  return (
    <li className="flex items-start gap-1 text-xs text-foreground">
      <Icon
        size={14}
        aria-hidden="true"
        className="mt-0.5 shrink-0 text-primary"
      />
      <span className="sr-only">{label}: </span>
      <code
        className={`min-w-0 break-words ${kind === "remove" ? "text-muted-foreground line-through" : "font-bold"}`}
      >
        {code}
      </code>
    </li>
  );
}

function Card({
  icon: Icon,
  title,
  text,
  main = false,
  children,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  main?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`min-w-0 rounded-xl border bg-card p-3 md:p-4 ${main ? "border-primary" : "border-border"}`}
    >
      <p className="flex items-center gap-1.5 text-sm font-bold text-foreground">
        <Icon size={16} aria-hidden="true" className="shrink-0 text-primary" />
        {title}
      </p>
      <p className="mb-3 mt-1 break-words text-xs text-muted-foreground">
        {text}
      </p>
      {children}
    </div>
  );
}

const Down = () => (
  <ArrowDown
    size={20}
    aria-hidden="true"
    className="mx-auto my-1 text-primary"
  />
);

/** 集計をライブラリに入れて、ターミナルとブラウザの2つから使う形 */
export default function Entrances() {
  return (
    <div className="not-prose">
      <div className="grid grid-cols-2 gap-x-3">
        <Card icon={SquareTerminal} title="ターミナル" text="src/main.rs">
          <ul className="space-y-1">
            <Change kind="remove" code="mod csv;" />
            <Change kind="remove" code="mod summary;" />
            <Change kind="add" code="use meisai::{csv, summary};" />
          </ul>
        </Card>
        <Card icon={Globe} title="ブラウザ" text="JavaScript（STEP 14で書く）">
          <ul className="space-y-1">
            <Change kind="add" code="new Meisai()" />
          </ul>
        </Card>
        <Down />
        <Down />
      </div>
      <Card
        icon={Library}
        title="ライブラリmeisai"
        text="src/lib.rs（新しいファイル）"
        main
      >
        <ul className="space-y-1">
          <Change kind="add" code="pub mod csv;" />
          <Change kind="add" code="pub mod summary;" />
          <Change kind="add" code="pub struct Meisai" />
        </ul>
        <ul className="mt-3 grid grid-cols-2 gap-3">
          <li className="min-w-0 break-words rounded-lg border border-border bg-muted p-3 text-xs text-muted-foreground">
            <code className="mb-1 block text-foreground">src/csv.rs</code>
            明細を読む。変えない
          </li>
          <li className="min-w-0 break-words rounded-lg border border-border bg-muted p-3 text-xs text-muted-foreground">
            <code className="mb-1 block text-foreground">
              src/
              <wbr />
              summary.rs
            </code>
            集計する。計算は変えない
          </li>
        </ul>
      </Card>
    </div>
  );
}
