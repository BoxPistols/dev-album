// Vue / Nuxtマニュアルの操作できる部品と、その注記が依拠する一次情報。
// 書式と規則はsources.tsと同じ（引用は逐語のみ）。Nuxtは、動きを確かめたバージョンの文書を指す。
import type { Source } from "./sources";

const VUE_DOCS = "https://raw.githubusercontent.com/vuejs/docs/main/src";
const NUXT_DOCS = "https://raw.githubusercontent.com/nuxt/nuxt/v4.7.1/docs";
const VERIFIED = "2026-12-24";

export const VUE_SOURCES: Source[] = [
  {
    id: "vue-typescript-overview",
    title: "Vue: Using Vue with TypeScript",
    url: `${VUE_DOCS}/guide/typescript/overview.md`,
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: [
      "With a Vite-based setup, the dev server and the bundler are transpilation-only and do not perform any type-checking.",
    ],
    usedBy: ["/vue", "/vue/composition/script-setup"],
  },
  {
    id: "vue-conditional",
    title: "Vue: Conditional Rendering",
    url: `${VUE_DOCS}/guide/essentials/conditional.md`,
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: [
      "an element with `v-show` will always be rendered and remain in the DOM; `v-show` only toggles the `display` CSS property of the element.",
    ],
    usedBy: ["/vue/basics/template-syntax"],
  },
  {
    id: "vue-use-id",
    title: "Vue: Composition API Helpers（useId）",
    url: `${VUE_DOCS}/api/composition-api-helpers.md`,
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: [
      "multiple instances of the same component calling `useId()` will also have different IDs.",
    ],
    usedBy: ["/vue/advanced/latest-features"],
  },
  {
    id: "vue-router-memory-history",
    title: "Vue Router: Different History modes",
    url: "https://raw.githubusercontent.com/vuejs/router/main/packages/docs/guide/essentials/history-mode.md",
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: [
      "Use the memory mode when the app is loaded in an `about:` URL, like an iframe with `srcdoc`.",
    ],
    usedBy: ["/vue/state-routing/router"],
  },
  {
    id: "pinia-installation",
    title: "Pinia 4: Getting Started",
    url: "https://raw.githubusercontent.com/vuejs/pinia/v4/packages/docs/getting-started.md",
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: [
      "Since v4, you must also install `@vue/devtools-api`, which is a required peer dependency used by the devtools integration",
    ],
    usedBy: ["/vue/state-routing/pinia"],
  },
  {
    id: "nuxt-auto-imports",
    title: "Nuxt 4: Auto-imports",
    url: `${NUXT_DOCS}/3.guide/1.concepts/3.auto-imports.md`,
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: [
      "Nuxt preserves typings, IDEs completions and hints, and **only includes what is used in your production code**.",
    ],
    usedBy: ["/vue/nuxt-basics/what-is-nuxt"],
  },
  {
    id: "nuxt-pages",
    title: "Nuxt 4: pages",
    url: `${NUXT_DOCS}/2.directory-structure/1.app/1.pages.md`,
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: [
      "If you want a parameter to be _optional_, you must enclose it in double square brackets",
      "If you need a catch-all route, you create it by using a file named like `[...slug].vue`.",
      "you can put files in a folder which is wrapped in parentheses",
    ],
    usedBy: ["/vue/nuxt-basics/routing-layouts"],
  },
  {
    id: "nuxt-use-fetch",
    title: "Nuxt 4: useFetch",
    url: `${NUXT_DOCS}/4.api/2.composables/use-fetch.md`,
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: [
      "Status of the data request. Use it to distinguish `idle`, `pending`, `success`, and `error`.",
      "You do not need to `await` `useFetch`. On the server, Nuxt waits for the promise to resolve before rendering in either case, so the returned HTML always contains the data.",
    ],
    usedBy: ["/vue/nuxt-basics/data-fetching"],
  },
  {
    id: "nuxt-server-directory",
    title: "Nuxt 4: server",
    url: `${NUXT_DOCS}/2.directory-structure/1.server.md`,
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: [
      "Files inside the `~~/server/api` are automatically prefixed with `/api` in their route.",
      "Handle file names can be suffixed with `.get`, `.post`, `.put`, `.delete`, ... to match request's",
    ],
    usedBy: ["/vue/nuxt-server/server-api"],
  },
  {
    id: "nuxt-rendering",
    title: "Nuxt 4: Rendering Modes",
    url: `${NUXT_DOCS}/3.guide/1.concepts/1.rendering.md`,
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: [
      "When the TTL expired, the cached response will be sent while the page will be regenerated in the background.",
      "we are able to add the response to the CDN cache on platforms that support this (currently Netlify or Vercel)",
      "Prerenders routes at build time and includes them in your build as static assets",
    ],
    usedBy: ["/vue/nuxt-server/rendering-modes"],
  },
  {
    id: "nuxt-route-middleware",
    title: "Nuxt 4: middleware",
    url: `${NUXT_DOCS}/2.directory-structure/1.app/1.middleware.md`,
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: [
      "By default, global middleware is executed alphabetically based on the filename.",
      "If your site is server-rendered or generated, middleware for the initial page will be executed both when the page is rendered and then again on the client.",
    ],
    usedBy: ["/vue/nuxt-server/middleware-plugins"],
  },
  {
    id: "nuxt-runtime-config",
    title: "Nuxt 4: Runtime Config",
    url: `${NUXT_DOCS}/3.guide/6.going-further/10.runtime-config.md`,
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: [
      "Only a specially-named environment variable can override a runtime config property.",
    ],
    usedBy: ["/vue/nuxt-server/deploy"],
  },
  {
    id: "nuxt-env",
    title: "Nuxt 4: .env",
    url: `${NUXT_DOCS}/2.directory-structure/2.env.md`,
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: [
      "**After your server is built**, you are responsible for setting environment variables when you run the server.",
    ],
    usedBy: ["/vue/nuxt-server/deploy"],
  },
];
