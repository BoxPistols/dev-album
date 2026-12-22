import { useId, useState } from "react";
import { CheckCircle2, ExternalLink, Play, XCircle } from "lucide-react";
import CodeBlock from "@/components/CodeBlock";
import type { Fix, FixChoice } from "./fixes";
import { RUSTC_VERSION, playgroundUrl, resultOf } from "./recorded";
import { SNIPPETS, type SnippetId } from "./snippets";

function Output({ id }: { id: SnippetId }) {
  const result = resultOf(id);
  const Icon = result.ok ? CheckCircle2 : XCircle;
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <p
        className={`flex items-center gap-1.5 text-sm font-bold ${result.ok ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"}`}
      >
        <Icon size={16} aria-hidden="true" />
        {result.ok ? "動いた" : `コンパイルエラー（${result.errorCode}）`}
      </p>
      <pre
        tabIndex={0}
        aria-label={result.ok ? "実行結果" : "コンパイラーのメッセージ"}
        className="mt-2 max-h-72 overflow-auto text-xs leading-relaxed text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <code>{result.output}</code>
      </pre>
    </div>
  );
}

/** エラーになるコードの直し方を選び、rustcの結果を見る */
export default function FixLab({ fix }: { fix: Fix }) {
  const name = useId();
  const [picked, setPicked] = useState<FixChoice | null>(null);
  const [compiled, setCompiled] = useState<FixChoice | null>(null);

  return (
    <section className="not-prose rounded-2xl border border-border bg-muted p-4 space-y-4">
      <div>
        <h3 className="text-base font-bold text-foreground">{fix.title}</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          直し方を選ぶと、rustc {RUSTC_VERSION}
          に通した結果が出ます。インストールは不要です
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="min-w-0 space-y-3">
          <CodeBlock
            code={SNIPPETS[compiled?.snippet ?? fix.broken]}
            language="rust"
            title={compiled ? "選んだ直し方" : "直す前"}
            showLineNumbers
          />
          <a
            href={playgroundUrl(compiled?.snippet ?? fix.broken)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-primary underline underline-offset-2"
          >
            <ExternalLink size={14} aria-hidden="true" />
            Rust Playgroundで自由に書き換える
          </a>
        </div>
        <div className="min-w-0 space-y-3" role="status">
          <Output id={compiled?.snippet ?? fix.broken} />
          {compiled && (
            <p className="text-sm leading-relaxed text-foreground">
              {compiled.why}
            </p>
          )}
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-bold text-foreground">
          {fix.question}
        </legend>
        {fix.choices.map((choice) => (
          <label
            key={choice.snippet}
            className="flex items-center gap-3 min-h-11 px-3 py-2 rounded-lg border border-border bg-card text-sm text-foreground cursor-pointer has-[:checked]:border-primary has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary"
          >
            <input
              type="radio"
              name={name}
              checked={picked === choice}
              onChange={() => setPicked(choice)}
              className="accent-primary"
            />
            <code className="min-w-0 break-words">{choice.label}</code>
          </label>
        ))}
      </fieldset>
      <button
        type="button"
        disabled={!picked}
        onClick={() => setCompiled(picked)}
        className="inline-flex items-center gap-2 min-h-11 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Play size={16} aria-hidden="true" />
        この直し方の結果を見る
      </button>
    </section>
  );
}
