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

/** 結果を表す言葉。エラーの番号があれば付ける */
export const resultLabel = ({ kind, errorCode }: SnippetResult) =>
  `${KIND[kind].label}${errorCode ? `（${errorCode}）` : ""}`;

/** 動いたか、止まったか */
export function SnippetVerdict({ result }: { result: SnippetResult }) {
  return (
    <Verdict ok={result.kind === "ok"} icon={KIND[result.kind].icon}>
      {resultLabel(result)}
    </Verdict>
  );
}

/** rustcか、動かしたプログラムが出した文字。長い英語なので、role="status"の外に置く */
export function SnippetText({ result }: { result: SnippetResult }) {
  return (
    <pre
      tabIndex={0}
      role="group"
      aria-label={KIND[result.kind].output}
      className="max-h-72 overflow-auto rounded-lg border border-border bg-card p-3 text-xs leading-relaxed text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <code>{result.output}</code>
    </pre>
  );
}

/** rustcに通した結果 */
export default function SnippetOutput({ result }: { result: SnippetResult }) {
  return (
    <div className="space-y-2">
      <SnippetVerdict result={result} />
      <SnippetText result={result} />
    </div>
  );
}
