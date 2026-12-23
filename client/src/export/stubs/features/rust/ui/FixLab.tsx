import type { ComponentProps } from "react";
import type Original from "@/features/rust/ui/FixLab";
import { resultLabel } from "@/features/rust/ui/SnippetOutput";

// 選ぶと結果が出る部品なので、書き出しでは、直し方ごとの結果と理由を並べる
export default function FixLab({ fix }: ComponentProps<typeof Original>) {
  const { source, result } = fix.broken;
  return (
    <section>
      <p>
        <strong>{fix.title}</strong>
      </p>
      <pre data-lang="rust">{source}</pre>
      <p>{resultLabel(result)}:</p>
      <pre data-lang="text">{result.output}</pre>
      <p>{fix.question}</p>
      <ul>
        {fix.choices.map(({ label, why, snippet }) => (
          <li key={snippet.id}>
            <code>{label}</code>: {resultLabel(snippet.result)}。{why}
          </li>
        ))}
      </ul>
    </section>
  );
}
