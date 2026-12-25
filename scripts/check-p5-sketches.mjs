// p5.jsマニュアルのスケッチを実ブラウザで走らせて検査する。
//
// 型検査とビルドは「スケッチが文字列として正しい」ことしか見ない。描画時に落ちるスケッチは
// ページ上で赤いエラー表示になるだけで、どのテストも気づかない。ここでは教材ページから
//スケッチを取り出し、プレビューと同じHTMLで実際に数フレーム回して、エラーが出ないことを確かめる。
//
// 使い方:
//   pnpm check:p5                      全スケッチを検査
//   pnpm check:p5 basics/FirstSketch   パスに一致するファイルだけ検査
//   pnpm check:p5 --shots=<dir>        各スケッチのスクリーンショットを <dir> に保存
//   CHROMIUM_PATH=/path/to/chrome pnpm check:p5   既定のブラウザが無い環境
//   pnpm check:p5 --jobs=1             並べて走らせる本数（既定は4）。重いスケッチの調査は1にする
//   pnpm check:p5 --fake-media         カメラ・マイクを擬似デバイスで許可して走らせる
//   pnpm check:p5 --shard=1/2          全スケッチを2組に分けた1組目だけ検査（CIで並べて走らせる用）
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import { buildP5PreviewHtml } from '../client/src/lib/preview.ts';
import { P5_PAGES_DIR, extractSketches, listPageFiles } from './lib/p5-sketches.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const PAGES_DIR = P5_PAGES_DIR;
const VENDOR_DIR = path.join(ROOT, 'client/public/vendor');

const args = process.argv.slice(2);
const shotsDir = args.find((a) => a.startsWith('--shots='))?.slice('--shots='.length);
const fakeMedia = args.includes('--fake-media');
const jobs = Math.max(1, Number(args.find((a) => a.startsWith('--jobs='))?.slice('--jobs='.length)) || 4);
const filters = args.filter((a) => !a.startsWith('--'));

// --shard=N/M。形が違うときは黙って全件にせず止める（CIで検査が減ったことに気づけなくなる）
// 値が空（--shard=）や=なし（--shard）も、指定したつもりの誤りとして同じく止める
const shardFlag = args.find((a) => a === '--shard' || a.startsWith('--shard='));
const shardArg = shardFlag?.slice('--shard='.length);
const shard = shardArg ? shardArg.match(/^(\d+)\/(\d+)$/)?.slice(1).map(Number) : null;
if (shardFlag !== undefined && !(shard && shard[1] >= 1 && shard[0] >= 1 && shard[0] <= shard[1])) {
  console.error(`--shardの指定が不正です: ${shardFlag}（例: --shard=1/2）`);
  process.exit(1);
}

const files = listPageFiles(PAGES_DIR).filter(
  (f) => filters.length === 0 || filters.some((x) => f.includes(x)),
);

const allTargets = [];
for (const file of files) {
  const src = fs.readFileSync(file, 'utf8');
  for (const sketch of extractSketches(src)) {
    allTargets.push({ file: path.relative(PAGES_DIR, file), ...sketch });
  }
}

// 重いスケッチは同じ章に固まるので、前半・後半で切らずに1件おきに振り分ける
const targets = shard
  ? allTargets.filter((_, i) => i % shard[1] === shard[0] - 1)
  : allTargets;

if (targets.length === 0) {
  console.error('検査対象のスケッチが0件です');
  process.exit(1);
}

// プレビューは /vendor/ を同一オリジンから読むので、同じ配置で配る
const pagesByPath = new Map();
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/vendor/')) {
    const file = path.join(VENDOR_DIR, path.basename(url.pathname));
    if (fs.existsSync(file)) {
      res.writeHead(200, { 'content-type': 'text/javascript' });
      fs.createReadStream(file).pipe(res);
      return;
    }
  }
  const html = pagesByPath.get(url.pathname);
  if (html) {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html);
    return;
  }
  res.writeHead(404);
  res.end();
});
await new Promise((resolve) => server.listen(0, resolve));
const origin = `http://localhost:${server.address().port}`;

// 既定のブラウザが入っていない環境ではCHROMIUM_PATHで実行ファイルを指す
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    ...(fakeMedia ? ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] : []),
  ],
});
const context = await browser.newContext({
  viewport: { width: 720, height: 520 },
  permissions: fakeMedia ? ['camera', 'microphone'] : [],
});
if (shotsDir) fs.mkdirSync(shotsDir, { recursive: true });

const failures = [];

async function check(target, index) {
  const id = `/s${index}`;
  pagesByPath.set(id, buildP5PreviewHtml(target.code, true));
  const label = `${target.file}:${target.line}`;
  const hasBlanks = /\b___\b/.test(target.code);
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(e.message));
  try {
    // GPUの無いCIでは、並んで走る重いシェーダーをCPUで描く間、次のページが開き終わるまでに既定の30秒を超えることがある
    await page.goto(origin + id, { waitUntil: 'load', timeout: 90_000 });
    // 操作で始まるスケッチ（クリックで音を出す等）もあるので、中央を1回押して少し動かす
    await page.waitForTimeout(700);
    await page.mouse.move(300, 200);
    await page.mouse.move(380, 260, { steps: 5 });
    await page.mouse.click(360, 240);
    for (const b of await page.locator('main button').all()) await b.click().catch(() => {});
    await page.keyboard.press('ArrowRight');
    // マウスが枠の外へ出た状態も通す（mouseXを使う計算が、枠の外の値で固まらないか）
    await page.evaluate(() => {
      document.documentElement.dispatchEvent(
        new MouseEvent('mouseleave', { clientX: window.innerWidth - 1, clientY: window.innerHeight / 2 }),
      );
    });
    await page.waitForTimeout(900);
    const state = await page.evaluate(() => ({
      error: document.getElementById('__error').style.display === 'block'
        ? document.getElementById('__error').textContent
        : '',
      hasCanvas: document.querySelector('canvas') !== null,
      frames: typeof frameCount === 'number' ? frameCount : -1,
    }));
    const problems = [];
    if (!hasBlanks) {
      if (state.error) problems.push(state.error);
      if (!state.hasCanvas) problems.push('canvasが作られていない');
      for (const e of consoleErrors) if (!state.error.includes(e)) problems.push(e);
    }
    if (shotsDir) {
      const name = `${String(index).padStart(3, '0')}-${target.file.replace(/[\\/]/g, '_').replace('.tsx', '')}-L${target.line}.png`;
      await page.screenshot({ path: path.join(shotsDir, name) });
    }
    if (problems.length > 0) {
      failures.push({ label, problems });
      console.log(`NG  ${label}\n    ${problems.join('\n    ')}`);
    } else {
      console.log(`ok  ${label}${hasBlanks ? '（空欄あり: 実行時エラーは検査しない）' : ` (${state.frames} frames)`}`);
    }
  } catch (e) {
    failures.push({ label, problems: [String(e)] });
    console.log(`NG  ${label}\n    ${e}`);
  } finally {
    await page.close();
    pagesByPath.delete(id);
  }
}

// 数本ずつ並べて走らせる。1本ずつだと全件に数分かかる
const queue = targets.map((target, i) => ({ target, index: i + 1 }));
await Promise.all(
  Array.from({ length: Math.min(jobs, queue.length) }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      await check(next.target, next.index);
    }
  }),
);

await browser.close();
server.close();

const scope = shard ? `（全${allTargets.length}件のうち${shard[0]}/${shard[1]}組目）` : '';
console.log(`\n${targets.length} 件中 ${targets.length - failures.length} 件が正常${scope}`);
process.exit(failures.length > 0 ? 1 : 0);
