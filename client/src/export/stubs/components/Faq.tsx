import type { ComponentProps } from "react";
import type Original from "@/components/Faq";

// 元の部品は、開いた質問の答えしかDOMに出さない
export default function Faq({ items }: ComponentProps<typeof Original>) {
  return (
    <section>
      <p>
        <strong>よくある質問</strong>
      </p>
      {items.map((item, i) => (
        <div key={i}>
          <p>
            <strong>Q. {item.question}</strong>
          </p>
          <p>{item.answer}</p>
        </div>
      ))}
    </section>
  );
}
