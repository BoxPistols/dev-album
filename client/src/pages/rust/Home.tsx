import { Link } from "wouter";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Laptop,
  MousePointerClick,
} from "lucide-react";
import PageNavigation from "@/components/PageNavigation";
import MeisaiApp from "@/features/rust/MeisaiApp";

interface Chapter {
  title: string;
  /** この章を終えたときに、アプリのどこができているか */
  builds: string;
  topics: string;
  href?: string;
}

const chapters: Chapter[] = [
  {
    title: "所有権",
    builds: "同じ明細を、月ごと・店ごとの集計で使い回せる",
    topics: "移動 / コピー / 借用",
    href: "/rust/ownership/move",
  },
  {
    title: "明細を表す",
    builds: "CSVの1行を、日付・店名・金額を持つ型にする",
    topics: "struct / enum / match",
  },
  {
    title: "読めない行に備える",
    builds: "崩れた行があっても止まらず、何行目かを伝える",
    topics: "Option / Result / エラー",
  },
  {
    title: "集計する",
    builds: "月ごとの合計と、毎月続いている支払いを出す",
    topics: "イテレーター / クロージャー / テスト",
  },
  {
    title: "画面につなぐ",
    builds: "ブラウザで動くアプリにして、公開する",
    topics: "WebAssembly / デプロイ",
  },
];

const ways = [
  {
    icon: MousePointerClick,
    title: "このページの中で試す",
    text: "図と演習はブラウザだけで動く。インストールは不要",
  },
  {
    icon: BookOpen,
    title: "Rust Playgroundで書き換える",
    text: "演習のリンクから、公式の実行環境をコード入りで開ける",
  },
  {
    icon: Laptop,
    title: "自分のPCで作る",
    text: "アプリを組み立てる章から使う。入れ方はその章で説明する",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-12 space-y-16">
        <section>
          <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-4">
            Rust入門
          </h1>
          <p className="max-w-3xl text-base md:text-lg text-muted-foreground leading-relaxed mb-8">
            カードの明細から、毎月続いている支払いを見つけるアプリを作りながら、Rustを学びます。
            下が完成形です。集計はRustで書いてあり、このページの中で動いています。
          </p>
          <MeisaiApp />
          <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
            1行目に「日付（利用日）」「店名（利用先・摘要）」「金額」の列があるCSVを読めます。サンプルは架空の明細です。
          </p>
        </section>

        <section>
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">
            アプリができるまで
          </h2>
          <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {chapters.map((chapter, i) => {
              const body = (
                <>
                  <p className="flex items-center justify-between gap-2 mb-2 text-xs text-muted-foreground">
                    <span>{i + 1}章</span>
                    <span className="inline-flex items-center gap-1">
                      {chapter.href ? (
                        <CheckCircle2 size={13} aria-hidden="true" />
                      ) : (
                        <Clock size={13} aria-hidden="true" />
                      )}
                      {chapter.href ? "公開中" : "準備中"}
                    </span>
                  </p>
                  <h3 className="mb-1 text-lg font-bold text-foreground">
                    {chapter.title}
                  </h3>
                  <p className="mb-3 text-sm text-foreground leading-relaxed">
                    {chapter.builds}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {chapter.topics}
                  </p>
                </>
              );
              return (
                <li key={chapter.title}>
                  {chapter.href ? (
                    <Link
                      href={chapter.href}
                      className="block h-full rounded-xl border border-primary bg-card p-5 hover:shadow-sm transition-shadow duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      {body}
                      <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
                        この章を始める
                        <ArrowRight size={16} aria-hidden="true" />
                      </span>
                    </Link>
                  ) : (
                    <div className="h-full rounded-xl border border-dashed border-border p-5">
                      {body}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        <section>
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">
            コードを動かす場所
          </h2>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {ways.map(({ icon: Icon, title, text }) => (
              <li
                key={title}
                className="rounded-xl border border-border bg-card p-5"
              >
                <Icon
                  size={20}
                  aria-hidden="true"
                  className="mb-3 text-primary"
                />
                <h3 className="mb-1 text-sm font-bold text-foreground">
                  {title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {text}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <PageNavigation />
      </div>
    </div>
  );
}
