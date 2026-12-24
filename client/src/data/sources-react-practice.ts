// Reactマニュアルの、実践アプリ制作とアーキテクチャのページが依拠する一次情報。書式と規則はsources.tsと同じ（引用は逐語のみ）。
import type { Source } from "./sources";

const VERIFIED = "2026-12-24";

const ROUTING = "/react/practice-app/routing";
const API = "/react/practice-app/api";
const OVERVIEW = "/react/architecture/overview";
const MAINTENANCE = "/react/architecture/maintenance";

export const REACT_PRACTICE_SOURCES: Source[] = [
  {
    id: "react-router-navlink",
    title: "NavLink - React Router 7.18.8 docs",
    url: "https://github.com/remix-run/react-router/blob/react-router%407.18.8/docs/api/components/NavLink.md",
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: ['Automatically applies `aria-current="page"` to the link when the link is active.'],
    usedBy: [ROUTING],
  },
  {
    id: "mdn-window-fetch",
    title: "Window: fetch() method - MDN",
    url: "https://github.com/mdn/content/blob/main/files/en-us/web/api/window/fetch/index.md",
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: [
      "A `fetch()` promise _does not_ reject if the server responds with HTTP status codes that indicate errors (`404`, `504`, etc.).",
    ],
    usedBy: [API],
  },
  {
    id: "react-strict-mode-effects",
    title: "StrictMode - React Docs",
    url: "https://github.com/reactjs/react.dev/blob/main/src/content/reference/react/StrictMode.md",
    kind: "official-docs",
    verifiedAt: VERIFIED,
    quotes: [
      "When Strict Mode is on, React will also run **one extra setup+cleanup cycle in development for every Effect.**",
    ],
    usedBy: [API],
  },
  {
    id: "vite-template-react-ts-main",
    title: "create-vite template-react-ts/src/main.tsx",
    url: "https://github.com/vitejs/vite/blob/main/packages/create-vite/template-react-ts/src/main.tsx",
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: ["import { StrictMode } from 'react'"],
    usedBy: [API],
  },
  {
    id: "bulletproof-react-project-structure",
    title: "Project Structure - bulletproof-react",
    url: "https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md",
    kind: "official-repo",
    verifiedAt: VERIFIED,
    quotes: [
      "the features can only import from shared parts and the app can import from features and shared parts.",
      "To forbid cross-feature imports, you can use ESLint:",
    ],
    usedBy: [OVERVIEW],
  },
  {
    id: "semver-2",
    title: "Semantic Versioning 2.0.0",
    url: "https://github.com/semver/semver/blob/master/semver.md",
    kind: "standard",
    verifiedAt: VERIFIED,
    quotes: [
      "Patch and minor versions MUST be reset to 0 when major",
      "incremented if any public API functionality is marked as deprecated.",
    ],
    usedBy: [MAINTENANCE],
  },
  {
    id: "conventional-commits-1",
    title: "Conventional Commits 1.0.0",
    url: "https://github.com/conventional-commits/conventionalcommits.org/blob/master/content/v1.0.0/index.md",
    kind: "standard",
    verifiedAt: VERIFIED,
    quotes: ["regardless of type, should be translated to `MAJOR` releases."],
    usedBy: [MAINTENANCE],
  },
];
