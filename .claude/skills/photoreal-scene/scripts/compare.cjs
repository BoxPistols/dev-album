// 2枚の画像を比べる。リファクタリングで絵が変わっていないか、どこがどれだけ変わったかを数で確かめる。
//   node compare.cjs <前.png> <後.png> [差を白く写した出力.png]
// 平均の差・最大の差・差が2を超えた画素の割合・孤立した明るい点の数（前と後）を出す。同じ絵なら終了コード0、違えば1
const { launch } = require('./browser.cjs');
const fs = require('fs');

const [before, after, out] = process.argv.slice(2);
(async () => {
  const browser = await launch(), page = await browser.newPage();
  const url = (f) => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
  const r = await page.evaluate(async ([a, b]) => {
    const load = async (src) => {
      const img = new Image(); img.src = src; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      return g.getImageData(0, 0, c.width, c.height);
    };
    // 周りの8画素より大きく明るい点。鏡のような反射の計算で出やすく、動かすとちらつく
    const sparks = ({ data, width, height }) => {
      const at = (x, y) => { const i = (y * width + x) * 4; return data[i] * 0.21 + data[i + 1] * 0.72 + data[i + 2] * 0.07; };
      let n = 0;
      for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
        const v = at(x, y); if (v < 120) continue;
        let near = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j) near = Math.max(near, at(x + i, y + j));
        if (v > near + 70) n++;
      }
      return n;
    };
    const p = await load(a), q = await load(b);
    if (p.width !== q.width || p.height !== q.height) return { size: [p.width, p.height, q.width, q.height] };
    const c = document.createElement('canvas'); c.width = p.width; c.height = p.height;
    const g = c.getContext('2d'), d = g.createImageData(p.width, p.height);
    let sum = 0, max = 0, over = 0;
    for (let i = 0; i < p.data.length; i += 4) {
      const m = Math.max(Math.abs(p.data[i] - q.data[i]), Math.abs(p.data[i + 1] - q.data[i + 1]), Math.abs(p.data[i + 2] - q.data[i + 2]));
      sum += m; max = Math.max(max, m); if (m > 2) over++;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.min(255, m * 4); d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    const n = p.width * p.height;
    return { mean: +(sum / n).toFixed(3), max, over: +(over / n * 100).toFixed(2), sparks: [sparks(p), sparks(q)], image: c.toDataURL('image/png') };
  }, [url(before), url(after)]);
  await browser.close();
  if (r.size) { console.log('大きさが違う:', r.size.join(' ')); process.exit(1); }
  console.log(`平均の差 ${r.mean}（255段階） 最大の差 ${r.max} 差が2を超えた画素 ${r.over}% 孤立した明るい点 ${r.sparks[0]}→${r.sparks[1]}`);
  if (out) fs.writeFileSync(out, Buffer.from(r.image.split(',')[1], 'base64'));
  process.exit(r.over > 0 ? 1 : 0);
})();
