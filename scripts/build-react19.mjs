// Next.jsの模擬環境（client/src/features/nextjs/）が使うReact 19を、client/public/vendor/へ書き出す。
//
// なぜ要るか: サーバーの部品（Server Components）と、ブラウザに届いた後の動きを、本物のReactで動かすため。
// Next.jsの中でも使われている、Reactの公式の部品（react-server-dom-webpack）を使う。
// サーバーの側では、同じReactを2通り読み込む。サーバーの部品を動かす物（react-serverの条件で選ぶ）と、最初のHTMLを作る物。
//
// いつ回すか: 下のREACTのバージョンを上げるとき。書き出したファイルと、名前の変わったvendor.jsonをcommitする。
// npmのレジストリから配布物を取るので、ネットワークが要る。
//
//   node scripts/build-react19.mjs

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";

const REACT = "19.3.1";

const root = resolve(import.meta.dirname, "..");
const vendorDir = join(root, "client/public/vendor");
const manifestPath = join(root, "client/src/features/nextjs/vendor.json");

/** 1つのファイルに入れる部品。conditionsは、Reactがどちらの配布物を選ぶかを決める */
const LAYERS = {
  // サーバーの部品を動かす側。useStateなどは入っていない
  rsc: {
    conditions: ["react-server"],
    entry: `
      export * as React from "react";
      export * as JsxRuntime from "react/jsx-runtime";
      export * as ReactDOM from "react-dom";
      export * as Flight from "react-server-dom-webpack/server.browser";
      export { prerender as flightPrerender } from "react-server-dom-webpack/static.browser";`,
  },
  // 最初のHTMLを作る側。react-dom/serverは古い書き出し（renderToString）も連れてくるので、要る方だけを読む
  ssr: {
    entry: `
      export * as React from "react";
      export * as JsxRuntime from "react/jsx-runtime";
      export * as ReactDOM from "react-dom";
      export * as Fizz from "./node_modules/react-dom/cjs/react-dom-server.browser.production.js";
      export * as FlightClient from "react-server-dom-webpack/client.browser";`,
  },
  browser: {
    entry: `
      export * as React from "react";
      export * as JsxRuntime from "react/jsx-runtime";
      export * as ReactDOM from "react-dom";
      export * as ReactDOMClient from "react-dom/client";
      export * as FlightClient from "react-server-dom-webpack/client.browser";`,
  },
};

const FILES = {
  server: { globalName: "NextLabServerReact", layers: ["rsc", "ssr"] },
  browser: { globalName: "NextLabBrowserReact", layers: ["browser"] },
};

/** 1つの層を、値を返す式にまとめる */
async function bundleLayer(name, work) {
  const { conditions = [], entry } = LAYERS[name];
  writeFileSync(join(work, `${name}.js`), entry);
  const { outputFiles } = await build({
    entryPoints: [join(work, `${name}.js`)],
    write: false,
    bundle: true,
    minify: true,
    format: "iife",
    globalName: "layer",
    conditions,
    legalComments: "none",
    define: { "process.env.NODE_ENV": '"production"' },
  });
  return `(function(){${outputFiles[0].text}return layer})()`;
}

/**
 * react-server-dom-webpackは、部品のファイルをwebpackの関数で取り出す。webpackは使わないので、
 * 同じ名前の関数を用意し、取り出し方をあとから渡せるようにする（bindModules）
 */
const wrap = (globalName, layers) => `
globalThis.${globalName}=(function(){
var __load=function(){throw new Error("bindModules() is not called")};
function __webpack_require__(id){return __load(id)}
__webpack_require__.u=function(id){return id};
function __webpack_chunk_load__(){return Promise.resolve()}
return {version:"${REACT}",bindModules:function(load){__load=load},${layers.join(",")}}
})();
`;

const before = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : {};
const manifest = {};
const work = mkdtempSync(join(tmpdir(), "react19-"));
try {
  writeFileSync(join(work, "package.json"), "{}");
  execFileSync(
    "npm",
    ["install", "--silent", "--no-audit", "--no-fund", "--ignore-scripts", "--legacy-peer-deps", `react@${REACT}`, `react-dom@${REACT}`, `react-server-dom-webpack@${REACT}`],
    { cwd: work },
  );
  for (const [key, { globalName, layers }] of Object.entries(FILES)) {
    const parts = [];
    for (const name of layers) parts.push(`${name}:${await bundleLayer(name, work)}`);
    const banner = `/** react, react-dom, react-server-dom-webpack ${REACT} | MIT License | https://github.com/facebook/react */`;
    const contents = Buffer.from(`${banner}${wrap(globalName, parts)}`);
    // /vendor/は1年間取り直さない（vite.config.tsのpreview-vendor）。中身が変わったら名前も変える
    const hash = createHash("sha256").update(contents).digest("hex").slice(0, 8);
    const file = `react19-${key}-${REACT}.${hash}.min.js`;
    if (before[key]) rmSync(join(vendorDir, before[key].file), { force: true });
    writeFileSync(join(vendorDir, file), contents);
    manifest[key] = { version: REACT, file, gzipKb: Math.round(gzipSync(contents).length / 1024) };
    process.stdout.write(`${file} ${(contents.length / 1024).toFixed(0)}KB（gzip ${manifest[key].gzipKb}KB）\n`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
