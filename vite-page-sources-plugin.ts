import { resolve } from "node:path";
import type { Plugin } from "vite";
import { PAGE_SOURCES } from "./client/src/data/page-sources";

const TARGET = resolve(import.meta.dirname, "client/src/data/page-sources.ts");

/** page-sources.tsを、計算し終えた値だけのモジュールとして書き出す */
export function renderPageSourcesModule(): string {
  return `export const PAGE_SOURCES = ${JSON.stringify(PAGE_SOURCES)};`;
}

/**
 * 出典欄が読むデータを、本番ビルドのときだけ、画面に出す項目に絞った値へ置き換える。
 * 置き換えないと、照合用の引用文が出典欄のあるすべてのページに配られる。
 */
export function pageSourcesPlugin(): Plugin {
  return {
    name: "page-sources",
    apply: "build",
    enforce: "pre",
    load(id) {
      if (id.split("?")[0] !== TARGET) return null;
      return { code: renderPageSourcesModule(), moduleType: "js", map: null };
    },
  };
}
