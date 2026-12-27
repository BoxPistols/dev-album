import type { ComponentProps } from "react";
import type Original from "@/features/threejs/CodeFold";
import CodeBlock from "../../components/CodeBlock";

// 元の部品は開くまで中身を作らないので、書き出しでは初めから全文を出す
export default function CodeFold({ title, code, language = "js" }: ComponentProps<typeof Original>) {
  return <CodeBlock language={language} title={title} code={code} />;
}
