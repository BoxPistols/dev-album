// VueマニュアルのプレビューがつかうVue・Vue Router・Pinia・SFCの変換プログラムを、client/public/vendor/へ書き出す。
//
// なぜ要るか: 学習者が画面の中で書いた.vueを、外部のCDNに頼らずその場で動かすため。
// 4つとも公式の配布物をそのまま使い、縮めるだけにする。VueとVue RouterとPiniaは、間違いを知らせる警告が入った開発用を選ぶ。
// 変換プログラム（@vue/compiler-sfc）は大きいので、書き換えられる枠が画面に近づいたときにだけ読み込む。
//
// いつ回すか: 下のバージョンを上げるとき。書き出したファイルと、名前の変わったvendor.jsonをcommitする。
// npmのレジストリから配布物を取るので、ネットワークが要る。
//
//   node scripts/build-vue-vendor.mjs

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";

const VUE = "3.5.48";
const PACKAGES = {
  vue: {
    pkg: "vue",
    version: VUE,
    file: "dist/vue.runtime.global.js",
    home: "https://github.com/vuejs/core",
  },
  router: {
    pkg: "vue-router",
    version: "5.7.6",
    file: "dist/vue-router.global.js",
    home: "https://github.com/vuejs/router",
  },
  pinia: {
    pkg: "pinia",
    version: "4.1.1",
    file: "dist/pinia.iife.js",
    home: "https://github.com/vuejs/pinia",
  },
  // Vue本体と同じバージョンでそろえる
  compiler: {
    pkg: "@vue/compiler-sfc",
    version: VUE,
    file: "dist/compiler-sfc.esm-browser.js",
    home: "https://github.com/vuejs/core",
    globalName: "VueCompilerSfc",
  },
};

const root = resolve(import.meta.dirname, "..");
const vendorDir = join(root, "client/public/vendor");
const manifestPath = join(root, "client/src/features/vue/core/vendor.json");

/** 配布物を取り出して縮める。著作権とライセンスの表記（@license）は残す */
async function bundle({ pkg, version, file, home, globalName }, work) {
  const dir = mkdtempSync(join(work, "pkg-"));
  const packed = execFileSync(
    "npm",
    ["pack", `${pkg}@${version}`, "--silent"],
    { cwd: dir, encoding: "utf8" },
  ).trim();
  execFileSync("tar", ["-xzf", packed], { cwd: dir });
  const { outputFiles } = await build({
    entryPoints: [join(dir, "package", file)],
    write: false,
    minify: true,
    legalComments: "inline",
    banner: { js: `/** ${pkg} ${version} | MIT License | ${home} */` },
    // グローバル用のファイルは、そのまま縮めれば最初の`var Vue`などが残る。ESモジュールだけ、グローバルの名前を付けてまとめる
    ...(globalName ? { bundle: true, format: "iife", globalName } : {}),
  });
  return outputFiles[0].contents;
}

const before = existsSync(manifestPath)
  ? JSON.parse(readFileSync(manifestPath, "utf8"))
  : {};
const manifest = {};
const work = mkdtempSync(join(tmpdir(), "vue-vendor-"));
try {
  for (const [key, spec] of Object.entries(PACKAGES)) {
    const contents = await bundle(spec, work);
    // /vendor/は1年間取り直さない（vite.config.tsのpreview-vendor）。中身が変わったら名前も変える
    const hash = createHash("sha256")
      .update(contents)
      .digest("hex")
      .slice(0, 8);
    const file = `${spec.pkg.replace("@vue/", "vue-")}-${spec.version}.${hash}.min.js`;
    if (before[key]) rmSync(join(vendorDir, before[key].file), { force: true });
    writeFileSync(join(vendorDir, file), contents);
    manifest[key] = {
      version: spec.version,
      file,
      gzipKb: Math.round(gzipSync(contents).length / 1024),
    };
    process.stdout.write(
      `${file} ${(contents.length / 1024).toFixed(0)}KB（gzip ${manifest[key].gzipKb}KB）\n`,
    );
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
