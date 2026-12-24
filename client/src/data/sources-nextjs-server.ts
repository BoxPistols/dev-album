// Next.jsの「サーバー」「実践」のページが依拠する一次情報。書式と規則はsources.tsと同じ（引用は逐語のみ）。
import type { Source } from "./sources";

const DOCS = "https://nextjs.org/docs/app";
/** npmのnext@16.5.3に入っているドキュメント（dist/docs/app/）の本文と照合した日 */
const VERIFIED = "2026-12-24";

const RSC = "/react/nextjs-server/rsc";
const CLIENT = "/react/nextjs-server/client";
const DATA = "/react/nextjs-server/data-fetching";
const LOADING = "/react/nextjs-server/loading-error";
const HANDLERS = "/react/nextjs-practice/route-handlers";
const ACTIONS = "/react/nextjs-practice/server-actions";
const PROXY = "/react/nextjs-practice/middleware";
const OPTIMIZATION = "/react/nextjs-practice/optimization";

const docs = (id: string, title: string, path: string, quotes: string[], usedBy: string[]): Source => ({
  id: `nextjs-docs-${id}`,
  title: `${title} - Next.js Docs`,
  url: `${DOCS}/${path}`,
  kind: "official-docs",
  verifiedAt: VERIFIED,
  quotes,
  usedBy,
});

export const NEXTJS_SERVER_SOURCES: Source[] = [
  docs(
    "server-and-client-components",
    "Server and Client Components",
    "getting-started/server-and-client-components",
    [
      "Reduce the amount of JavaScript sent to the browser.",
      "all of its imports and the components it directly renders are included in the client bundle",
      "Props passed to Client Components need to be",
    ],
    [RSC, CLIENT],
  ),
  docs(
    "fetching-data",
    "Fetching Data",
    "getting-started/fetching-data",
    ["`fetch` requests are not cached by default and will block the page from rendering until the request is complete."],
    [DATA],
  ),
  docs(
    "caching-without-cache-components",
    "Caching and Revalidating (Previous Model)",
    "guides/caching-without-cache-components",
    ["requests are not cached. You can cache individual requests by setting the"],
    [DATA],
  ),
  docs(
    "loading",
    "loading.js",
    "api-reference/file-conventions/loading",
    ["It will automatically wrap the `page.js` file and any children below in a `<Suspense>` boundary."],
    [LOADING],
  ),
  docs(
    "error",
    "error.js",
    "api-reference/file-conventions/error",
    [
      "the function will try to re-fetch and re-render the error boundary's children",
      "clear the error state and re-render the error boundary's children without re-fetching the contents",
      "Errors forwarded from Server Components show a generic message with an identifier.",
    ],
    [LOADING],
  ),
  docs(
    "route",
    "route.js",
    "api-reference/file-conventions/route",
    ["allow you to create custom request handlers for a given route using the Web"],
    [HANDLERS],
  ),
  docs(
    "backend-for-frontend",
    "How to use Next.js as a backend for your frontend",
    "guides/backend-for-frontend",
    ["Fetch data in Server Components directly from its source, not via Route Handlers."],
    [HANDLERS],
  ),
  docs(
    "mutating-data",
    "Mutating Data",
    "getting-started/mutating-data",
    ["Server Functions are reachable via direct POST requests, not just through your application's UI."],
    [ACTIONS],
  ),
  docs(
    "error-handling",
    "Error Handling",
    "getting-started/error-handling",
    ["For these errors, avoid using `try`/`catch` blocks and throw errors. Instead, model expected errors as return values."],
    [ACTIONS],
  ),
  docs(
    "server-actions-guide",
    "Server Actions and Mutations",
    "guides/server-actions",
    ["An action that does none of the above carries only its return value, and the current route is not re-rendered."],
    [ACTIONS],
  ),
  docs(
    "revalidate-path",
    "revalidatePath",
    "api-reference/functions/revalidatePath",
    ["Updates the UI immediately (if viewing the affected path)."],
    [ACTIONS],
  ),
  docs(
    "proxy-convention",
    "proxy.js",
    "api-reference/file-conventions/proxy",
    [
      "file convention is deprecated and has been renamed to",
      "Always verify authentication and authorization inside each Server Function rather than relying on Proxy alone.",
    ],
    [PROXY],
  ),
  {
    id: "nextjs-repo-next-response",
    title: "vercel/next.js: server/web/spec-extension/response.ts（v16.5.3）",
    url: "https://raw.githubusercontent.com/vercel/next.js/v16.5.3/packages/next/src/server/web/spec-extension/response.ts",
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: ["const status = typeof init === 'number' ? init : (init?.status ?? 307)"],
    usedBy: [PROXY],
  },
  docs(
    "use-pathname",
    "usePathname",
    "api-reference/functions/use-pathname",
    ["This design is intentional to support layout state being preserved across page navigations."],
    [PROXY],
  ),
  docs(
    "image",
    "Image Component",
    "api-reference/components/image",
    [
      "If `sizes` is missing, the browser assumes the image will be as wide as the viewport (`100vw`).",
      "Starting with Next.js 16, the `priority` property is deprecated.",
    ],
    [OPTIMIZATION],
  ),
  docs(
    "generate-metadata",
    "generateMetadata",
    "api-reference/functions/generate-metadata",
    [
      "`title.template` defined in `layout.js` will not apply to a `title` defined in a `page.js` of the same route segment.",
      "for the same data across `generateMetadata`, `generateStaticParams`, Layouts, Pages, and Server Components",
    ],
    [OPTIMIZATION],
  ),
];
