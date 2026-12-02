import { useState } from "react";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import Quiz from "@/components/Quiz";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import Demo, { Toggle } from "./Demo";
import { STAGE, HARBOR_DATA, BUILD_TERRAIN, DEPTH_COLORS, LIGHTS } from "./snippets";

const snowDemo = (count: number, onGpu: boolean, rays: boolean, additive: boolean) => `${STAGE}${HARBOR_DATA}${BUILD_TERRAIN}${DEPTH_COLORS}${LIGHTS}
const COUNT = ${count};      // 粒の数
const ON_GPU = ${onGpu};     // true：落ちる動きを頂点シェーダーで計算 / false：毎フレーム JavaScript で計算
const RAYS = ${rays};       // 光の筋
const ADDITIVE = ${additive};   // 光の筋を加算合成にする

scene.background.set(0x0b3c48);
const terrain = buildTerrain(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
paintByDepth(terrain.geometry);
scene.add(terrain);

// ---- 粒（マリンスノー）：Points は「頂点を点として描く」物 ----
const DEPTH_UNITS = 1.6;
const pos = new Float32Array(COUNT * 3), seed = new Float32Array(COUNT);
for (let i = 0; i < COUNT; i++) {
  pos[i * 3] = (Math.random() - 0.5) * SIZE;
  pos[i * 3 + 1] = -Math.random() * DEPTH_UNITS;
  pos[i * 3 + 2] = (Math.random() - 0.5) * SIZE;
  seed[i] = Math.random();
}
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
const uniforms = { uTime: { value: 0 }, uGpu: { value: ON_GPU ? 1 : 0 }, uDepth: { value: DEPTH_UNITS } };
const mat = new THREE.ShaderMaterial({
  uniforms, transparent: true, depthWrite: false,
  vertexShader: \`
    uniform float uTime, uGpu, uDepth;
    attribute float seed;
    varying float vA;
    void main() {
      vec3 p = position;
      // GPU で動かす：初めの位置と時刻から、今の位置を毎回計算する（mod で上へ戻す）
      if (uGpu > 0.5) p.y = -mod(-p.y + uTime * (0.04 + seed * 0.08), uDepth);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = (1.5 + seed * 2.0) * (6.0 / -mv.z);   // 遠いほど小さく
      vA = 0.35 + seed * 0.4;
    }\`,
  fragmentShader: \`
    varying float vA;
    void main() {
      vec2 c = gl_PointCoord - 0.5;          // 点の中の位置（-0.5〜0.5）
      if (dot(c, c) > 0.25) discard;          // 四角い点を丸く切り抜く
      gl_FragColor = vec4(0.9, 0.97, 1.0, vA);
    }\`,
});
scene.add(new THREE.Points(geo, mat));

// ---- 光の筋：上が明るく下へ消えていく円すい ----
if (RAYS) {
  const rayMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: ADDITIVE ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uTime: uniforms.uTime },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: \`
      uniform float uTime; varying vec2 vUv;
      void main() {
        float a = pow(vUv.y, 1.6) * sin(vUv.x * 3.1416) * (0.75 + 0.25 * sin(uTime + vUv.x * 12.0));
        gl_FragColor = vec4(0.75, 0.95, 1.0, a * 0.22);
      }\`,
  });
  for (let k = 0; k < 7; k++) {
    const h = 1.8;
    const g = new THREE.CylinderGeometry(0.15, 0.6, h, 16, 1, true).translate(0, -h / 2, 0);
    const m = new THREE.Mesh(g, rayMat);
    m.position.set((Math.random() - 0.5) * 8, 0, (Math.random() - 0.5) * 6 - 1);
    m.rotation.set(0.25, 0, -0.35);
    m.renderOrder = 2;            // 透明な物どうしの描く順を決める
    scene.add(m);
  }
}

// ---- 1フレームの JavaScript 側の処理時間を表示する ----
const info = document.createElement('div');
info.style.cssText = 'position:fixed;left:8px;top:8px;padding:4px 8px;background:rgba(255,255,255,.85);border-radius:4px;font:12px sans-serif;color:#222';
document.body.appendChild(info);
let acc = 0, frames = 0;
onFrame.push((t) => {
  const t0 = performance.now();
  uniforms.uTime.value = t;
  if (!ON_GPU) {   // CPU で動かす：全部の粒の位置を書き換えて、GPU へ送り直す
    const a = geo.attributes.position;
    for (let i = 0; i < COUNT; i++) {
      let y = a.getY(i) - (0.04 + seed[i] * 0.08) / 60;
      if (y < -DEPTH_UNITS) y = 0;
      a.setY(i, y);
    }
    a.needsUpdate = true;
  }
  acc += performance.now() - t0; frames++;
  if (frames === 30) { info.textContent = (ON_GPU ? 'GPUで計算' : 'CPUで計算') + '：JavaScript ' + (acc / frames).toFixed(2) + 'ms / フレーム'; acc = 0; frames = 0; }
});
`;

