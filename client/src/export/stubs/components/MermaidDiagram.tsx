import type { ComponentProps } from "react";
import type Original from "@/components/MermaidDiagram";

// 元の部品はブラウザでmermaidを動かしてSVGにする。書き出しでは図のソースをそのまま残す
export default function MermaidDiagram({ chart, title }: ComponentProps<typeof Original>) {
  return (
    <figure>
      {title && (
        <p>
          <strong>{title}</strong>
        </p>
      )}
      <pre data-lang="mermaid">{chart.trim()}</pre>
    </figure>
  );
}
