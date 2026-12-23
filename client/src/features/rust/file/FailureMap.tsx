import {
  ArrowDown,
  ArrowRight,
  Columns3,
  FileX,
  SquareTerminal,
  TextCursorInput,
  type LucideIcon,
} from "lucide-react";
import { RUNS } from "./data";

/** 最後の行に出る、失敗の理由 */
const reason = (output: string) => output.split("\n").at(-1)!;

const FAILURES: {
  icon: LucideIcon;
  title: string;
  type: string;
  reason: string;
}[] = [
  {
    icon: TextCursorInput,
    title: "ファイルの名前が無い",
    type: "文字列",
    reason: reason(RUNS.noArgs.output),
  },
  {
    icon: FileX,
    title: "ファイルを開けない",
    type: "io::Error",
    reason: reason(RUNS.noFile.output),
  },
  {
    icon: Columns3,
    title: "必要な列が無い",
    type: "ParseError",
    reason: reason(RUNS.noColumn.output),
  },
];

/** 型の違う失敗が、runから返り、mainの1か所に集まる */
export default function FailureMap() {
  return (
    <div className="not-prose grid gap-2 lg:grid-cols-[1fr_auto_15rem] lg:items-center">
      <ul aria-label="runが返す失敗" className="space-y-2">
        {FAILURES.map(({ icon: Icon, title, type, reason }) => (
          <li
            key={title}
            className="flex gap-3 rounded-xl border border-border bg-card p-4"
          >
            <Icon
              size={20}
              aria-hidden="true"
              className="shrink-0 text-primary"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground">
                {title}
                <span className="text-xs font-normal text-muted-foreground">
                  （型は{type}）
                </span>
              </p>
              <p className="mt-1 break-words text-xs text-muted-foreground">
                <code>{reason}</code>
              </p>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex justify-center text-primary">
        <ArrowRight size={18} aria-hidden="true" className="hidden lg:block" />
        <ArrowDown size={18} aria-hidden="true" className="lg:hidden" />
      </div>
      <div className="rounded-xl border border-primary bg-card p-4">
        <SquareTerminal size={20} aria-hidden="true" className="text-primary" />
        <p className="mt-2 text-sm font-bold text-foreground">
          <code>main</code>が受け取る
        </p>
        <p className="mt-1 break-words text-xs text-muted-foreground">
          <code>if let Err(error) = run()</code>
        </p>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          理由を表示し、失敗を表す番号1で終わる
        </p>
      </div>
    </div>
  );
}
