// ---- 機体：断面をつないで胴体を、翼型を並べて翼を作る。機首は+z、上は+y、左の翼は+x、単位はm ----
const plane = new THREE.Group();
scene.add(plane);
// 表の値を、なめらかな曲線でつないで読む。表の1列目が位置で、2列目からが、そこでの値
function curve(table) {
  const row = (i) => table[Math.min(Math.max(i, 0), table.length - 1)];
  return (x) => {
    let i = 0;
    while (i < table.length - 2 && x > table[i + 1][0]) i++;
    const [before, from, to, after] = [row(i - 1), row(i), row(i + 1), row(i + 2)];
    const t = clamp01((x - from[0]) / (to[0] - from[0]));
    return from.slice(1).map((b, k) => {
      const [a, c, d] = [before[k + 1], to[k + 1], after[k + 1]];
      return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
    });
  };
}

// ---- 塗装：地の白に、流れる帯と番号を描く。継ぎ目と鋲は、色と凹凸の両方に描く ----
const TEAL = '#0b7f86';
const NAVY = '#12283f';
const WHITE = '#eef0ee';
// 継ぎ目の線と、その両側に並ぶ鋲。reliefなら、凹凸の画像（灰色が平ら、暗い所がへこみ）として描く
function seams(g, w, h, relief, across, along, [from, to] = [0, 1]) {
  g.strokeStyle = relief ? '#303030' : 'rgba(20,24,28,0.44)';
  g.lineWidth = relief ? 3 : 1.6;
  g.beginPath();
  for (const x of across) {
    g.moveTo(x * w, 0);
    g.lineTo(x * w, h);
  }
  for (const y of along) {
    g.moveTo(from * w, y * h);
    g.lineTo(to * w, y * h);
  }
  g.stroke();
  g.fillStyle = relief ? '#a8a8a8' : 'rgba(40,46,52,0.22)';
  const rivet = (x, y) => {
    g.beginPath();
    g.arc(x, y, relief ? 2.2 : 1.5, 0, 7);
    g.fill();
  };
  for (const side of [-7, 7]) {
    for (const x of across) for (let y = 6; y < h; y += 13) rivet(x * w + side, y);
    for (const y of along) for (let x = from * w + 6; x < to * w; x += 13) rivet(x, y * h + side);
  }
}
// 胴体の画像。横が機首から尾部まで、縦が胴体を1周（真下 → 左 → 真上 → 右 → 真下）
const FRAMES = [0.035, 0.115, 0.2, 0.3, 0.405, 0.5, 0.59, 0.67, 0.75, 0.83, 0.905]; // 継ぎ目の位置
function bodyArt(g, w, h, relief) {
  g.fillStyle = relief ? '#808080' : WHITE;
  g.fillRect(0, 0, w, h);
  if (!relief) {
    // 下側の帯。左と右に、上下を裏返して1回ずつ描く
    for (const flip of [1, -1]) {
      g.save();
      g.translate(0, flip < 0 ? h : 0);
      g.scale(1, flip);
      for (const [color, offset] of [[NAVY, 0.022], [WHITE, 0.011], [TEAL, 0]]) {
        const y = (v) => h * (v + offset);
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, y(0.235));
        g.bezierCurveTo(w * 0.25, y(0.2), w * 0.45, y(0.17), w * 0.62, y(0.25));
        g.bezierCurveTo(w * 0.78, y(0.33), w * 0.9, y(0.42), w, y(0.47));
        g.lineTo(w, 0);
        g.fill();
      }
      g.restore();
    }
    // 機首の上の、つや消しの黒。操縦する人の目に、反射した光が入らないようにする
    g.fillStyle = '#17191b';
    g.beginPath();
    g.moveTo(w * 0.09, h * 0.44);
    g.lineTo(w * 0.36, h * 0.455);
    g.lineTo(w * 0.36, h * 0.545);
    g.lineTo(w * 0.09, h * 0.56);
    g.fill();
    // 番号。縦が胴体を回る向きなので、左の面と右の面では、文字の向きを逆にする
    g.fillStyle = NAVY;
    g.font = `italic 700 ${h * 0.105}px "Helvetica Neue", Arial, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const [y, sx, sy] of [[0.385, -0.62, -1], [0.615, 0.62, 1]]) {
      g.save();
      g.translate(w * 0.7, h * y);
      g.scale(sx, sy);
      g.fillText('DA-07', 0, 0);
      g.restore();
    }
  }
  seams(g, w, h, relief, FRAMES, [0.13, 0.3, 0.7, 0.87], [0.115, 0.96]);
}
// 翼の画像。横が付け根から先まで、縦が翼の後ろ（下の面）→ 前 → 後ろ（上の面）
function wingArt(g, w, h, relief) {
  g.fillStyle = relief ? '#808080' : WHITE;
  g.fillRect(0, 0, w, h);
  if (!relief) {
    g.fillStyle = NAVY;
    g.fillRect(w * 0.79, 0, w * 0.012, h);
    g.fillStyle = TEAL;
    g.fillRect(w * 0.815, 0, w * 0.185, h);
    g.fillStyle = '#26292c';
    g.fillRect(w * 0.075, h * 0.62, w * 0.055, h * 0.35); // 足を掛けてよい所の、すべり止め
  }
  seams(g, w, h, relief, [0.14, 0.27, 0.4, 0.53, 0.66, 0.78, 0.9], [0.3, 0.42, 0.58, 0.7]);
  seams(g, w, h, relief, [], [0.125, 0.875], [0.14, 0.53]); // 下げ翼の線
}
const painted = (w, h, art, bumpScale) =>
  glossy({
    map: canvasTexture(w, h, (g, a, b) => art(g, a, b, false)),
    bumpMap: canvasTexture(w, h, (g, a, b) => art(g, a, b, true), {
      colorSpace: THREE.NoColorSpace,
    }),
    bumpScale,
    roughness: 0.34,
    clearcoat: 0.9,
    clearcoatRoughness: 0.06,
  });
const bodyPaint = painted(2048, 1024, bodyArt, 1.2);
const wingPaint = painted(2048, 512, wingArt, 1.2);
const whitePaint = glossy({ color: 0xe2e5e2, roughness: 0.34, clearcoat: 0.9 });
const tealPaint = glossy({ color: 0x0b7f86, roughness: 0.34 });
const polished = matte(0xd6d9dc, 0.12, 1);
const steel = matte(0x9aa0a5, 0.35, 1);
const burnt = matte(0x2e2722, 0.55, 0.85);
const black = matte(0x0c0d0f, 0.55);

// ---- 胴体：機首からの位置ごとに、幅・上の高さ・下の深さ・角ばり具合を決め、輪切りをつなぐ ----
const NOSE = 3.25;
const TAIL = -4.35;
const bodyShape = curve([
  // z, 幅の半分, 上, 下, 角ばり具合
  [-4.35, 0.035, 0.3, 0.16, 2],
  [-3.9, 0.085, 0.36, 0.06, 2],
  [-3.0, 0.2, 0.46, -0.16, 2.1],
  [-2.0, 0.34, 0.56, -0.4, 2.25],
  [-1.0, 0.46, 0.66, -0.6, 2.4],
  [0.0, 0.54, 0.7, -0.72, 2.5],
  [1.0, 0.585, 0.7, -0.75, 2.4],
  [1.9, 0.62, 0.67, -0.72, 2.2],
  [2.6, 0.645, 0.66, -0.68, 2.05],
  [3.05, 0.62, 0.63, -0.64, 2],
  [3.25, 0.56, 0.57, -0.58, 2],
]);
// 輪切りの縁の1点。turnは、真下が0、左(+x)が0.25、真上が0.5、右が0.75
function bodyPoint(z, turn) {
  const [half, top, bottom, square] = bodyShape(z);
  const a = turn * Math.PI * 2;
  // 角ばり具合が2なら、ただの楕円。大きいほど、四角に近づく
  const push = (v) => Math.sign(v) * Math.abs(v) ** (2 / square);
  const x = half * push(Math.sin(a));
  const y = (top + bottom) / 2 - ((top - bottom) / 2) * push(Math.cos(a));
  return [x, y, z];
}
// 操縦席の穴。風防の、幅の半分と高さに合わせる
const COCKPIT = [1.12, -1.2]; // 穴の、前の端と後ろの端
const canopyShape = curve([
  [-1.75, 0.02, 0.0],
  [-1.45, 0.17, 0.12],
  [-0.9, 0.335, 0.33],
  [-0.2, 0.425, 0.5],
  [0.45, 0.445, 0.5],
  [0.95, 0.42, 0.33],
  [1.3, 0.34, 0.1],
  [1.42, 0.28, 0.0],
]);
const inCockpit = ([x, y, z]) =>
  z < COCKPIT[0] && z > COCKPIT[1] && y > 0.2 && Math.abs(x) < canopyShape(z)[0] - 0.015;
const along = (u) => lerp(NOSE, TAIL, u);
const skin = surface(
  200,
  96,
  (u, v) => [...bodyPoint(along(u), 1 - v), u, 1 - v], // vを逆に進めて、面の表を外へ向ける
  (u, v) => inCockpit(bodyPoint(along(u), 1 - v)), // trueを返した所は、面を張らない
);
addTo(plane, skin, bodyPaint);

// ---- 機首：星形に並んだシリンダーと、それを囲む覆い ----
// 覆いの前の縁。外から内へ、丸く折り返す
const lip = surface(12, 72, (u, v) => {
  const a = u * Math.PI;
  const t = v * Math.PI * 2;
  const r = 0.508 + 0.052 * Math.cos(a);
  return [Math.sin(t) * r, -0.005 - Math.cos(t) * (r + 0.015), NOSE + 0.1 * Math.sin(a)];
});
const inner = surface(1, 48, (u, v) => {
  const t = v * Math.PI * 2;
  return [Math.sin(t) * 0.436, -0.005 - Math.cos(t) * 0.446, NOSE - u * 0.7];
});
addTo(plane, lip, polished);
addTo(plane, inner, black);
addTo(plane, new THREE.CircleGeometry(0.45, 48), black, 0, 0, NOSE - 0.42);
addTo(plane, new THREE.SphereGeometry(0.2, 32, 16).scale(1, 1, 0.55), steel, 0, 0, NOSE - 0.16);
// シリンダー。冷やすためのひだを、太さを交互に変えて表す
const fins = Array.from({ length: 41 }, (_, i) => {
  const r = 0.062 + (i % 2) * 0.022 - Math.max(0, i - 30) * 0.002;
  return new THREE.Vector2(i === 0 || i === 40 ? 0 : r, i * 0.0056);
});
const finned = new THREE.LatheGeometry(fins, 20);
const pushrod = new THREE.CylinderGeometry(0.009, 0.009, 0.2, 8);
for (let i = 0; i < 9; i++) {
  const a = (i / 9) * Math.PI * 2;
  const b = a + 0.09;
  addTo(plane, finned, steel, Math.sin(a) * 0.18, Math.cos(a) * 0.18, NOSE - 0.2).rotation.z = -a;
  addTo(plane, pushrod, polished, Math.sin(b) * 0.27, Math.cos(b) * 0.27, NOSE - 0.1).rotation.z = -a;
}
// 点を通る、なめらかな管
const tube = (points, segments, radius) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), segments, radius, 10);
burnt.side = THREE.DoubleSide;
for (const s of [-1, 1]) {
  // 排気管
  const path = [V(s * 0.4, -0.42, 2.35), V(s * 0.52, -0.56, 2.15), V(s * 0.56, -0.62, 1.85), V(s * 0.57, -0.64, 1.62)];
  addTo(plane, tube(path, 24, 0.055), burnt);
}

// ---- プロペラ：付け根ほど立てた羽根3枚。回っている間は、薄い円盤に置き換える ----
const PROP_R = 1.18;
const propeller = new THREE.Group();
propeller.position.set(0, 0, NOSE + 0.12);
plane.add(propeller);
const spinnerLine = Array.from({ length: 33 }, (_, i) => {
  const t = i / 32;
  return new THREE.Vector2(0.215 * Math.sqrt(1 - t ** 1.75), t * 0.56);
});
addTo(propeller, new THREE.LatheGeometry(spinnerLine, 48).rotateX(Math.PI / 2), tealPaint, 0, 0, -0.02);
const bladePaint = glossy({
  map: canvasTexture(64, 256, (g, w, h) => {
    g.fillStyle = '#1b1d20';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8b92a'; // 先の黄色い帯。回っているときに、端がどこかを見せる
    g.fillRect(0, 0, w, h * 0.09);
  }),
  roughness: 0.45,
  clearcoat: 0.3,
});
const blade = surface(24, 40, (u, v) => {
  const r = lerp(0.16, PROP_R, v);
  const tip = Math.sqrt(Math.max(1 - Math.max(0, (v - 0.72) / 0.28) ** 2.4, 0)); // 先を丸める
  const chord = 0.17 * tip * (0.62 + 0.38 * Math.sin(Math.min(v * 2.4, 1.571)));
  const a = u * Math.PI * 2;
  const x = 0.5 * Math.cos(a) * chord;
  const y = 0.5 * Math.sin(a) * chord * lerp(0.42, 0.09, v ** 0.6);
  const twist = Math.atan2(0.42, r) + 0.06; // 付け根ほど遅く回るので、角度を立てる
  const [c, s] = [Math.cos(twist), Math.sin(twist)];
  return [x * c - y * s, r, x * s + y * c, 0.5, v];
});
const blades = new THREE.Group();
propeller.add(blades);
for (let i = 0; i < 3; i++) addTo(blades, blade, bladePaint).rotation.z = (i * Math.PI * 2) / 3;
// 回っている羽根の代わりに描く円盤。その半径で羽根が占める割合だけ、向こうを隠す
const blurDisc = new THREE.Mesh(
  new THREE.RingGeometry(0.2, PROP_R, 96, 8),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTurn: { value: 0 },
      uAlpha: { value: 1 },
      uSunColor: seaUniforms.uSunColor,
      uSunPower: seaUniforms.uSunPower,
      tPano: seaUniforms.tPano,
    },
    vertexShader: `
      varying vec2 vP;
      void main() {
        vP = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 vP; uniform float uTurn, uAlpha, uSunPower;
      uniform vec3 uSunColor; uniform sampler2D tPano;
      const float R = ${PROP_R.toFixed(3)};
      void main() {
        float r = length(vP), a = atan(vP.y, vP.x);
        float share = 0.17 * 3.0 / (6.2832 * r);                 // 羽根3枚の幅 ÷ その半径の円周
        float swing = 0.5 + 0.5 * cos(a * 3.0 + uTurn);
        float cover = share * (0.55 + 2.2 * pow(swing, 4.0));    // 羽根の残像を、濃淡で残す
        vec3 light = texture2D(tPano, vec2(0.5, 0.6)).rgb * uSunPower * 0.9 + uSunColor * 0.03;
        vec3 paint = mix(vec3(0.035), vec3(0.62, 0.42, 0.05), smoothstep(0.905, 0.915, r / R));
        float edge = 1.0 - smoothstep(R - 0.03, R, r);
        gl_FragColor = vec4(paint * light, clamp(cover, 0.0, 0.6) * uAlpha * edge);
      }`,
  }),
);
propeller.add(blurDisc);

// ---- 翼型：翼を前から後ろへ切った形。xは前の縁が0、後ろの縁が1 ----
// 厚みの半分。NACA 4桁系列の式で、tは翼の幅に対する厚みの割合
const thicknessAt = (x, t) =>
  5 * t *
  (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x ** 2 + 0.2843 * x ** 3 - 0.1036 * x ** 4);
// 反り。mが反りの大きさ、pがいちばん反る位置
const camberAt = (x, m, p) =>
  x < p
    ? (m / p ** 2) * (2 * p * x - x * x)
    : (m / (1 - p) ** 2) * (1 - 2 * p + 2 * p * x - x * x);

// ---- 翼：先へ行くほど細く薄い翼型を並べる ----
// spec.at(s)は、付け根(0)から先(1)までの、前の縁の位置(y, z)・前後の幅(chord)・厚みの割合(thick)を返す。
// s0〜s1は左右の範囲、x0〜x1は前後の範囲。舵の所だけを、切り離して作れるようにしている
function wingPiece(spec, side, s0, s1, x0, x1, rows) {
  return surface(56, rows, (u, v) => {
    const s = lerp(s0, s1, v);
    const w = spec.at(s);
    const around = (1 - u * 2) * side; // 下の面 → 前の縁 → 上の面。左右どちらの翼でも、面の表が外を向く
    const upper = around < 0;
    const x = lerp(x0, x1, (1 - Math.cos(Math.abs(around) * Math.PI)) / 2); // 縁の近くほど、点を細かく置く
    let y = thicknessAt(x, w.thick) * (upper ? 1 : -1);
    if (x0 > 0) y *= Math.min(1, Math.sqrt(Math.max(0, x - x0) / 0.03)); // 舵の前の縁は丸める
    if (x1 < 1) y *= Math.min(1, Math.sqrt(Math.max(0, x1 - x) / 0.012)); // 切り口をふさぐ
    y += camberAt(x, spec.camber, 0.4);
    const art = upper ? 0.5 - 0.5 * x : 0.5 + 0.5 * x;
    return [side * (spec.root + s * spec.span), w.y + y * w.chord, w.z - x * w.chord, s, art];
  });
}
const tipRound = (s, from) =>
  Math.sqrt(Math.max(1 - Math.max(0, (s - from) / (1 - from)) ** 2.6, 0));
const wing = {
  root: 0.32,
  span: 4.55,
  camber: 0.022,
  at(s) {
    const flare = Math.exp(-s * 26); // 付け根を広げて、胴体となめらかにつなぐ
    const round = tipRound(s, 0.88);
    return {
      y: -0.46 + s * 0.42 + flare * 0.05,
      z: 1.22 - s * 0.24 - (1 - round) * 0.33 + flare * 0.12,
      chord: lerp(1.78, 1.02, s) * lerp(0.35, 1, round) * (1 + flare * 0.22),
      thick: lerp(0.155, 0.105, s) * (1 + flare * 0.5) * lerp(0.25, 1, round),
    };
  },
};
const tailplane = {
  root: 0.05,
  span: 1.72,
  camber: 0,
  at(s) {
    const round = tipRound(s, 0.8);
    return {
      y: 0.34 + s * 0.03,
      z: -3.28 - s * 0.24 - (1 - round) * 0.2,
      chord: lerp(1.0, 0.66, s) * lerp(0.4, 1, round),
      thick: lerp(0.11, 0.09, s) * lerp(0.3, 1, round),
    };
  },
};
const fin = {
  root: 0.3,
  span: 1.32,
  camber: 0,
  at(s) {
    const flare = Math.exp(-s * 9);
    const round = tipRound(s, 0.82);
    return {
      y: 0,
      z: -3.0 - s * 0.5 - (1 - round) * 0.22 + flare * 0.55,
      chord: lerp(1.18, 0.7, s) * lerp(0.42, 1, round) + flare * 0.55,
      thick: lerp(0.105, 0.09, s) * lerp(0.3, 1, round),
    };
  },
};

// ---- 舵：後ろの縁を切り離し、軸の周りに回す ----
// 軸の位置を原点にしたグループに入れておくと、グループを回すだけで、軸の周りに動く
function flap(parent, spec, side, [s0, s1], cut, material) {
  const at = (s) => {
    const w = spec.at(s);
    return V(side * (spec.root + s * spec.span), w.y, w.z - cut * w.chord);
  };
  const from = at(s0);
  const axis = at(s1).sub(from).normalize().multiplyScalar(side);
  const piece = wingPiece(spec, side, s0 + 0.004, s1 - 0.004, cut + 0.012, 1, 24);
  piece.translate(-from.x, -from.y, -from.z);
  const hinge = new THREE.Group();
  hinge.position.copy(from);
  addTo(hinge, piece, material);
  parent.add(hinge);
  return (angle) => hinge.quaternion.setFromAxisAngle(axis, angle);
}
// 翼の全体を張り、舵の範囲だけ後ろを切り欠いて、そこに舵をはめる。舵を動かす関数を返す
function wingWithFlap(parent, spec, side, [s0, s1], cut, [fixed, moving]) {
  addTo(parent, wingPiece(spec, side, 0, s0, 0, 1, 40), fixed);
  addTo(parent, wingPiece(spec, side, s0, s1, 0, cut, 32), fixed);
  addTo(parent, wingPiece(spec, side, s1, 1, 0, 1, 24), fixed);
  return flap(parent, spec, side, [s0, s1], cut, moving);
}
// 垂直尾翼は、横の翼を90度起こして作る
const upright = new THREE.Group();
upright.rotation.z = Math.PI / 2;
plane.add(upright);
const finPaint = glossy({
  map: canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = WHITE;
    g.fillRect(0, 0, w, h);
    g.fillStyle = TEAL;
    g.fillRect(w * 0.46, 0, w * 0.54, h);
    g.fillStyle = NAVY;
    g.fillRect(w * 0.43, 0, w * 0.02, h);
  }),
  roughness: 0.34,
  clearcoat: 0.9,
});
const moveAileron = [1, -1].map((side) =>
  wingWithFlap(plane, wing, side, [0.55, 0.9], 0.76, [wingPaint, wingPaint]),
);
const moveElevator = [1, -1].map((side) =>
  wingWithFlap(plane, tailplane, side, [0.06, 0.94], 0.62, [whitePaint, tealPaint]),
);
const moveRudder = wingWithFlap(upright, fin, 1, [0.1, 0.93], 0.62, [finPaint, finPaint]);

// 操縦の量（-1〜1）に合わせて、舵を動かす。pitchは機首上げ、rollは右への傾き、yawは左への機首の振りが正。
// 舵の角度は、後ろの縁が上がる向きが正
function poseControls({ pitch = 0, roll = 0, yaw = 0 }, power, dt) {
  // 右へ傾けるには、左の舵を下げて左の揚力を増やし、右の舵を上げて右の揚力を減らす
  moveAileron[0](-roll * 0.32);
  moveAileron[1](roll * 0.32);
  // 機首を上げるには、尾翼の舵を上げて、尾部を押し下げる
  moveElevator.forEach((move) => move(pitch * 0.38));
  // 機首を左へ振るには、舵の後ろの縁を左へ出す
  moveRudder(-yaw * 0.42);
  turnPropeller(power, dt);
}
// 速く回っている間は、羽根の代わりに薄い円盤を描く
function turnPropeller(power, dt) {
  const speed = power <= 0 ? 0 : lerp(9, 34, power); // 1秒に回る角度。見た目のために、実物の数分の1にしている
  const fast = smooth(speed, 8, 18);
  propeller.rotation.z -= speed * dt;
  blurDisc.material.uniforms.uTurn.value = propeller.rotation.z * 0.35;
  blurDisc.material.uniforms.uAlpha.value = fast;
  blurDisc.visible = fast > 0;
  blades.visible = fast < 0.95;
}

// ---- 細かい部品：速度を測る管・アンテナ・灯火 ----
const pitot = new THREE.CylinderGeometry(0.012, 0.018, 0.55, 10).rotateX(Math.PI / 2);
addTo(plane, pitot, steel, 3.35, -0.14, 1.35).castShadow = false;
const antenna = surface(8, 10, (u, v) => {
  const a = u * Math.PI * 2;
  return [Math.cos(a) * 0.012, 0.6 + v * 0.3, -1.95 - v * 0.12 + Math.sin(a) * 0.05 * (1 - v * 0.5)];
});
addTo(plane, antenna, black);
function lamp([x, y, z], [r, g, b], power) {
  const color = new THREE.Color(r, g, b).multiplyScalar(power);
  const shape = new THREE.SphereGeometry(0.035, 16, 12).scale(1, 0.7, 1.6);
  addTo(plane, shape, new THREE.MeshBasicMaterial({ color }), x, y, z).castShadow = false;
}
const tipAt = (side) => {
  const w = wing.at(0.985);
  return [side * (wing.root + 0.985 * wing.span), w.y + 0.02, w.z - 0.25];
};
// 左の翼の先は赤、右の翼の先は緑。向かってくるのか、離れていくのかを、夜でも見分けるための決まり
lamp(tipAt(1), [1, 0.04, 0.02], 60);
lamp(tipAt(-1), [0.03, 1, 0.25], 40);
lamp([0, 0.27, TAIL - 0.02], [1, 0.95, 0.85], 60);
