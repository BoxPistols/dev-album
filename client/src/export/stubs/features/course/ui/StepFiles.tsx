import type { ComponentProps } from "react";
import type Original from "@/features/course/ui/StepFiles";
import { languageOf } from "@/features/course/ui/parts";
import CodeBlock from "../../../components/CodeBlock";

// 元の部品は選んだファイルだけを出すので、書き出しでは全部を並べる
export default function StepFiles({ files }: ComponentProps<typeof Original>) {
  return (
    <section>
      <h2>このページまでの全コード</h2>
      {files.map((file) => (
        <CodeBlock
          key={file.name}
          code={file.code}
          language={languageOf(file.name)}
          title={file.name}
        />
      ))}
    </section>
  );
}
