// 素のThree.jsの部品を順につなげて実ブラウザで描き、画像とエラーを返す。
//   node shoot.cjs <出力.png> [--w 960] [--h 480] [--dpr 1] [--frames 3] [--t 20] [--dt 0.0333] [--seed 1] [--opt '{"sun":20}'] [--do '操作'] [--full 1] [--fps 1] [--timeout 90] <部品.js...>
// --frames : 描く枚数。ここまで描いたら止めて撮る。--tは始まりの時刻（秒）、--dtは1枚で進める秒数、--seedは乱数の種
//          sea/stage.jsを使う場面は、始まりの時刻を自分で決めているので--tが効かない。先の時刻を見たいときは--dt 0.1と--framesで進める
// --opt  : デモに渡す値。デモ側はpostMessageの{ type: 'demo-params', values }か、window.__optで受け取る
// --do   : 撮る前に、本物の操作を順に行う。「;」で区切る。操作の後に、もう一度--framesの枚数だけ描く
//          例 'drag 200 -80; wheel -300; key ArrowLeft 3; click 400 200; size 600 400'（dragは画面の中央から引きずる量）
// --full : 1にすると、軽量モードの判定（const LIGHT = …;）をfalseに書き換えて、通常の品質で描く。1枚に時間がかかる
// --fps  : 1にすると、時刻を固定せずに動かし、1秒に描けた枚数とGPUの名前も出す。GPUのある計算機では、画面を開いて測る
// 時刻・枚数・乱数の並びを固定してあるので、同じ引数なら同じ絵になる。変更の前後を画素で比べられる
const fs = require('fs');
const path = require('path');
const { launch } = require('./browser.cjs');

const args = process.argv.slice(2), out = path.resolve(args.shift() || 'shot.png');
const o = { w: 960, h: 480, dpr: 1, frames: 3, t: 20, dt: 1 / 30, seed: 1, opt: '{}', do: '', timeout: 90, full: 0, fps: 0, three: '' }, files = [];
while (args.length) { const a = args.shift(); if (a.startsWith('--')) o[a.slice(2)] = args.shift(); else files.push(a); }
if (!files.length) { console.error('描く部品（.js）を1つ以上指定する'); process.exit(2); }

