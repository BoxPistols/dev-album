// 動いているアプリのページを開き、3D表示（iframeとcanvas）を1つずつ撮る。変更前の記録と、組み込んだ後の確認に使う。
//   node shoot-page.cjs <出力先のフォルダ> [--base http://localhost:3000] [--w 1280] [--wait 4000] [--dark 1] [--reduce 1] [--nogl 1] <パス...>
// --dark   : ダークテーマ（prefers-color-schemeとlocalStorageのtheme）で開く
// --reduce : 「動きを減らす」設定で開く。デモが止まったまま、最初の1枚が描けているかを見る
// --nogl   : WebGLを使えない状態で開く。代わりの表示が出るかを見る
const { launch } = require('./browser.cjs');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2), dir = path.resolve(args.shift() || 'shots');
const o = { base: 'http://localhost:3000', w: 1280, wait: 4000, dark: 0, reduce: 0, nogl: 0 }, routes = [];
while (args.length) { const a = args.shift(); if (a.startsWith('--')) o[a.slice(2)] = args.shift(); else routes.push(a); }

// ページの本体は後から読み込まれ、3Dの多くは画面に近づいてから作られる。
// 下まで送りながら数え、同じ数が3回続いたら決まったとみなす（最長20秒）
async function settled(page, views) {
  let last = -1, same = 0;
  for (let i = 0; i < 40 && same < 3; i++) {
    await page.evaluate(() => new Promise((done) => {
      let y = 0;
      const step = () => { window.scrollTo(0, y); y += innerHeight; if (y < document.documentElement.scrollHeight + innerHeight) requestAnimationFrame(step); else done(); };
      step();
    }));
    await page.waitForTimeout(500);
    const now = await views.count();
    same = now === last && now > 0 ? same + 1 : 0;
    last = now;
  }
  return last;
}

(async () => {
  fs.mkdirSync(dir, { recursive: true });
  const browser = await launch({ args: +o.nogl ? ['--disable-gpu', '--disable-software-rasterizer', '--disable-3d-apis'] : [] });
  let bad = 0;
  for (const route of routes) {
    const page = await browser.newPage({ viewport: { width: +o.w, height: 900 }, colorScheme: +o.dark ? 'dark' : 'light', reducedMotion: +o.reduce ? 'reduce' : 'no-preference' });
    const errors = new Set();
    page.on('console', (m) => { if (m.type() === 'error' || /WebGL|shader/i.test(m.text()) && !/GPU stall/.test(m.text())) errors.add(m.text().slice(0, 400)); });
    page.on('pageerror', (e) => errors.add(e.message));
    await page.addInitScript((dark) => { try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch { /* 保存できない設定でも続ける */ } }, +o.dark);
    await page.goto(o.base + route, { waitUntil: 'load', timeout: 60000 });
    const views = page.locator('iframe, canvas');
    const count = await settled(page, views);
    let shot = 0;
    for (let i = 0; i < count; i++) {
      const view = views.nth(i), box = await view.boundingBox();
      if (!box || box.width < 80 || box.height < 80) continue;
      await view.evaluate((el) => el.scrollIntoView({ block: 'center' })).catch(() => {});   // 端に寄せると、上下に固定された帯に隠れる
      await page.waitForTimeout(+o.wait);
      await view.screenshot({ path: path.join(dir, `${route.replace(/^\//, '').replace(/\//g, '_')}-${i}.png`), timeout: 60000 }).then(() => shot++, (e) => errors.add(`${i}番目を撮れない: ${e.message.slice(0, 200)}`));
    }
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    console.log(`${route}  ${shot}枚${wide > 0 ? `  横に${wide}pxはみ出している` : ''}`);
    if (!shot) errors.add('3D表示が見つからない。パスと、サーバーが動いているかを確かめる');
    errors.forEach((e) => console.log(`  ${e}`));
    if (errors.size || wide > 0) bad++;
    await page.close();
  }
  await browser.close();
  process.exit(bad ? 1 : 0);
})();
