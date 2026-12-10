import type { ComponentProps } from "react";
import type Original from "@/components/CodePreview";
import InteractiveNote from "../../InteractiveNote";

export default function CodePreview({ code, language = "tsx", title, css, previewOnly }: ComponentProps<typeof Original>) {
  // previewOnlyのページはコードを読者に見せていないので、書き出しでも見せない
  if (previewOnly) return <InteractiveNote kind="動くデモ" label={title} />;
  return (
    <figure>
      {title && (
        <p>
          <strong>{title}</strong>
        </p>
      )}
      <pre data-lang={language}>{code.trim()}</pre>
      {css && <pre data-lang="css">{css.trim()}</pre>}
      <InteractiveNote kind="このコードの実行結果のプレビュー" />
    </figure>
  );
}
