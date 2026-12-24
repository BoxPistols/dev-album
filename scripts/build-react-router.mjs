// 実践アプリの練習枠（client/src/features/react-lab/）が使うReact Routerを、client/public/vendor/へ書き出す。
//
// なぜ要るか: URLと画面の対応や戻る・進むの動きを、まねではなく本物のReact Routerで動かすため。
// Reactは入れず、先に読み込んだreact19-browser-….min.js（scripts/build-react19.mjs）の物を使う。
//
// いつ回すか: 下のVERSIONを上げるとき。書き出したファイルと、名前の変わったvendor.jsonをcommitする。
// npmのレジストリから配布物を取るので、ネットワークが要る。
//
//   node scripts/build-react-router.mjs

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";

/** 教材が`pnpm add react-router@7`と案内しているので、7系を使う */
const VERSION = "7.18.8";

const root = resolve(import.meta.dirname, "..");
const vendorDir = join(root, "client/public/vendor");
const manifestPath = join(root, "client/src/features/react-lab/vendor.json");

/** 練習枠で読み込める物。BrowserRouterは、枠の中のURL欄とつなぐ物をruntime/router.tsで作る */
const ENTRY = `
export {
  Link, MemoryRouter, NavLink, Navigate, Outlet, Route, Router, Routes, UNSAFE_createMemoryHistory,
  createSearchParams, generatePath, matchPath, useHref, useLocation, useMatch, useNavigate, useNavigationType,
  useOutlet, useOutletContext, useParams, useResolvedPath, useSearchParams,
} from "react-router";`;

const GLOBALS = { react: "React", "react/jsx-runtime": "JsxRuntime", "react-dom": "ReactDOM" };

/** Reactを、先に読み込んであるファイルから受け取る */
const sharedReact = {
  name: "shared-react",
  setup({ onResolve, onLoad }) {
    onResolve({ filter: /^(react|react-dom|react\/jsx-runtime)$/ }, ({ path }) => ({ path, namespace: "shared" }));
    onLoad({ filter: /.*/, namespace: "shared" }, ({ path }) => ({
      contents: `module.exports=globalThis.NextLabBrowserReact.browser.${GLOBALS[path]}`,
    }));
  },
};

const before = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : null;
const work = mkdtempSync(join(tmpdir(), "react-router-"));
try {
  writeFileSync(join(work, "package.json"), "{}");
  execFileSync(
    "npm",
    ["install", "--silent", "--no-audit", "--no-fund", "--ignore-scripts", "--legacy-peer-deps", `react-router@${VERSION}`],
    { cwd: work },
  );
  writeFileSync(join(work, "entry.js"), ENTRY);
  const { outputFiles } = await build({
    entryPoints: [join(work, "entry.js")],
    write: false,
    bundle: true,
    minify: true,
    format: "iife",
    globalName: "ReactLabRouter",
    legalComments: "none",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [sharedReact],
  });
  const banner = `/** react-router ${VERSION} | MIT License | https://github.com/remix-run/react-router */`;
  const contents = Buffer.from(`${banner}${outputFiles[0].text}`);
  // /vendor/は1年間取り直さない（vite.config.tsのpreview-vendor）。中身が変わったら名前も変える
  const hash = createHash("sha256").update(contents).digest("hex").slice(0, 8);
  const file = `react-router-${VERSION}.${hash}.min.js`;
  if (before) rmSync(join(vendorDir, before.router.file), { force: true });
  writeFileSync(join(vendorDir, file), contents);
  const gzipKb = Math.round(gzipSync(contents).length / 1024);
  writeFileSync(manifestPath, `${JSON.stringify({ router: { version: VERSION, file, gzipKb } }, null, 2)}\n`);
  process.stdout.write(`${file} ${(contents.length / 1024).toFixed(0)}KB（gzip ${gzipKb}KB）\n`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
