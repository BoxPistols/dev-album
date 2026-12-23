// three/addonsのうち教材で使う部品を1つのスクリプトにまとめ、client/public/vendor/へ書き出す。
//
// なぜ要るか: プレビューの枠は、three.jsのグローバル版（r160で配布が終わった）で動く。グローバル版にはaddonsが無い。
// 同じr160の配布物からESモジュールのaddonsを取り出し、threeの読み込み先をグローバルのTHREEに差し替えてまとめる。
//
// いつ回すか: 教材で使う部品を足したとき。下のADDONSに1行足して回し、書き出したファイルをcommitする。
// npmのレジストリから配布物を取るので、ネットワークが要る。
//
//   node scripts/build-three-addons.mjs

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const VERSION = "0.160.1";
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), `../client/public/vendor/three-addons-${VERSION}.min.js`);
const ADDONS = {
  OrbitControls: "controls/OrbitControls.js",
  GLTFLoader: "loaders/GLTFLoader.js",
  RoomEnvironment: "environments/RoomEnvironment.js",
  RoundedBoxGeometry: "geometries/RoundedBoxGeometry.js",
  EffectComposer: "postprocessing/EffectComposer.js",
  RenderPass: "postprocessing/RenderPass.js",
  ShaderPass: "postprocessing/ShaderPass.js",
  UnrealBloomPass: "postprocessing/UnrealBloomPass.js",
  BokehPass: "postprocessing/BokehPass.js",
  OutputPass: "postprocessing/OutputPass.js",
};

const work = mkdtempSync(join(tmpdir(), "three-addons-"));
try {
  execFileSync("npm", ["pack", `three@${VERSION}`, "--silent"], { cwd: work });
  execFileSync("tar", ["-xzf", `three-${VERSION}.tgz`], { cwd: work });
  const entry = join(work, "entry.js");
  writeFileSync(
    entry,
    Object.entries(ADDONS)
      .map(([name, path]) => `export { ${name} } from "./package/examples/jsm/${path}";`)
      .join("\n"),
  );
  await build({
    entryPoints: [entry],
    outfile: OUT,
    bundle: true,
    minify: true,
    format: "iife",
    globalName: "THREE_ADDONS",
    legalComments: "none",
    banner: { js: `/** three.js ${VERSION} addons | MIT License | https://github.com/mrdoob/three.js */` },
    plugins: [{
      name: "three-global",
      setup({ onResolve, onLoad }) {
        onResolve({ filter: /^three$/ }, () => ({ path: "three", namespace: "global" }));
        onLoad({ filter: /.*/, namespace: "global" }, () => ({ contents: "module.exports = window.THREE;" }));
      },
    }],
  });
} finally {
  rmSync(work, { recursive: true, force: true });
}
