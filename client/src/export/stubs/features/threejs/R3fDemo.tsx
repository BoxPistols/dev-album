import type { ComponentProps } from "react";
import type Original from "@/features/threejs/R3fDemo";
// 置き換えどうしは相対パスで読む。`@/components/CodeBlock`と書くと、置き換え側からは元の部品が読まれる
import CodeBlock from "../../components/CodeBlock";
import InteractiveNote from "../../../InteractiveNote";

export default function R3fDemo({ title, files = [] }: ComponentProps<typeof Original>) {
  return (
    <figure>
      <InteractiveNote kind="3Dのデモ" label={title} />
      {files.map((file) => <CodeBlock key={file.name} language="tsx" title={file.name} code={file.code} />)}
    </figure>
  );
}
