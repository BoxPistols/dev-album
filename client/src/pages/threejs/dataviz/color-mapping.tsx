import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import { useState } from "react";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import Demo from "@/features/threejs/Demo";
import CodingChallenge from "@/components/CodingChallenge";
import Quiz from "@/components/Quiz";
import { STAGE, HARBOR_DATA, BUILD_TERRAIN, LIGHTS } from "./snippets";

const colored = (step: number, contour: number) => `${STAGE}${HARBOR_DATA}${BUILD_TERRAIN}${LIGHTS}
const STEP = ${step};            // 色を何mごとに区切るか。0にすると区切らずなめらかに変わる
const CONTOUR = ${contour};         // 等深線の間隔（m）。0で消す

// 浅い→深いの色の並び（色の止まり位置）
const STOPS = ['#f2e2b0', '#9fdccb', '#45b0cc', '#2577b3', '#1b4a86', '#162f5c'].map((h) => new THREE.Color(h));
const LAND = new THREE.Color('#cfcfcc');
const MAX_DEPTH = 26;
function colorOf(d, out) {
  if (Number.isNaN(d)) return out.copy(LAND);
  if (STEP > 0) d = (Math.floor(d / STEP) + 0.5) * STEP;          // 段に丸める
  const t = Math.min(1, Math.max(0, d / MAX_DEPTH)) * (STOPS.length - 1);
  const k = Math.min(STOPS.length - 2, Math.floor(t));
  return out.copy(STOPS[k]).lerp(STOPS[k + 1], t - k);             // 隣り合う2色の間を補間
}

const terrain = buildTerrain(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
const col = new Float32Array(N * N * 3), c = new THREE.Color();
for (let i = 0; i < N * N; i++) { colorOf(depth[i], c); col.set([c.r, c.g, c.b], i * 3); }
terrain.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
scene.add(terrain);

// ---- 等深線：マーチングスクエア（1マスの4辺で、値がしきい値をまたぐ所を結ぶ） ----
if (CONTOUR > 0) {
  const seg = [];
  const px = (i) => (i % N / (N - 1) - 0.5) * SIZE, pz = (i) => (Math.floor(i / N) / (N - 1) - 0.5) * SIZE;
  for (let lv = CONTOUR; lv <= MAX_DEPTH; lv += CONTOUR) {
    const y = heightOf(lv) + 0.01;
    for (let iz = 0; iz < N - 1; iz++) for (let ix = 0; ix < N - 1; ix++) {
      const q = [iz * N + ix, iz * N + ix + 1, (iz + 1) * N + ix + 1, (iz + 1) * N + ix];
      if (q.some((j) => Number.isNaN(depth[j]))) continue;
      const hit = [];
      for (let e = 0; e < 4; e++) {
        const s = q[e], r = q[(e + 1) % 4], vs = depth[s] - lv, vr = depth[r] - lv;
        if ((vs < 0) !== (vr < 0)) {                     // 辺の両端でしきい値をまたぐ
          const k = vs / (vs - vr);                      // またぐ位置を直線で補間
          hit.push(px(s) + (px(r) - px(s)) * k, y, pz(s) + (pz(r) - pz(s)) * k);
        }
      }
      if (hit.length >= 6) seg.push(...hit.slice(0, 6));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
  scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.35 })));
}

// ---- 凡例：3Dの外にHTMLで置く ----
const legend = document.createElement('div');
legend.style.cssText = 'position:fixed;left:10px;bottom:10px;padding:8px 10px;background:rgba(255,255,255,.85);border-radius:6px;font:12px sans-serif;color:#222';
legend.innerHTML = '水深（m）<div style="height:8px;width:200px;margin:4px 0;background:linear-gradient(90deg,' +
  STOPS.map((s) => '#' + s.getHexString()).join(',') + ')"></div><div style="display:flex;justify-content:space-between"><span>0</span><span>13</span><span>26</span></div>';
document.body.appendChild(legend);
`;

const COLOR_SPACE = `${STAGE}
view.r = 5; view.theta = 0; view.phi = 1.5; view.target.set(0, 0, 0); placeCamera();
scene.add(new THREE.AmbientLight(0xffffff, 3));
// 同じ「#45b0cc」を2通りの方法で渡して比べる
const hex = new THREE.Color('#45b0cc');                       // 文字列から作ると、自動でリニア（計算用の空間）に直る
const raw = new THREE.Color(0x45 / 255, 0xb0 / 255, 0xcc / 255); // 0〜1の数値を直接渡すと、リニアの値として扱われる
function swatch(c, x) {
  const g = new THREE.BoxGeometry(1.6, 1.6, 0.2);
  const colors = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < g.attributes.position.count; i++) colors.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true }));
  m.position.x = x; scene.add(m);
}
swatch(hex, -1);   // 左：指定どおりの色
swatch(raw, 1);    // 右：白っぽく見える（2回明るくされている）
`;

