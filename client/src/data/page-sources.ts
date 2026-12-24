// 出典欄（PageSources）が読むデータ。正本はsources.tsで、ここには画面に出す項目だけを残す。
//
// 照合用の引用（quotes）と、画面に出していない機械生成分は、読者の画面では使わない。
// 本番ビルドでは、vite-page-sources-plugin.tsがこのファイルを、下のPAGE_SOURCESを
// 計算し終えた値に置き換える。開発サーバー・テスト・Markdownの書き出しでは、このまま計算する。

import {
  CURATED_SOURCES,
  GENERATED_SOURCES_TRIAL_PATHS,
  getGeneratedSourcesForPage,
  type Source,
} from "./sources";
import { API_SOURCES } from "./sources-api";
import { GIT_SOURCES } from "./sources-git";
import { GO_SOURCES } from "./sources-go";
import { NEXTJS_SOURCES } from "./sources-nextjs";
import { REACT_PRACTICE_SOURCES } from "./sources-react-practice";
import { P5JS_SOURCES } from "./sources-p5js";
import { RUST_SOURCES } from "./sources-rust";
import { SECURITY_SOURCES } from "./sources-security";
import { STACK_SOURCES } from "./sources-stack";
import { THREEJS_SOURCES } from "./sources-threejs";
import { UX_DESIGN_SOURCES } from "./sources-ux-design";
import { VUE_SOURCES } from "./sources-vue";

/** 出典のうち、画面に出す項目 */
export type DisplaySource = Pick<
  Source,
  "id" | "title" | "url" | "kind" | "verifiedAt" | "reproduce" | "note"
>;

export interface PageSourceEntry {
  source: DisplaySource;
  /** この出典を出すページのパス */
  pages: readonly string[];
}

export interface PageSourceData {
  /** 手で書いた出典 */
  curated: readonly PageSourceEntry[];
  /** 監査から機械生成した出典（表示を試しているページの分だけ） */
  generated: readonly PageSourceEntry[];
}

function toDisplay(source: Source): DisplaySource {
  const { id, title, url, kind, verifiedAt, reproduce, note } = source;
  return { id, title, url, kind, verifiedAt, reproduce, note };
}

function buildPageSources(): PageSourceData {
  const curated = [
    ...CURATED_SOURCES,
    ...P5JS_SOURCES,
    ...SECURITY_SOURCES,
    ...STACK_SOURCES,
    ...NEXTJS_SOURCES,
    ...REACT_PRACTICE_SOURCES,
    ...RUST_SOURCES,
    ...GO_SOURCES,
    ...API_SOURCES,
    ...GIT_SOURCES,
    ...THREEJS_SOURCES,
    ...UX_DESIGN_SOURCES,
    ...VUE_SOURCES,
  ].flatMap((source) =>
    source.usedBy?.length
      ? [{ source: toDisplay(source), pages: source.usedBy }]
      : [],
  );
  const generated = GENERATED_SOURCES_TRIAL_PATHS.flatMap((path) =>
    getGeneratedSourcesForPage(path).map((source) => ({
      source: toDisplay(source),
      pages: [path],
    })),
  );
  return { curated, generated };
}

export const PAGE_SOURCES: PageSourceData = buildPageSources();
