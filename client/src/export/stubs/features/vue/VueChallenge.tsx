import type { ComponentProps } from "react";
import type Original from "@/features/vue/VueChallenge";
import InlineCode from "@/features/vue/ui/InlineCode";
import VueFiles from "../../../VueFiles";

// 書き出しでは動かないので、問題・確かめること・ヒント・解答例を文章とコードで残す
export default function VueChallenge({
  exercise,
}: ComponentProps<typeof Original>) {
  const answers = Object.entries(exercise.answer).map(([name, code]) => ({
    name,
    code,
  }));
  return (
    <section>
      <p>
        <strong>空欄を埋める問題: {exercise.title}</strong>
      </p>
      <p>
        <InlineCode text={exercise.description} />
      </p>
      <VueFiles files={exercise.files} />
      <p>確かめること:</p>
      <ul>
        {exercise.checks.map(({ name }) => (
          <li key={name}>
            <InlineCode text={name} />
          </li>
        ))}
      </ul>
      <p>ヒント:</p>
      <ul>
        {exercise.hints.map((hint) => (
          <li key={hint}>
            <InlineCode text={hint} />
          </li>
        ))}
      </ul>
      <p>解答例:</p>
      <VueFiles files={answers} />
      {exercise.note && (
        <p>
          <InlineCode text={exercise.note} />
        </p>
      )}
    </section>
  );
}
