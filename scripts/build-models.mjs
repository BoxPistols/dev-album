// 教材で読み込む3Dの模型（GLB）を、計算で作って`client/public/models/`へ書き出す。
//
// なぜ要るか: 「3Dモデル読み込み」のページは、ファイルから読む体験が要る。配布されている模型を使うと、
// 許諾の確認と出典の表示が要るうえ、灯台の模型と質感がそろわない。同じ素材から作れば、並べて置ける。
//
// いつ回すか: scripts/models/の形や、lighthouse/の素材を変えたとき。書き出したファイルをcommitする。
// 質感の画像をcanvasで作るので、実ブラウザ（Playwright）の中で動かす。
// 既定のブラウザが無い環境では、CHROMIUM_PATHで実行ファイルを指す。
//
//   node scripts/build-models.mjs

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const parts = resolve(root, "client/src/features/threejs/lighthouse");
const out = resolve(root, "client/public/models");
// 書き出す模型と、先につなぐ部品（lighthouse/の中のファイル）
const MODELS = { "keeper-house": ["maps", "kit"], lighthouse: ["maps", "kit", "model"] };

// Three.jsと書き出し用の部品を、グローバルに置く1本のスクリプトにまとめる
const library = await build({
  stdin: {
    contents: `
      import * as THREE from "three";
      import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
      import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
      import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
      Object.assign(window, { THREE, GLTFExporter, RoundedBoxGeometry, mergeGeometries, mergeVertices });`,
    resolveDir: root,
  },
  bundle: true, minify: true, format: "iife", write: false,
});

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  mkdirSync(out, { recursive: true });
  for (const [name, needs] of Object.entries(MODELS)) {
    const page = await browser.newPage();
    page.on("pageerror", (error) => { throw error; });
    await page.setContent("<!doctype html>");
    await page.addScriptTag({ content: library.outputFiles[0].text });
    const shared = needs.map((part) => readFileSync(`${parts}/${part}.js`, "utf8")).join("\n");
    const model = readFileSync(resolve(root, `scripts/models/${name}.js`), "utf8");
    await page.addScriptTag({ content: `const scene = new THREE.Scene();\n${shared}\n{\n${model}\n}` });   // 模型の中の名前が、部品の名前と重ならないように囲む
    const file = await page.evaluate(async () => {
      const { model, clips } = globalThis.built, images = new Set();
      const small = (attribute, Type, top) => new THREE.BufferAttribute(new Type(attribute.array.map((v) => Math.round(v * top))), attribute.itemSize, true);
      model.traverse((part) => {
        if (!part.isMesh) return;
        const maps = Object.values(part.material).filter((value) => value?.isTexture);
        maps.forEach((map) => images.add(map));
        // ファイルを小さくする：使わない値を外し、同じ頂点を1つにまとめ、向きと色は1バイトの整数で持つ
        if (!maps.length) part.geometry.deleteAttribute("uv");
        part.geometry = mergeVertices(part.geometry, 1e-5);
        const { normal, color } = part.geometry.attributes;
        part.geometry.setAttribute("normal", small(normal, Int8Array, 127));
        if (color) part.geometry.setAttribute("color", small(color, Uint8Array, 255));
      });
      for (const image of images) image.userData.mimeType = "image/jpeg";   // 写真のような模様は、PNGよりずっと小さくなる
      const binary = await new GLTFExporter().parseAsync(model, { binary: true, animations: clips });
      let text = "";
      for (const byte of new Uint8Array(binary)) text += String.fromCharCode(byte);
      return btoa(text);
    });
    const bytes = Buffer.from(file, "base64");
    writeFileSync(resolve(out, `${name}.glb`), bytes);
    process.stdout.write(`${name}.glb ${(bytes.length / 1024).toFixed(0)}KB\n`);
    await page.close();
  }
} finally {
  await browser.close();
}
