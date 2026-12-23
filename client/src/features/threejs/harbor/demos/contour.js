// ---- 模型：水深で塗った地形 ----
const paint = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 1 });
paint.specularIntensity = 0;               // つやの反射を消す。面の色に、白い光が足されるため
// 平らな面が受け取る光の合計を、ほぼ1にする。塗った色が、そのまま画面に出る
paint.envMapIntensity = 0.72;
sun.intensity = 2.72;
const terrain = buildTerrain(paint), pos = terrain.geometry.attributes.position;
scene.add(terrain, buildSides());
setFloor(BASE_Y);
Object.assign(view, { theta: 3.72, phi: 0.7 });
fitView(SIZE, 0, BASE_Y);

// ---- 等深線のための水深：周りの35mを平均して、砂の波の細かい揺れを消す ----
const calm = depth.map((d, i) => {
  const cx = i % N, cz = Math.floor(i / N);
  let sum = 0, count = 0;
  for (let iz = Math.max(0, cz - 4); iz <= Math.min(N - 1, cz + 4); iz++) {
    for (let ix = Math.max(0, cx - 4); ix <= Math.min(N - 1, cx + 4); ix++) {
      const near = depth[iz * N + ix];
      if (!(Math.abs(near - d) < 1.5)) continue;     // 段差の向こう側と、陸（NaN）は混ぜない
      sum += near;
      count++;
    }
  }
  return sum / count;                                // 陸は0 / 0になり、NaNのまま残る
});

// ---- 等深線：深さがlevelをまたぐ点を、マスの辺の上に求めて結ぶ（マーチングスクエア） ----
// 頂点iの、真上から見た位置
const planOf = (i) => new THREE.Vector2(across(i % N), across(Math.floor(i / N)));
function contourLines(level) {
  const points = new Map(), next = new Map();        // 辺の番号から、点の位置と、つながる辺へ
  const link = (p, q) => {
    next.set(p, [...(next.get(p) ?? []), q]);
    next.set(q, [...(next.get(q) ?? []), p]);
  };
  for (let iz = 0; iz < N - 1; iz++) for (let ix = 0; ix < N - 1; ix++) {
    const a = iz * N + ix, b = a + 1, c = a + N, d = c + 1, hits = [];
    const corners = [calm[a], calm[b], calm[c], calm[d]];
    // 四隅とも浅いか深いマスと、陸（NaN）を含むマスは飛ばす
    if (!(Math.min(...corners) < level && Math.max(...corners) >= level)) continue;
    // 奥・右・手前・左の辺。3つ目は辺の番号で、となりのマスから見ても同じ番号になる
    const edges = [[a, b, 2 * a], [b, d, 2 * b + 1], [c, d, 2 * c], [a, c, 2 * a + 1]];
    for (const [from, to, edge] of edges) {
      const v = calm[from] - level, w = calm[to] - level;
      if ((v < 0) === (w < 0)) continue;             // この辺ではまたがない
      points.set(edge, planOf(from).lerp(planOf(to), v / (v - w)));   // 深さの差の比で決める
      hits.push(edge);
    }
    if (hits.length === 2) link(hits[0], hits[1]);
    else {                                           // 4辺ともまたぐマスは、中央の深さで選ぶ
      const [far, right, near, left] = hits, middle = corners.reduce((sum, v) => sum + v) / 4;
      const sameAsA = (middle < level) === (calm[a] < level);      // 中央が、左奥のaと同じ側か
      link(far, sameAsA ? right : left);
      link(near, sameAsA ? left : right);
    }
  }
  // つながりをたどって1本の線にする。端のある線を先に、輪になった線を後に
  const lines = [], seen = new Set();
  const starts = [...next.keys()].sort((p, q) => next.get(p).length - next.get(q).length);
  for (const start of starts) {
    if (seen.has(start)) continue;
    const line = [], loop = next.get(start).length === 2;
    for (let at = start; at !== undefined; at = next.get(at).find((id) => !seen.has(id))) {
      seen.add(at);
      line.push(points.get(at));
    }
    lines.push(loop ? [...line, line[0]] : line);
  }
  return lines;
}
// 点の間隔をgapにそろえる
function evenly(line, gap) {
  const out = [line[0]];
  let ahead = gap;                                   // 次の点までの道のり
  for (let i = 1; i < line.length; i++) {
    const from = line[i - 1], to = line[i], long = from.distanceTo(to);
    for (; ahead <= long; ahead += gap) out.push(from.clone().lerp(to, ahead / long));
    ahead -= long;
  }
  const end = line.at(-1);                           // 端数が出たら、最後の点も入れる。輪の継ぎ目が閉じる
  if (out.at(-1).distanceTo(end) > gap / 10) out.push(end.clone());
  return out;
}

