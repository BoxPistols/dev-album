import type { ComponentProps } from "react";
import type Original from "@/components/CodeBlock";

// 元の部品は行番号とトークンごとのspanを描くので、描画結果からはコードの原文を戻しにくい。
// 受け取ったcodeをそのままpreに入れ、言語はdata-langで変換側に渡す
export default function CodeBlock({ code, language = "tsx", title, badge }: ComponentProps<typeof Original>) {
  return (
    <figure>
      {title && (
        <p>
          <strong>{title}</strong>
          {badge ? `（${badge}）` : ""}
        </p>
      )}
      <pre data-lang={language}>{code.trim()}</pre>
    </figure>
  );
}
