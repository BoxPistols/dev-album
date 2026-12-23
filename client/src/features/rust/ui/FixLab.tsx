import { useId, useState } from "react";
import { Play } from "lucide-react";
import CodeBlock from "@/components/CodeBlock";
import { playgroundUrl, type Snippet } from "../core/records";
import { CHOICE_ROW, PRIMARY_BUTTON } from "./buttons";
import LabFrame from "./LabFrame";
import SnippetOutput from "./SnippetOutput";
import { NewTabLink } from "./parts";

export interface FixChoice {
  snippet: Snippet;
  label: string;
  /** 結果を見たあとに出す説明 */
  why: string;
}

export interface Fix {
  title: string;
  /** エラーになる元のコード */
  broken: Snippet;
  question: string;
  choices: FixChoice[];
}

/** エラーになるコードの直し方を選び、rustcの結果を見る */
export default function FixLab({ fix }: { fix: Fix }) {
  const name = useId();
  const [picked, setPicked] = useState<FixChoice | null>(null);
  const [compiled, setCompiled] = useState<FixChoice | null>(null);
  const shown = compiled?.snippet ?? fix.broken;

  return (
    <LabFrame
      title={fix.title}
      hint={`直し方を選ぶと、Rustのコンパイラー（rustc ${fix.broken.result.rustc}）に通した結果が出ます。`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="min-w-0 space-y-3">
          <CodeBlock
            code={shown.source}
            language="rust"
            title={compiled ? "選んだ直し方" : "直す前"}
          />
          <NewTabLink href={playgroundUrl(shown.source)}>
            Rust Playgroundで自由に書き換える
          </NewTabLink>
        </div>
        <div className="min-w-0 space-y-3 lg:pt-4" role="status">
          <SnippetOutput result={shown.result} />
          {compiled && (
            <p className="text-sm leading-relaxed text-foreground">
              {compiled.why}
            </p>
          )}
        </div>
      </div>

      <fieldset className="min-w-0 space-y-2">
        <legend className="mb-2 text-sm font-bold text-foreground">
          {fix.question}
        </legend>
        {fix.choices.map((choice) => (
          <label key={choice.snippet.id} className={CHOICE_ROW}>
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
        className={PRIMARY_BUTTON}
      >
        <Play size={16} aria-hidden="true" />
        この直し方の結果を見る
      </button>
    </LabFrame>
  );
}