export default function DatavizParticlesPage() {
  const [count, setCount] = useState(20000);
  const [onGpu, setOnGpu] = useState(true);
  const [rays, setRays] = useState(true);
  const [additive, setAdditive] = useState(true);

  return (
    <PageLayout>
      <h1 className="mb-6">粒子と光の筋</h1>

      <WhyNowBox tags={["Points", "加算合成", "描画順", "GPUで動かす"]}>
        <p>
          水中を漂う細かな粒や、水面から差し込む光の筋は、静止画では分かりにくい「水の中の奥行き」を伝えます。
          数万個の粒を軽く動かすには、動きの計算をGPUに任せる書き方が必要です。
        </p>
      </WhyNowBox>

      <Demo
        title="マリンスノーと光の筋"
        code={snowDemo(count, onGpu, rays, additive)}
        height={340}
        controls={
          <>
            <ParameterSlider label="粒の数" value={count} min={2000} max={100000} step={2000} unit="個" onChange={setCount} />
            <div className="flex flex-wrap gap-2">
              <Toggle label="動きをGPUで計算" value={onGpu} onChange={setOnGpu} />
              <Toggle label="光の筋" value={rays} onChange={setRays} />
              <Toggle label="加算合成" value={additive} onChange={setAdditive} />
            </div>
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        左上の数字は、1フレームでJavaScriptが使った時間です。粒を増やしてから「動きをGPUで計算」を切ると、CPUでの計算時間が粒の数に比例して増えるのが分かります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">Points：頂点をそのまま点として描く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>THREE.Points</code>は、ジオメトリの頂点1つを1つの四角い点として描きます。三角形を作らないので、数万個でも軽く描けます。
        点の大きさは頂点シェーダーの<code>gl_PointSize</code>で決め、フラグメントシェーダーで<code>gl_PointCoord</code>（点の中の位置）を使って丸く切り抜きます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">動きをGPUで計算する</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        CPUで動かすと、毎フレーム全部の粒の位置を書き換え、配列をGPUへ送り直します。
        GPUで動かす場合は、最初の位置と時刻（<code>uniform</code>）だけを渡し、頂点シェーダーが今の位置を計算します。送り直す物がないので、粒を増やしてもJavaScriptの時間は増えません。
      </p>
      <CodeBlock language="glsl" title="上から下へ落ちて、底まで行ったら上に戻る" code={`// mod(a, b) は a を b で割った余り。時刻とともに増える値を、0〜深さの範囲に折り返す
p.y = -mod(-p.y + uTime * speed, uDepth);`} />
      <InfoBox type="info" title="向いているもの、向いていないもの">
        <p>
          時刻から位置が決まる動き（落下・漂い・波）はGPUに向いています。ほかの粒とぶつかる、クリックで1つを選ぶ、のように粒ごとの状態を覚えておく必要がある動きは、CPUで扱うか、より高度な手法（GPGPU）が必要になります。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">加算合成と、透明な物の描く順</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        光の筋は、下の色に明るさを足す<strong>加算合成</strong>（<code>AdditiveBlending</code>）で描くと、重なった所ほど明るくなり、光らしく見えます。
        通常の合成では、筋どうしが重なった所が濁って見えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        透明な物は、奥から順に描かないと正しく重なりません。Three.jsは透明な物をカメラからの距離で並べ替えてから描きますが、物の中心の距離で比べるため、大きな物や交差する物では順番が入れ替わって見えることがあります。
        そのため透明な物には<code>depthWrite: false</code>（奥行きを記録しない）を付け、必要なら<code>renderOrder</code>で描く順を固定します。
      </p>

      <div className="mt-8">
        <Quiz
          question="10万個の粒を、時刻に合わせて上下に揺らしたい。軽い方法はどれでしょうか？"
          options={[
            { label: "毎フレーム、全部の粒の y を JavaScript で書き換える" },
            { label: "時刻を uniform で渡し、頂点シェーダーで y を計算する", correct: true },
            { label: "粒ごとに Mesh を作って position を動かす" },
          ]}
          explanation="時刻だけを渡せば、位置の計算は GPU が頂点ごとに並列で行います。粒ごとに Mesh を作ると描画の命令が10万回になり、最も重くなります。"
        />
      </div>
    </PageLayout>
  );
}
