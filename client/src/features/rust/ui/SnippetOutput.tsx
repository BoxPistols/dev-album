import { OctagonAlert } from "lucide-react";
import type { SnippetResult } from "../core/records";
import Verdict from "./Verdict";

const KIND = {
  ok: { label: "動いた", output: "実行結果", icon: undefined },
  compile: {
    label: "コンパイルエラー",
    output: "コンパイラーのメッセージ",
    icon: undefined,
  },
  panic: {
    label: "動かしている途中で止まった",
    output: "実行結果",
    icon: OctagonAlert,
  },
} as const;

/** rustcに通した結果 */
export default function SnippetOutput({ result }: { result: SnippetResult }) {
  const { label, output, icon } = KIND[result.kind];
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <Verdict ok={result.kind === "ok"} icon={icon}>
        {label}
        {result.errorCode && `（${result.errorCode}）`}
      </Verdict>
      <pre
        tabIndex={0}
        aria-label={output}
        className="mt-2 max-h-72 overflow-auto text-xs leading-relaxed text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <code>{result.output}</code>
      </pre>
    </div>
  );
}
