import { ArrowRight } from "lucide-react";
import { Link } from "wouter";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import StackGuide from "@/features/stack-guide/StackGuide";
import CourseMap, { getChapters } from "@/features/course/ui/CourseMap";
import { PRIMARY_BUTTON } from "@/features/course/ui/buttons";
import FinishedApp from "@/features/go/ui/FinishedApp";

export default function Home() {
  return (
    <div className="min-h-screen bg-background page-enter">
      {/* 狭い幅では、左上の「サイドバーを開く」ボタンが題名に触れないように、上を空ける */}
      <div className="max-w-6xl mx-auto px-4 md:px-8 pt-20 pb-12 md:py-12 space-y-16">
        <section>
          <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-4">
            Go入門
          </h1>
          <p className="max-w-3xl text-base md:text-lg text-muted-foreground leading-relaxed mb-8">
            お気に入りのサイトをまとめて見に行き、新しい記事だけを知らせるアプリを作りながら、Goを学びます。Goでは、いくつものサイトを同時に確かめる処理を、短いコードで書けます。できあがったアプリは、自分のPCで毎日使えます。
          </p>
          <FinishedApp
            title="完成形を触ってみる: 更新チェッカー"
            hint="「いま確かめる」を押すと、新しい記事が1件見つかります。練習用のサイトの「記事を出す」で、記事を増やせます。中で動いているのは、この講座で書くGoのコードです。"
          />
          <div className="mt-6">
            <Link
              href={getChapters("go")[0].pages[0].path}
              className={PRIMARY_BUTTON}
            >
              作り始める
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>

        <StackGuide id="go" />

        <CourseMap
          manualId="go"
          places="コードには、どこで動かすかの印を付けています。最初のページでGoを自分のPCに入れ、そのPCで作っていきます。図と演習は、ブラウザだけで試せます。"
        />

        <PageSources path="/go" />
        <PageNavigation />
      </div>
    </div>
  );
}
