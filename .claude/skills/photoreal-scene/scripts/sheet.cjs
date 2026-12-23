// 画像を並べて1枚の一覧にする。変更の前後や、値を変えた結果を見比べるのに使う。
//   node sheet.cjs <出力.png> <列の数> <1枚の幅px> <画像...>
const { launch } = require('./browser.cjs');
const fs = require('fs');
const path = require('path');

const [out, columns, width, ...files] = process.argv.slice(2);
(async () => {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: columns * (+width + 8) + 8, height: 600 } });
  const cells = files.map((f) => `<figure><img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}"><figcaption>${path.basename(path.dirname(path.resolve(f)))}/${path.basename(f, '.png')}</figcaption></figure>`).join('');
  await page.setContent(`<style>body{margin:4px;background:#222;color:#fff;font:12px sans-serif;display:grid;grid-template-columns:repeat(${+columns},${+width}px);gap:8px}figure{margin:0}img{width:100%;display:block}figcaption{padding:2px}</style>${cells}`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  await page.screenshot({ path: out, fullPage: true });
  await browser.close();
})();
