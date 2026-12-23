import { Eye, Pencil, type LucideIcon } from "lucide-react";
import type { Snippet } from "../core/records";
import Verdict from "@/features/course/ui/Verdict";
import { SNIPPETS } from "./data";

interface Kind {
  icon: LucideIcon;
  text: string;
}

const READ: Kind = { icon: Eye, text: "読む" };
const WRITE: Kind = { icon: Pencil, text: "書き換える" };

/** snippetは、その2つの借用を同時に使うコード */
const PAIRS: { kinds: [Kind, Kind]; snippet: Snippet }[] = [
  { kinds: [READ, READ], snippet: SNIPPETS.read },
  { kinds: [READ, WRITE], snippet: SNIPPETS.pushBetween },
  { kinds: [WRITE, WRITE], snippet: SNIPPETS.writeTwice },
];

function KindLabel({ icon: Icon, text }: Kind) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon size={16} aria-hidden="true" className="text-primary" />
      {text}
    </span>
  );
}

/** 2つの借用を同時に使えるかを、組み合わせごとに並べる */
export default function BorrowPairs() {
  return (
    <ul className="not-prose grid grid-cols-1 gap-2 lg:grid-cols-3">
      {PAIRS.map(({ kinds: [a, b], snippet: { id, result } }) => (
        <li
          key={id}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-border bg-card p-4 lg:flex-col lg:items-start"
        >
          <p className="flex flex-wrap items-center gap-2 text-sm text-foreground">
            <KindLabel {...a} />
            <span className="text-muted-foreground">と</span>
            <KindLabel {...b} />
          </p>
          <Verdict ok={result.kind === "ok"}>
            {result.kind === "ok"
              ? "同時に使える"
              : `コンパイルエラー（${result.errorCode}）`}
          </Verdict>
        </li>
      ))}
    </ul>
  );
}
