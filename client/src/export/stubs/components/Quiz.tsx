import type { ComponentProps } from "react";
import type Original from "@/components/Quiz";
import { orderQuizOptions } from "@/lib/quiz-order";

// 元の部品は、回答するまで正解と解説をDOMに出さない。
// 書き出しでは問い・選択肢・正解・解説を最初から並べる
export default function Quiz({ question, options: written, explanation }: ComponentProps<typeof Original>) {
  // 記号が画面と食い違わないよう、同じ並べ替えを通す
  const options = orderQuizOptions(question, written);
  const letter = (i: number) => String.fromCharCode(65 + i);
  const correct = options.flatMap((option, i) => (option.correct ? [letter(i)] : []));
  return (
    <section>
      <p>
        <strong>問い: {question}</strong>
      </p>
      <ul>
        {options.map((option, i) => (
          <li key={i}>
            {letter(i)}. {option.label}
          </li>
        ))}
      </ul>
      <p>正解: {correct.join("、")}</p>
      <p>解説: {explanation}</p>
    </section>
  );
}
