import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import MeisaiApp from "@/features/rust/home/MeisaiApp";
import PlaceBadge from "@/features/course/ui/PlaceBadge";
import { PRIMARY_BUTTON } from "@/features/course/ui/buttons";
import { PLACES, type Place } from "@/features/course/ui/places";
import { getManualPages, sections } from "@/lib/navigation";
import { NewTabLink } from "@/features/course/ui/parts";

const pages = getManualPages("rust");
const chapters = sections
  .filter((section) => section.manualId === "rust")
  .map((section) => ({
    ...section,
    pages: pages.filter((page) => page.sectionId === section.id),
  }))
  // 最初の章は、このページだけ
  .slice(1);
/** 自分のPCを使い始めるページ */
const setup = pages.find((page) => page.path === "/rust/model/setup")!;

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
            <Link href={chapters[0].pages[0].path} className={PRIMARY_BUTTON}>
              作り始める
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <NewTabLink href="/apps/meisai/index.html">
              最後にあなたが公開する画面を開く
            </NewTabLink>
          </div>
        </section>

        <section>
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">
            アプリができるまで
          </h2>
          <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {chapters.map((chapter, i) => (
              <li
                key={chapter.id}
                className="rounded-xl border border-border bg-card p-5"
              >
                <p className="mb-1 text-xs text-muted-foreground">{i + 1}章</p>
                <h3 className="mb-1 text-lg font-bold text-foreground">
                  {chapter.title}
                </h3>
                <p className="mb-3 text-sm text-foreground leading-relaxed">
                  {chapter.description}
                </p>
                <ul>
                  {chapter.pages.map((page) => (
                    <li key={page.path}>
                      <Link
                        href={page.path}
                        className="flex min-h-11 items-center gap-2 rounded-lg text-sm text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <span className="w-14 shrink-0 text-xs tabular-nums text-muted-foreground">
                          STEP {page.step}
                        </span>
                        {page.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
            コードを動かす場所
          </h2>
          <p className="mb-6 text-sm md:text-base text-muted-foreground leading-relaxed">
            コードには、どこで動かすかの印を付けています。STEP {setup.step - 1}
            まではブラウザだけで進み、STEP {setup.step}
            でRustを自分のPCに入れます。
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(Object.keys(PLACES) as Place[]).map((place) => (
              <li
                key={place}
                className="rounded-xl border border-border bg-card p-5"
              >
                <PlaceBadge place={place} />
                <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                  {PLACES[place].text}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <PageSources path="/rust" />
        <PageNavigation />
      </div>
    </div>
  );
}
