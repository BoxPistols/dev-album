import type { ComponentProps } from "react";
import type Original from "@/pages/threejs/dataviz/Demo";
// 置き換えどうしは相対パスで読む。`@/components/CodeBlock`と書くと、置き換え側からは元の部品が読まれる
import CodeBlock from "../../../components/CodeBlock";
import InteractiveNote from "../../../../InteractiveNote";

// 切り替えのボタンは操作のための部品で、読む内容を持たない
export function Toggle() {
  return null;
}

export default function Demo({ title, code }: ComponentProps<typeof Original>) {
  return (
    <figure>
      <InteractiveNote kind="3Dのデモ" label={title} />
      <CodeBlock language="js" title={title} code={code} />
    </figure>
  );
}