// ---- 線を、地形の表面に沿う帯にする ----
// 位置(x, z)の表面の高さ。描いている三角形と同じ分け方で、3つの頂点の間を補間する
function surfaceY(x, z) {
  const toCell = (at) => THREE.MathUtils.clamp((at / SIZE + 0.5) * (N - 1), 0, N - 1.001);
  const u = toCell(x), v = toCell(z), ix = Math.floor(u), iz = Math.floor(v);
  const fx = u - ix, fz = v - iz;
  const [a, b, c, d] = [0, 1, N, N + 1].map((k) => pos.getY(iz * N + ix + k));
  if (fx + fz < 1) return a + (b - a) * fx + (c - a) * fz;         // 奥の三角形（a, c, b）
  return d + (c - d) * (1 - fx) + (b - d) * (1 - fz);              // 手前の三角形（b, c, d）
}
// i番目の点から、線と直角に幅widthだけ進む向き。riseは、その間の高さの差
function crossing(line, i, width) {
  const along = line[Math.min(line.length - 1, i + 1)].clone().sub(line[Math.max(0, i - 1)]);
  const side = new THREE.Vector2(along.y, -along.x).setLength(width / 2), p = line[i];
  const rise = surfaceY(p.x + side.x, p.y + side.y) - surfaceY(p.x - side.x, p.y - side.y);
  return { side, rise };
}
function ribbon(line, width, rows, material) {
  const at = [], uv = [], index = [], last = line.length - 1;
  line.forEach((p, i) => {
    const { side, rise } = crossing(line, i, width);
    side.multiplyScalar(width / Math.hypot(width, rise));          // 急な斜面でも太さをそろえる
    for (let r = 0; r <= rows; r++) {
      const t = r / rows * 2 - 1, x = p.x + side.x * t, z = p.y + side.y * t;
      at.push(x, surfaceY(x, z) + 0.012, z);                       // 表面から、わずかに浮かせる
      uv.push(i / last, r / rows);
      const k = i * (rows + 1) + r, ahead = k + rows + 1;
      if (i < last && r < rows) index.push(k, ahead, k + 1, k + 1, ahead, ahead + 1);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  return new THREE.Mesh(geo, material);
}

// ---- 何本かに1本を太くして、水深の数字を線の上に置く ----
const boldEvery = (gap) => (gap < 3 ? 5 : 2);
const inkOf = (level) => (level < 13 ? '#10303f' : '#eaf5f7');     // 浅い所は濃く、深い所は白く
function numberMap(text, color) {
  const paper = document.createElement('canvas'), g = paper.getContext('2d');
  paper.width = 192;
  paper.height = 96;
  g.font = '700 84px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, 96, 53);
  const map = new THREE.CanvasTexture(paper);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.center.set(0.5, 0.5);
  return map;
}
const GAP = 0.04, HALF = 11, TALL = 0.44;  // 点の間隔、数字の長さの半分（点の数）、数字の高さ
const ink = { transparent: true, depthWrite: false };
const lines = new THREE.Group(), numbers = [];
scene.add(lines);
function drawContours(gap) {
  for (const { geometry, material } of lines.children) {
    geometry.dispose();
    material.map?.dispose();
    material.dispose();
  }
  lines.clear();
  numbers.length = 0;
  for (let k = 1; gap > 0 && k * gap <= MAX_DEPTH; k++) {
    const level = k * gap, bold = k % boldEvery(gap) === 0, color = inkOf(level);
    const stroke = new THREE.MeshBasicMaterial({ ...ink, color, opacity: bold ? 0.95 : 0.6 });
    for (const line of contourLines(level).map((raw) => evenly(raw, GAP))) {
      const parts = [];
      let from = 0;
      // 数字は、線がまっすぐで、地形の平らな所に置く。80点の範囲から選び、次は120点先から探す
      const fit = (i) => line[i - HALF].distanceTo(line[i + HALF])
        - Math.abs(crossing(line, i, TALL).rise);
      for (let at = HALF; bold && at + HALF < line.length; at += 120) {
        const end = Math.min(at + 80, line.length - HALF);
        for (let i = at; i < end; i++) if (fit(i) > fit(at)) at = i;
        if (fit(at) < 1.6 * HALF * GAP) continue;                  // 合う所が無ければ置かない
        const place = line.slice(at - HALF, at + HALF + 1), map = numberMap(level, color);
        lines.add(ribbon(place, TALL, 4, new THREE.MeshBasicMaterial({ ...ink, map })));
        numbers.push({ map, along: place[2 * HALF].clone().sub(place[0]) });
        parts.push(line.slice(from, at - HALF + 1));
        from = at + HALF;
      }
      parts.push(line.slice(from));
      for (const part of parts.filter((points) => points.length > 1)) {
        lines.add(ribbon(part, bold ? 0.07 : 0.035, 1, stroke));
      }
    }
  }
}
// 数字が逆さに見える向きへ回ったら、画像を半回転させる
onFrame.push(() => {
  for (const { map, along } of numbers) {
    const toRight = along.x * Math.cos(view.theta) - along.y * Math.sin(view.theta);
    map.rotation = toRight < 0 ? Math.PI : 0;
  }
});

// ---- 凡例：3Dの外にHTMLで置く。色は、地形と同じ関数で決める ----
const legend = document.createElement('div');
legend.style.cssText = `position:fixed;left:12px;bottom:12px;width:216px;padding:8px 14px 6px;
  background:rgba(255,255,255,.88);border-radius:8px;color:#22333b;
  font:12px/1.6 system-ui,sans-serif`;
document.body.append(legend);
function drawLegend(step, gap) {
  const at = (d) => `${d / MAX_DEPTH * 100}%`, c = new THREE.Color(), every = gap || 5;
  let bands = '', marks = '';
  for (let d = 0; d < MAX_DEPTH; d += step || 0.5) {
    const color = colorOfDepth(d, c, step).getStyle();
    bands += `, ${color} ${at(d)}${step ? ` ${at(d + step)}` : ''}`;
  }
  for (let k = 0; k * every <= MAX_DEPTH; k++) {
    const d = k * every, bold = gap === 0 || k % boldEvery(gap) === 0;
    const place = `position:absolute;left:${at(d)};`;
    const line = `height:14px;border-left:${bold ? 2 : 1}px solid ${inkOf(d)}`;
    if (gap && k) marks += `<i style="${place}${line}"></i>`;
    if (bold) marks += `<b style="${place}top:15px;transform:translateX(-50%)">${d}</b>`;
  }
  legend.innerHTML = `水深（m）${gap ? `・等深線${gap}mごと` : ''}`
    + `<div style="position:relative;height:34px;margin-top:2px">${marks}`
    + `<div style="height:14px;background:linear-gradient(90deg${bands})"></div></div>`;
}

const params = { step: 2, contour: 2 }, shown = {};
listen(params, ({ step, contour }) => {
  if (step !== shown.step) paintByDepth(terrain.geometry, step);
  if (contour !== shown.contour) drawContours(contour);
  drawLegend(step, contour);
  Object.assign(shown, { step, contour });
});
