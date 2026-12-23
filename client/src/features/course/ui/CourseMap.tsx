import type { ReactNode } from "react";
import { Link } from "wouter";
import { getManualPages, sections, type ManualId } from "@/lib/navigation";
import PlaceBadge from "./PlaceBadge";
import { PLACES, type Place } from "./places";

/** 最初のページのあとに続く章と、そのページ */
export function getChapters(manualId: ManualId) {
  const pages = getManualPages(manualId);
  return (
    sections
      .filter((section) => section.manualId === manualId)
      .map((section) => ({
        ...section,
        pages: pages.filter((page) => page.sectionId === section.id),
      }))
      // 最初の章は、はじめのページだけ
      .slice(1)
  );
}

/** はじめのページに置く、章の一覧と、コードを動かす場所の説明 */
export default function CourseMap({
  manualId,
  places,
}: {
  manualId: ManualId;
  /** 動かす場所の印の説明。自分のPCを使い始めるSTEPを書く */
  places: ReactNode;
}) {
  return (
    <>
      <section>
        <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">
          アプリができるまで
        </h2>
        <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {getChapters(manualId).map((chapter, i) => (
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
          {places}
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
    </>
  );
}
