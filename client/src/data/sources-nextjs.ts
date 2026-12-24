// Next.jsの、書いて動かすページが依拠する一次情報。書式と規則はsources.tsと同じ（引用は逐語のみ）。
import type { Source } from "./sources";

const DOCS = "https://nextjs.org/docs/app";
/** npmのnext@16.5.3に入っているドキュメント（dist/docs/app/）の本文と照合した日 */
const VERIFIED = "2026-12-24";

const ROUTING = "/react/nextjs-basics/routing";

export const NEXTJS_SOURCES: Source[] = [
  {
    id: "nextjs-docs-layouts-and-pages",
    title: "Layouts and Pages - Next.js Docs",
    url: `${DOCS}/getting-started/layouts-and-pages`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: ["On navigation, layouts preserve state, remain interactive, and do not rerender."],
    usedBy: [ROUTING],
  },
  {
    id: "nextjs-docs-not-found",
    title: "not-found.js - Next.js Docs",
    url: `${DOCS}/api-reference/file-conventions/not-found`,
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: [
      "handle any unmatched URLs for your whole application",
      "After streaming starts, the status code remains `200` and the not-found UI renders in the response.",
    ],
    usedBy: [ROUTING],
  },
];