export default function DatavizColorMappingPage() {
  const [step, setStep] = useState(1);
  const [contour, setContour] = useState(2);
  return (
    <PageLayout>
      <h1 className="mb-6">値を色で表す</h1>

      <WhyNowBox tags={["頂点色", "色の補間", "色空間", "等深線"]}>
        <p>
          高さだけでは、どこが何mなのかを読み取れません。値を色に置き換え、凡例と等深線を添えると、
          画面を見た人が数値として読めるようになります。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mb-4">頂点色：頂点ごとに色を持たせる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>position</code>と同じ並びで<code>color</code>という配列を作り、マテリアルに<code>vertexColors: true</code>を指定します。
        三角形の内側は、3つの頂点の色の間をGPUが自動で補間して塗ります。テクスチャ画像を用意しなくても、値に合わせて塗り分けられます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">色の補間とカラーマップ</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        浅い所から深い所まで、いくつかの「止まりの色」を並べておき、値が入る区間の2色の間を<code>lerp</code>で補間します。
        区切り（<code>STEP</code>）を入れると、1mごとの段になり、何mの所かを読み取りやすくなります。
        なめらかな方が見た目はきれいですが、数値を読む目的なら段の方が向いています。
      </p>
      <Demo
        title="水深で塗り分けた地形と等深線"
        code={colored(step, contour)}
        controls={
          <>
            <ParameterSlider label="色の区切り（0でなめらか）" value={step} min={0} max={5} step={1} unit="m" onChange={setStep} />
            <ParameterSlider label="等深線の間隔（0で消す）" value={contour} min={0} max={6} step={1} unit="m" onChange={setContour} />
          </>
        }
      />

      <h3 className="text-xl font-bold mt-8 mb-3">色の選び方</h3>
      <ul className="list-disc pl-6 text-muted-foreground space-y-1 mb-4">
        <li>浅い→深いのように順序がある値は、明るさが一方向に変わる並びにする（色相だけを変えると順序が読み取れない）</li>
        <li>前年との差のように0をはさんで正負がある値は、0を白や灰色にして両側に別の色相を置く</li>
        <li>色だけに頼らず、凡例・数値・等深線を一緒に出す（色の見え方には個人差がある）</li>
      </ul>

      <h2 className="text-2xl font-bold mt-10 mb-4">色空間：同じ色番号でも白っぽくなる理由</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        Three.jsは、光の計算を「リニア」という空間で行い、画面に出す直前にsRGB（画面の色の空間）へ変換します。
        <code>new THREE.Color('#45b0cc')</code>のように文字列で渡すと、自動でリニアに直されます。
        一方、0〜1の数値を直接渡すとリニアの値として扱われ、最後にもう一度変換されるので、白っぽく見えます。
      </p>
      <Demo title="左は指定どおり、右は白っぽくなる" code={COLOR_SPACE} height={220} />
      <InfoBox type="warning" title="仕様では同じ色、実測では明るさがずれる">
        <p>
          デザインで決めた色番号を頂点色に使うときは、数値を直接渡さず、<code>new THREE.Color('#rrggbb')</code>か
          <code>color.setRGB(r, g, b, THREE.SRGBColorSpace)</code>で色空間を明示します。
          Three.jsのr152以降で色の管理が既定でオンになったため、古い記事のコードを写すと、この差が出ることがあります。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">等深線：マーチングスクエア</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        格子の1マスの4辺を順に見て、辺の両端の値が「しきい値（例：10m）」をまたいでいたら、またぐ位置を直線の比で求めます。
        1マスで見つかった2点を線で結び、これを全マス・全しきい値で繰り返すと等深線になります。
      </p>
      <CodeBlock
        language="ts"
        title="辺の上で、しきい値をまたぐ位置を求める"
        code={`// 端の値vs, vr（しきい値を引いたもの）の符号が違えば、その辺をまたいでいる
if ((vs < 0) !== (vr < 0)) {
  const k = vs / (vs - vr);          // 0〜1：sからrへどれだけ進んだ所か
  const x = xs + (xr - xs) * k;      // 位置も同じ比で補間する
}`}
      />

      <div className="mt-8">
        <CodingChallenge
          title="2色の間を補間する"
          description="左から右へ、浅い色SHALLOWから深い色DEEPへ変わる10色を並べます。lerpの2つ目の引数に、0〜1の割合を渡してください。"
          preview
          initialCode={`const SHALLOW = new THREE.Color('#f2e2b0');
const DEEP = new THREE.Color('#162f5c');
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(0, 10, 1, 0, -1, 1);
const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
for (let i = 0; i < 10; i++) {
  const t = i / 9;
  const c = SHALLOW.clone().lerp(DEEP, ___);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: c }));
  m.position.set(i + 0.5, 0.5, 0);
  scene.add(m);
}
renderer.render(scene, camera);`}
          answer={`const c = SHALLOW.clone().lerp(DEEP, t);`}
          keywords={["lerp(DEEP, t)"]}
          hints={["lerp(相手の色, 割合)は、自分の色を相手の色へ割合ぶん近づけます。割合はループの中で0〜1に変わるtです"]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="昨年からの「深さの変化（＋は浅くなった、−は深くなった）」を色で見せたいとき、合う配色はどれでしょうか？"
          options={[
            { label: "浅い→深いと同じく、黄色から紺へ一方向に変わる配色" },
            { label: "0を白にして、＋側を赤系、−側を青系にする配色", correct: true },
            { label: "虹色（赤・橙・黄・緑・青・紫）" },
          ]}
          explanation="0をはさんで向きの違う値は、中央を無彩色にして両側に別の色相を置くと、変化の向きと大きさを同時に読めます。虹色は明るさが順に並ばないため、大小の順序を読み違えやすくなります。"
        />
      </div>
    </PageLayout>
  );
}