// three.jsのUMDは、スキルに同梱したもの（部品と合わせて確かめた物）か、リポジトリに置いてあるものを使う。--threeで差し替えられる
const findThree = () => {
  const own = path.join(__dirname, '../assets'), kept = fs.existsSync(own) && fs.readdirSync(own).find((f) => /^three-[\d.]+\.min\.js$/.test(f));
  if (kept) return path.join(own, kept);
  for (let dir = process.cwd(); ; dir = path.dirname(dir)) {
    const vendor = path.join(dir, 'client/public/vendor'), hit = fs.existsSync(vendor) && fs.readdirSync(vendor).find((f) => /^three-[\d.]+\.min\.js$/.test(f));
    if (hit) return path.join(vendor, hit);
    if (dir === path.dirname(dir)) { console.error('three.jsのUMDが見つからない。--three <ファイル>で指定する'); process.exit(2); }
  }
};
const three = o.three ? path.resolve(o.three) : findThree();
let code = files.map((f) => fs.readFileSync(path.resolve(f), 'utf8')).join('\n');
// 時刻を1枚ごとに決めて進めるので、重いときに画素を減らす処理（sea/stage.jsのkeepSmooth）が、45枚目で誤って働く。撮影では止める
if (!+o.fps) code = code.replace(/function keepSmooth\(dt\) \{/, '$& return;');
if (+o.full) code = code.replace(/const LIGHT = .*;/, 'const LIGHT = false;');
const html = `<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><style>*{margin:0}body{background:#111;overflow:hidden}canvas{display:block}</style></head><body><script src="/three.js"></script><script>
window.__opt = ${o.opt}; window.__frames = 0;
{ let seed = ${Math.max(1, +o.seed)}; Math.random = () => (seed = (seed * 48271) % 2147483647) / 2147483647; }
${+o.fps ? `{ const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf((ms) => { cb(ms); window.__frames++; }); }` : `{
  // 決めた枚数で止める。止めないと、撮る瞬間までに何枚進んだかで、絵が変わる
  const raf = window.requestAnimationFrame.bind(window), start = ${+o.t} * 1000;
  let limit = ${+o.frames}, queue = [], asked = false, id = 0;
  const now = () => start + window.__frames * ${+o.dt * 1000};
  const ask = () => { if (!asked && queue.length && window.__frames < limit) { asked = true; raf(tick); } };
  const tick = () => {
    asked = false;
    const list = queue, ms = now(); queue = [];
    try { for (const { cb } of list) cb(ms); } finally { window.__frames++; ask(); }
  };
  window.requestAnimationFrame = (cb) => { queue.push({ id: ++id, cb }); ask(); return id; };
  window.cancelAnimationFrame = (gone) => { queue = queue.filter((q) => q.id !== gone); };
  window.__more = (n) => { limit += n; ask(); };
  const day = Date.UTC(2026, 0, 1); performance.now = now; Date.now = () => day + now();   // THREE.Clockなど、時計を読むコードもそろえる
}`}
window.addEventListener('error', (e) => { console.error(e.message + ' （' + e.lineno + '行）'); const at = window.__frames; setTimeout(() => { window.__dead = window.__frames === at; }, 3000); });
</script><script>
${code.replace(/<\/script/gi, '<\\/script')}
;window.postMessage({ type: 'demo-params', values: window.__opt }, '*');
</script></body></html>`;

(async () => {
  const began = Date.now(), seen = new Set(); let bad = 0;
  const say = (kind, text) => { if (/GPU stall|deprecated with r150/.test(text) || seen.has(text)) return; seen.add(text); if (kind === 'error') bad++; console.log(`[${kind}] ${text.slice(0, 3000)}`); };
  const headed = +o.fps > 0 && (process.platform !== 'linux' || Boolean(process.env.DISPLAY));   // 画面を開かないと、GPUを使わないことがある
  const browser = await launch({ headless: !headed });
  const page = await browser.newPage({ viewport: { width: +o.w, height: +o.h }, deviceScaleFactor: +o.dpr });
  page.on('console', (m) => say(m.type(), m.text()));
  page.on('pageerror', (e) => say('error', e.message));
  await page.route('http://scene.local/**', (r) => new URL(r.request().url()).pathname === '/three.js'
    ? r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three, 'utf8') })
    : r.fulfill({ contentType: 'text/html', body: html }));
  // 読み込みの途中で、最初の画像を作る計算が走る。重い場面ではここが長いので、待ち時間をそろえる
  await page.goto('http://scene.local/', { timeout: +o.timeout * 1000 });
  // エラーで止まって先へ進まないときは、時間切れまで待たずに終わる
  const drawn = (n) => page.waitForFunction((k) => window.__frames >= k || window.__dead, n, { timeout: +o.timeout * 1000, polling: 100 })
    .catch(async () => { bad++; console.log('時間切れ。描けた枚数:', await page.evaluate(() => window.__frames).catch(() => '不明')); });
  await drawn(+o.frames);
  const steps = o.do.split(';').map((line) => line.trim().split(/\s+/)).filter(([name]) => name);
  for (const [name, a, b] of steps) {
    const [x, y] = [o.w / 2, o.h / 2];
    if (name === 'drag') { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + +a, y + +b, { steps: 4 }); await page.mouse.up(); }
    else if (name === 'wheel') { await page.mouse.move(x, y); await page.mouse.wheel(0, +a); }
    else if (name === 'click') await page.mouse.click(+a, +b);
    else if (name === 'key') { await page.evaluate(() => document.querySelector('canvas')?.focus()); for (let i = 0; i < +(b || 1); i++) await page.keyboard.press(a); }
    else if (name === 'size') await page.setViewportSize({ width: +a, height: +b });
    else { console.error(`知らない操作: ${name}`); process.exit(2); }
  }
  if (steps.length) { await page.waitForTimeout(100); await page.evaluate((n) => window.__more(n), +o.frames); await drawn(+o.frames * 2); }
  if (+o.fps) {
    const r = await page.evaluate(async (seconds) => {
      const gl = document.createElement('canvas').getContext('webgl2'), ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
      const from = window.__frames, began = performance.now();
      await new Promise((done) => setTimeout(done, seconds * 1000));
      return { fps: (window.__frames - from) / (performance.now() - began) * 1000, gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '不明' };
    }, 3);
    console.log(`1秒に${r.fps.toFixed(1)}枚  GPU: ${r.gpu}${/SwiftShader|llvmpipe/i.test(r.gpu) ? '（CPUで描いているので、実機の目安にはならない）' : ''}`);
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await page.screenshot({ path: out, timeout: 60000 });
  const info = await page.evaluate(() => window.__info || null).catch(() => null);   // デモや測定のコードがwindow.__infoに入れた値
  if (info) console.log('info', JSON.stringify(info));
  console.log(`${out}  ${((Date.now() - began) / 1000).toFixed(1)}秒${bad ? `  エラー${bad}件` : ''}`);
  await browser.close();
  process.exit(bad ? 1 : 0);
})();
