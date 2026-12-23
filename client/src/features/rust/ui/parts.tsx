import type { ReactNode } from "react";
import CodeBlock from "@/components/CodeBlock";
import type { Snippet } from "../core/records";
import { PLACES } from "./places";
import SnippetOutput from "./SnippetOutput";

/** 本文中のインラインコード */
export function Code({ children }: { children: ReactNode }) {
  return (
    <code className="bg-muted px-1 py-0.5 rounded text-xs">{children}</code>
  );
}

export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
        {title}
      </h2>
      <div className="space-y-4 text-muted-foreground leading-relaxed">
        {children}
      </div>
    </section>
  );
}

const LANGUAGE: Record<string, string> = {
  rs: "rust",
  toml: "toml",
  js: "js",
  html: "html",
  css: "css",
  csv: "text",
};

export const languageOf = (file: string) =>
  LANGUAGE[file.split(".").pop() ?? ""] ?? "text";

/** 読者が自分のプロジェクトに書くコード */
export function WriteCode({
  file,
  action,
  code,
  scroll = false,
}: {
  file: string;
  /** ファイルのどこをどうするか（例: 新しいファイル / 全体を書き換える / mainを置き換える / 末尾に足す） */
  action: string;
  code: string;
  /** 長いファイルを、決まった高さの枠に収める。コピーのボタンは全体を写す */
  scroll?: boolean;
}) {
  const block = (
    <CodeBlock
      code={code}
      language={languageOf(file)}
      title={`${file}（${action}）`}
      badge={PLACES.write.label}
      showLineNumbers={false}
    />
  );
  if (!scroll) return block;
  return (
    <div className="[&_[role=region]]:max-h-96 [&_[role=region]]:overflow-y-auto">
      {block}
    </div>
  );
}

/** 説明のための抜粋。読者は書かなくてよい */
export function ReadCode({
  title,
  code,
  language = "rust",
}: {
  title: string;
  code: string;
  language?: string;
}) {
  return (
    <CodeBlock
      code={code}
      language={language}
      title={title}
      badge={PLACES.read.label}
      showLineNumbers={false}
    />
  );
}

/** 説明のための短いコードと、rustcに通した結果 */
export function RanCode({
  title,
  snippet,
}: {
  title: string;
  snippet: Snippet;
}) {
  return (
    <div>
      <ReadCode title={title} code={snippet.source} />
      <SnippetOutput result={snippet.result} />
    </div>
  );
}
