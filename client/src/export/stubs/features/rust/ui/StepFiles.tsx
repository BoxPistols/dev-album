import { filesOf } from "@/features/rust/core/step-files";
import { languageOf } from "@/features/rust/ui/parts";
import CodeBlock from "../../../components/CodeBlock";

// 元の部品は選んだファイルだけを出すので、書き出しでは全部を並べる
export default function StepFiles({ step }: { step: string }) {
  return (
    <section>
      <h2>このページまでの全コード</h2>
      {filesOf(step).map((file) => (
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
