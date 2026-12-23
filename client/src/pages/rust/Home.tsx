import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import MeisaiApp from "@/features/rust/home/MeisaiApp";
import StackGuide from "@/features/stack-guide/StackGuide";
import CourseMap, { getChapters } from "@/features/course/ui/CourseMap";
import { PRIMARY_BUTTON } from "@/features/course/ui/buttons";
import { getPageByPath } from "@/lib/navigation";
import { NewTabLink } from "@/features/course/ui/parts";

/** 自分のPCを使い始めるページ */
const setup = getPageByPath("/rust/model/setup")!;

export default function Home() {
  return (
    <div className="min-h-screen bg-background page-enter">
      {/* 狭い幅では、左上の「サイドバーを開く」ボタンが題名に触れないように、上を空ける */}
      <div className="max-w-6xl mx-auto px-4 md:px-8 pt-20 pb-12 md:py-12 space-y-16">
        <section>
          <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-4">
            Rust入門
          </h1>
          <p className="max-w-3xl text-base md:text-lg text-muted-foreground leading-relaxed mb-8">
            カードの明細から、毎月続いている支払いと値上げを見つけるアプリを作りながら、Rustを学びます。TypeScriptが型を調べるように、Rustは、値の持ち主と貸し借りまで、動かす前に調べます。下が完成形です。集計はRustで書いてあり、このページの中で動いています。
          </p>
          <h2 className="sr-only">明細アプリの完成形</h2>
          <MeisaiApp />
          <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
            「日付（利用日）」「店名（利用先・摘要）」「金額」の列があるCSVを読めます。1か月ごとに分かれた明細は、まとめて選べます。サンプルは架空の明細です。
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Link
              href={getChapters("rust")[0].pages[0].path}
              className={PRIMARY_BUTTON}
            >
              作り始める
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <NewTabLink href="/apps/meisai/index.html">
              最後にあなたが公開する画面を開く
            </NewTabLink>
          </div>
        </section>

        <StackGuide id="rust" />

        <CourseMap
          manualId="rust"
          places={
            <>
              コードには、どこで動かすかの印を付けています。STEP{" "}
              {setup.step - 1}
              まではブラウザだけで進み、STEP {setup.step}
              でRustを自分のPCに入れます。
            </>
          }
        />

        <PageSources path="/rust" />
        <PageNavigation />
      </div>
    </div>
  );
}
