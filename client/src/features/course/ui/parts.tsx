import type { ReactNode } from "react";
import { ExternalLink, type LucideIcon } from "lucide-react";
import { Link } from "wouter";
import CodeBlock from "@/components/CodeBlock";
import type { Snippet } from "../core/records";
import { PLACES } from "./places";
import SnippetOutput from "./SnippetOutput";
import { useArrival } from "./useArrival";

/** 本文中のインラインコード */
export function Code({ children }: { children: ReactNode }) {
  return (
    <code className="bg-muted px-1 py-0.5 rounded text-xs">{children}</code>
  );
}

/** 本文中の、サイトの別のページへのリンク */
export function PageLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="rounded-sm text-primary underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {children}
    </Link>
  );
}

/** 別のタブで開くリンク */
export function NewTabLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm text-primary underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <ExternalLink size={14} aria-hidden="true" className="shrink-0" />
      {children}
    </a>
  );
}

/** 本文の箇条書き。中身はli */
export function Bullets({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-1 pl-5 text-sm">{children}</ul>;
}

/** アイコン・題・説明を1組にした、一覧の1項目 */
export function IconItem({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-3 rounded-xl border border-border bg-card p-4">
      <Icon size={20} aria-hidden="true" className="shrink-0 text-primary" />
      <div className="min-w-0 space-y-1 break-words text-sm leading-relaxed text-muted-foreground">
        <p className="font-bold text-foreground">{title}</p>
        {children}
      </div>
    </li>
  );
}

/** 順番のある手順を、番号の付いたカードで並べる */
export function StepCards({
  steps,
}: {
  steps: { icon: LucideIcon; title: string; text: ReactNode }[];
}) {
  return (
    <ol className="not-prose grid gap-2 lg:grid-cols-2">
      {steps.map(({ icon, title, text }, i) => (
        <IconItem
          key={title}
          icon={icon}
          title={
            <>
              <span aria-hidden="true">{i + 1}. </span>
              {title}
            </>
          }
        >
          <p>{text}</p>
        </IconItem>
      ))}
    </ol>
  );
}

export function Section({
  id,
  title,
  children,
}: {
  /** ほかのページからリンクする節に付ける */
  id?: string;
  title: string;
  children: ReactNode;
}) {
  const section = useArrival<HTMLElement>(id);
  return (
    <section ref={section} id={id} className="scroll-mt-24">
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
  go: "go",
  mod: "go",
  toml: "toml",
  js: "js",
  html: "html",
  css: "css",
  xml: "markup",
  csv: "text",
};

/** 「このページまでの全コード」の場所。別のページからのリンクに使う */
export const ALL_CODE_ID = "all-code";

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
      {/* 高さを切るのは見た目だけ。読み上げと書き出しには、はじめから全体が出る */}
      <p aria-hidden="true" className="mt-1.5 text-xs text-muted-foreground">
        続きは、枠の中をスクロールすると出ます。コピーのボタンを押すと、全体が写ります。
      </p>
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

/** 説明のための短いコードと、動かした結果 */
export function RanCode({
  title,
  snippet,
}: {
  title: string;
  snippet: Snippet;
}) {
  return (
    <div>
      <ReadCode
        title={title}
        code={snippet.source}
        language={snippet.tool.language}
      />
      <SnippetOutput result={snippet.result} />
    </div>
  );
}
