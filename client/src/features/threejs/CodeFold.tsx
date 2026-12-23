import { useState } from "react";
import CodeBlock from "@/components/CodeBlock";

interface CodeFoldProps {
  summary: string;
  title: string;
  code: string;
  language?: string;
}

/** 折りたたんだコード。閉じている間は中身を作らず、数百行に色を付ける処理を、開いたときまで待つ */
export default function CodeFold({ summary, title, code, language = "js" }: CodeFoldProps) {
  const [opened, setOpened] = useState(false);
  return (
    <details className="mt-2 group" onToggle={(event) => { if (event.currentTarget.open) setOpened(true); }}>
      <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground py-1">{summary}</summary>
      {opened && <CodeBlock language={language} title={title} code={code} />}
    </details>
  );
}
