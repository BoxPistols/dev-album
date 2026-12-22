import type { ComponentProps } from "react";
import type Original from "@/features/rust/FixLab";
import { resultOf } from "@/features/rust/recorded";
import { SNIPPETS } from "@/features/rust/snippets";

// 選ぶと答えが出る部品なので、書き出しでは問題と選択肢までを残す
export default function FixLab({ fix }: ComponentProps<typeof Original>) {
  return (
    <section>
      <p>
        <strong>{fix.title}</strong>
      </p>
      <pre data-lang="rust">{SNIPPETS[fix.broken]}</pre>
      <p>コンパイラーのメッセージ:</p>
      <pre data-lang="text">{resultOf(fix.broken).output}</pre>
      <p>{fix.question}</p>
      <ul>
        {fix.choices.map((choice) => (
          <li key={choice.snippet}>{choice.label}</li>
        ))}
      </ul>
    </section>
  );
}
