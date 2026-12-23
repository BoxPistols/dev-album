// React Three Fiberと、dreiのうち教材で使う部品を1つのスクリプトにまとめ、client/public/vendor/へ書き出す。
//
// なぜ要るか: プレビューの枠は、React 18とThree.js 0.160.1のグローバル版で動く。どちらの配布物にもグローバル版が無いので、
// React 18に対応した最後の系列（fiber 8・drei 9）を、読み込み済みのグローバルを使う形でまとめる。
//
// いつ回すか: 教材で使う部品を足したとき。下のDREIに名前を足して回し、書き出したファイルをcommitする。
// npmのレジストリから配布物を取るので、ネットワークが要る。
//
//   node scripts/build-r3f.mjs

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const FIBER = "8.18.0", DREI_VERSION = "9.122.0", THREE = "0.160.1", REACT = "18.3.1";
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), `../client/public/vendor/react-three-fiber-${FIBER}.min.js`);
const DREI = {
  OrbitControls: "OrbitControls", Environment: "Environment", Lightformer: "Lightformer",
  ContactShadows: "ContactShadows", Float: "Float", RoundedBox: "RoundedBox", Edges: "Edges",
};
/** 読み込み済みのグローバルから取り出すパッケージ */
const GLOBALS = {
  react: "window.React", "react-dom": "window.ReactDOM", "react-dom/client": "window.ReactDOM", three: "window.THREE",
  "react/jsx-runtime": "{ jsx: (t, { children, ...p }, k) => window.React.createElement(t, { ...p, key: k }, children), jsxs: (t, { children, ...p }, k) => window.React.createElement(t, { ...p, key: k }, ...children), Fragment: window.React.Fragment }",
};

const work = mkdtempSync(join(tmpdir(), "r3f-"));
try {
  writeFileSync(join(work, "package.json"), "{}");
  execFileSync("npm", ["install", "--silent", "--no-audit", "--no-fund", "--ignore-scripts", `@react-three/fiber@${FIBER}`, `@react-three/drei@${DREI_VERSION}`, `three@${THREE}`, `react@${REACT}`, `react-dom@${REACT}`], { cwd: work });
  writeFileSync(join(work, "entry.js"), [
    'export { Canvas, extend, useFrame, useLoader, useThree } from "@react-three/fiber";',
    ...Object.entries(DREI).map(([name, file]) => `export { ${name} } from "./node_modules/@react-three/drei/core/${file}.js";`),
  ].join("\n"));
  await build({
    entryPoints: [join(work, "entry.js")],
    outfile: OUT,
    bundle: true,
    minify: true,
    format: "iife",
    globalName: "ReactThreeFiber",
    legalComments: "none",
    define: { "process.env.NODE_ENV": '"production"' },
    banner: { js: `/** @react-three/fiber ${FIBER}, @react-three/drei ${DREI_VERSION} | MIT License | https://github.com/pmndrs */` },
    plugins: [{
      name: "globals",
      setup({ onResolve, onLoad }) {
        onResolve({ filter: /^(react|react-dom|react-dom\/client|react\/jsx-runtime|three)$/ }, ({ path }) => ({ path, namespace: "global" }));
        onLoad({ filter: /.*/, namespace: "global" }, ({ path }) => ({ contents: `module.exports = ${GLOBALS[path]};` }));
      },
    }],
  });
} finally {
  rmSync(work, { recursive: true, force: true });
}
