// 描画の部品をつなぎ、今のthree.js（r172以降）とReact・Next.jsから使える、1つのESモジュールにする。
//   node join.cjs <出力.js> <部品.js...>
// 部品は、three.js r160のグローバル版の上で、ページ全体に描く前提で書いてある。
// 使う側のページには手を出さないように、windowとdocumentを、置き場所の要素だけが見える代わりの物に差し替える。
//   const scene = mount(element); scene.set({ sun: 12 }); scene.pause(true); scene.dispose();
const fs = require('fs');
const path = require('path');
const [out, ...files] = process.argv.slice(2);
if (!out || !files.length) { console.error('使い方: node join.cjs <出力.js> <部品.js...>'); process.exit(2); }

// r160の後に変わった書き方。左が元、右が新しい書き方
const RULES = [
  [/new THREE\.WebGLMultipleRenderTargets\(([^,]+), ([^,]+), (\d+), \{/g, 'new THREE.WebGLRenderTarget($1, $2, { count: $3,'],   // r162：複数枚への描画
  [/\.texture(\[|\.forEach)/g, '.textures$1'],
  [/THREE\.PCFSoftShadowMap/g, 'THREE.PCFShadowMap'],                                                       // r182：柔らかい影の種類が1つになった
  [/step\((.+?), unpackRGBAToDepth\(textureLod\(tShadow, (.+), 0\.0\)\)\)/g, 'texture(tShadow, vec3($2, $1))'],   // 影の画像が、比べながら引く深度の画像になった
  [/uniform sampler2D ([^;]*?), tShadow;/g, 'uniform sampler2D $1; uniform highp sampler2DShadow tShadow;'],
  [/shadow\.map\.texture\b/g, 'shadow.map.depthTexture'],
  // 描画の枠は、1ページに置ける数が限られている。作ったらすぐ、返す手順を登録しておく
  [/^(const renderer = new THREE\.WebGLRenderer\(.*\);)$/m, `$1
undo.push(() => { renderer.setAnimationLoop(null); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); });`],
];
let code = files.map((f) => fs.readFileSync(path.resolve(f), 'utf8').trimEnd()).join('\n\n');
for (const [from, to] of RULES) code = code.replace(from, to);
const left = code.split('\n').map((line, i) => [i + 1, line]).filter(([, line]) => /MultipleRenderTargets|unpackRGBAToDepth|PCFSoft/.test(line));
if (left.length) { console.error('自動では直せない書き方が残っている（つないだ後の行）\n' + left.map(([n, line]) => `${n}: ${line.trim()}`).join('\n')); process.exit(1); }
if (/ShaderChunk/.test(code)) console.error('注意：three.jsの中のシェーダー（ShaderChunk）の文面に頼る部品がある。three.jsのバージョンが変わると、置き換えが黙って効かなくなることがある。組み込んだ後の絵を、shoot.cjsの絵と見比べる');

// 公開コードを写した部品（乱数のpcg3）をつないだときは、ライセンスの全文も書き出す。文は、部品から上へたどって探す
const copied = files.map((f) => path.resolve(f)).find((f) => /\bpcg3\(/.test(fs.readFileSync(f, 'utf8')));
const licence = (() => {
  if (!copied) return '';
  for (let dir = path.dirname(copied); dir !== path.dirname(dir); dir = path.dirname(dir)) {
    const text = path.join(dir, 'LICENSE-pcg3d.txt');
    if (fs.existsSync(text)) return `/*! 乱数の関数pcg3は、pcg3dを写した物\n${fs.readFileSync(text, 'utf8').trimEnd()}\n*/\n`;
  }
  console.error(`注意：${copied}のpcg3は、公開コードpcg3d（MIT License）の写し。LICENSE-pcg3d.txtが見つからないので、ライセンスの全文を自分で添える`);
  return '';
})();

const module_ = `${licence}import * as THREE from 'three';

function build(element, again) {
  // 部品から見えるページ。大きさは置き場所の要素に合わせ、登録した処理は片付けのときに外す
  const page = globalThis, sizes = [], inbox = [], undo = [];
  // 自分のループ（starters/game.jsを使うゲームなど）も、片付けのときに止める。止めないと、消えた画面に描き続ける
  const waiting = new Set(); let gone = false;
  const requestAnimationFrame = (run) => {
    if (gone) return 0;
    const id = page.requestAnimationFrame((ms) => { waiting.delete(id); run(ms); });
    waiting.add(id);
    return id;
  };
  const cancelAnimationFrame = (id) => { waiting.delete(id); page.cancelAnimationFrame(id); };
  undo.push(() => { gone = true; waiting.forEach((id) => page.cancelAnimationFrame(id)); });
  const window = {
    requestAnimationFrame, cancelAnimationFrame,
    get innerWidth() { return Math.max(1, element.clientWidth); },
    get innerHeight() { return Math.max(1, element.clientHeight); },
    get devicePixelRatio() { return page.devicePixelRatio; },
    matchMedia: (query) => page.matchMedia(query),
    location: { reload: again },                         // GPUの都合で描画が止まり、戻ってきたとき
    parent: { postMessage() {} },
    addEventListener(type, run, options) {
      if (type === 'resize') { sizes.push(run); return; }
      if (type === 'message') { inbox.push(run); return; }
      page.addEventListener(type, run, options);
      undo.push(() => page.removeEventListener(type, run, options));
    },
  };
  const document = { body: element, createElement: (tag) => page.document.createElement(tag), getElementById: (id) => page.document.getElementById(id) };
  const IntersectionObserver = class extends page.IntersectionObserver {   // 画面に入ったかを見張る処理も、片付けのときに止める
    constructor(...args) { super(...args); undo.push(() => this.disconnect()); }
  };
  const watch = new ResizeObserver(() => { for (const run of sizes) run(); });
  watch.observe(element);
  undo.push(() => watch.disconnect());
  const clean = () => { while (undo.length) undo.pop()(); };   // 後から登録した物から順に片付ける
  const send = (data) => { for (const run of inbox) run({ source: window.parent, data }); };

  try {
${code}

  return {
    canvas: renderer.domElement,
    set: (values) => send({ type: 'demo-params', values }),
    pause: (value) => send({ type: 'demo-pause', paused: value }),
    dispose: clean,
  };
  } catch (error) { clean(); throw error; }               // WebGLが使えないときなど、途中で止まっても何も残さない
}

/** elementの中に3Dを置く。elementには、高さを付けておく。WebGL 2が使えないときは、例外で知らせる */
export function mount(element) {
  let scene, values = {}, paused = null;
  const start = () => {
    scene = build(element, () => { scene.dispose(); start(); });
    scene.set(values);
    if (paused !== null) scene.pause(paused);
  };
  start();
  return {
    get canvas() { return scene.canvas; },
    /** 部品の組み立ての「params」にある値を、変えたい物だけ渡す */
    set(next) { values = { ...values, ...next }; scene.set(next); },
    pause(value) { paused = value; scene.pause(value); },
    dispose() { scene.dispose(); },
  };
}
`;
const types = `export interface MountedScene {
  readonly canvas: HTMLCanvasElement;
  /** 組み立てのparamsにある値を、変えたい物だけ渡す */
  set(values: Record<string, number | string | boolean>): void;
  pause(value: boolean): void;
  dispose(): void;
}
/** elementの中に3Dを置く。elementには、高さを付けておく。WebGL 2が使えないときは、例外で知らせる */
export function mount(element: HTMLElement): MountedScene;
`;
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, module_);
fs.writeFileSync(out.replace(/\.m?js$/, '') + '.d.ts', types);   // TypeScriptから呼ぶための型
console.log(`${out}  ${files.length}個の部品  ${(module_.length / 1024).toFixed(0)}KB`);
