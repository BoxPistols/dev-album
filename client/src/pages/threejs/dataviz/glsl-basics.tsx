import { useState } from "react";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import CodingChallenge from "@/components/CodingChallenge";
import Quiz from "@/components/Quiz";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import Demo, { Toggle } from "./Demo";
import { STAGE, HARBOR_DATA, BUILD_TERRAIN } from "./snippets";

const depthShader = (band: number, sweep: boolean) => `${STAGE}${HARBOR_DATA}${BUILD_TERRAIN}
const BAND = ${band};       // 光らせる水深（m）
const SWEEP = ${sweep};     // true で帯を時間とともに動かす（uniform を毎フレーム書き換える）

// 1. 頂点ごとの値（attribute）：水深を、形とは別の配列として渡す
const terrain = buildTerrain(null);
terrain.geometry.setAttribute('aDepth', new THREE.BufferAttribute(depth.map((d) => Number.isNaN(d) ? -1 : d), 1));

// 2. 全体で共通の値（uniform）：JavaScriptからいつでも書き換えられる
const uniforms = {
  uBand: { value: BAND },
  uSun: { value: new THREE.Vector3(-0.6, 0.7, 0.3).normalize() },
};

terrain.material = new THREE.ShaderMaterial({
  uniforms,
  // 頂点シェーダー：頂点1つにつき1回動く。位置を画面上に変換し、次の段へ値を渡す
  vertexShader: \`
    attribute float aDepth;
    varying float vDepth;      // 3. 頂点から画素へ渡す値（varying）
    varying vec3 vNormal;
    void main() {
      vDepth = aDepth;
      vNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }\`,
  // フラグメントシェーダー：画素1つにつき1回動く。色を決める
  fragmentShader: \`
    uniform float uBand;
    uniform vec3 uSun;
    varying float vDepth;
    varying vec3 vNormal;
    void main() {
      vec3 shallow = vec3(0.95, 0.89, 0.69), deep = vec3(0.09, 0.18, 0.36);
      vec3 col = vDepth < 0.0 ? vec3(0.8) : mix(shallow, deep, clamp(vDepth / 26.0, 0.0, 1.0));
      float light = 0.45 + 0.55 * max(dot(normalize(vNormal), uSun), 0.0);   // 前のページの式
      col *= light;
      float edge = 1.0 - smoothstep(0.0, 0.35, abs(vDepth - uBand));          // 帯の中ほど1
      col = mix(col, vec3(1.0, 0.55, 0.2), edge * step(0.0, vDepth));
      gl_FragColor = vec4(col, 1.0);
    }\`,
});
// 法線を視点の空間へ直す行列は、カメラが動くたびに Three.js が更新して渡す
terrain.material.uniforms.uSun.value.transformDirection(camera.matrixWorldInverse);
scene.add(terrain);

onFrame.push((t) => {
  if (SWEEP) uniforms.uBand.value = 13 + Math.sin(t * 0.6) * 11;   // 形は作り直さず、値だけを変える
  uniforms.uSun.value.set(-0.6, 0.7, 0.3).normalize().transformDirection(camera.matrixWorldInverse);
});
`;

const waves = (amp: number) => `${STAGE}
view.r = 9; view.target.set(0, 0, 0); placeCamera();
const AMP = ${amp};   // 波の高さ
// 頂点シェーダーで頂点を動かす：CPUで位置を書き換えず、GPUが毎フレーム計算する
const geo = new THREE.PlaneGeometry(8, 8, 120, 120).rotateX(-Math.PI / 2);
const mat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uAmp: { value: AMP } },
  vertexShader: \`
    uniform float uTime;
    uniform float uAmp;
    varying float vH;
    void main() {
      vec3 p = position;
      p.y = sin(p.x * 1.5 + uTime * 1.2) * uAmp + sin(p.z * 2.1 - uTime) * uAmp * 0.6;
      vH = p.y / uAmp;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }\`,
  fragmentShader: \`
    varying float vH;
    void main() { gl_FragColor = vec4(mix(vec3(0.1, 0.35, 0.55), vec3(0.75, 0.93, 0.98), vH * 0.5 + 0.5), 1.0); }\`,
  wireframe: true,
});
scene.add(new THREE.Mesh(geo, mat));
onFrame.push((t) => { mat.uniforms.uTime.value = t; });
`;

export default function DatavizGlslBasicsPage() {
  const [band, setBand] = useState(5);
  const [sweep, setSweep] = useState(false);
  const [amp, setAmp] = useState(0.3);

  return (
    <PageLayout>
      <h1 className="mb-6">GLSL入門</h1>

      <WhyNowBox tags={["GLSL", "ShaderMaterial", "attribute", "uniform", "varying"]}>
        <p>
          標準のマテリアルでは足りない表現（水中の光、特定の値だけを光らせる、など）は、シェーダーを自分で書いて作ります。
          シェーダーはGPUの上で、頂点ごと・画素ごとに同時に動く小さなプログラムで、GLSLという言語で書きます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mb-4">2つのシェーダーと、値の受け渡し</h2>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">名前</th><th className="p-2 text-left">いつ動くか</th><th className="p-2 text-left">主な仕事</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">頂点シェーダー</td><td className="p-2">頂点1つにつき1回</td><td className="p-2">頂点の位置を画面上の位置に変える（<code>gl_Position</code>）</td></tr>
            <tr className="border-t border-border"><td className="p-2">フラグメントシェーダー</td><td className="p-2">画素1つにつき1回</td><td className="p-2">その画素の色を決める（<code>gl_FragColor</code>）</td></tr>
          </tbody>
        </table>
      </div>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">種類</th><th className="p-2 text-left">値の単位</th><th className="p-2 text-left">例</th><th className="p-2 text-left">変えるには</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2"><code>attribute</code></td><td className="p-2">頂点ごと</td><td className="p-2">位置・法線・水深</td><td className="p-2">配列を書き換えて GPU へ送り直す（重い）</td></tr>
            <tr className="border-t border-border"><td className="p-2"><code>uniform</code></td><td className="p-2">全体で1つ</td><td className="p-2">時刻・光の向き・しきい値</td><td className="p-2"><code>uniforms.x.value = …</code>（軽い）</td></tr>
            <tr className="border-t border-border"><td className="p-2"><code>varying</code></td><td className="p-2">頂点→画素</td><td className="p-2">補間された水深・法線</td><td className="p-2">頂点シェーダーで代入する</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>varying</code>は、三角形の3頂点で代入した値が、内側の画素では位置に応じて補間されて届きます。
        前のページの頂点色がなめらかにつながったのも、この仕組みです。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">ShaderMaterial で地形を塗る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水深を<code>attribute</code>で渡し、フラグメントシェーダーで色と陰影を計算します。さらに「指定した水深の帯」を<code>uniform</code>で渡して光らせます。
        「帯を動かす」をオンにすると、形を作り直さずに<code>uniform</code>だけを毎フレーム書き換えて動かします。
      </p>
      <Demo
        title="水深の帯を uniform で光らせる"
        code={depthShader(band, sweep)}
        controls={
          <>
            <ParameterSlider label="光らせる水深" value={band} min={1} max={25} step={1} unit="m" onChange={setBand} />
            <Toggle label="帯を時間で動かす" value={sweep} onChange={setSweep} />
          </>
        }
      />
      <CodeBlock language="glsl" title="Three.js が自動で用意してくれる値（ShaderMaterial の場合）" code={`// 頂点シェーダーで、宣言なしで使える
attribute vec3 position;          // 頂点の位置
attribute vec3 normal;            // 頂点の法線
attribute vec2 uv;                // テクスチャ座標
uniform mat4 modelViewMatrix;     // 物体の座標 → カメラから見た座標
uniform mat4 projectionMatrix;    // カメラから見た座標 → 画面の座標
uniform mat3 normalMatrix;        // 法線をカメラから見た向きへ直す
uniform vec3 cameraPosition;      // カメラの位置（ワールド座標）`} />
      <InfoBox type="info" title="RawShaderMaterial との違い">
        <p>
          <code>ShaderMaterial</code>は上の値を自動で宣言してくれます。<code>RawShaderMaterial</code>は何も足さないので、すべて自分で宣言します。
          最初は<code>ShaderMaterial</code>で始めると、書く量が少なく済みます。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">頂点シェーダーで形を動かす</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        頂点の位置をGPUで計算すると、CPUで配列を書き換えて送り直すより、ずっと少ない負荷で動かせます。次のページの水面は、この方法で波打たせます。
      </p>
      <Demo
        title="頂点シェーダーで波打たせる"
        code={waves(amp)}
        height={260}
        controls={<ParameterSlider label="波の高さ" value={amp} min={0.05} max={0.8} step={0.05} onChange={setAmp} />}
      />

      <InfoBox type="warning" title="シェーダーのエラーは、実行時まで分からない">
        <p>
          GLSLは、ページを開いてGPUに渡した時点で初めてコンパイルされます。書き間違えると、何も表示されず、
          ブラウザーの開発者ツールのコンソールに<code>THREE.WebGLProgram: Shader Error</code>と行番号付きのメッセージが出ます。
          数値は<code>1</code>ではなく<code>1.0</code>と書く（整数と小数を自動で変換しない）、文末の<code>;</code>を忘れない、の2点がよくある原因です。
        </p>
      </InfoBox>

      <div className="mt-8">
        <CodingChallenge
          title="uv で色を塗る"
          description="フラグメントシェーダーで、板の左から右へ（uv の x が 0→1）、青から白へ変わる色を塗ってください。vUv は頂点シェーダーから渡しています。"
          preview
          initialCode={`const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
const mat = new THREE.ShaderMaterial({
  vertexShader: \`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position, 1.0); }\`,
  fragmentShader: \`
    varying vec2 vUv;
    void main() {
      vec3 blue = vec3(0.1, 0.3, 0.6);
      vec3 white = vec3(1.0);
      gl_FragColor = vec4(mix(blue, white, ___), 1.0);
    }\`,
});
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
renderer.render(scene, camera);`}
          answer={`gl_FragColor = vec4(mix(blue, white, vUv.x), 1.0);`}
          keywords={["vUv.x"]}
          hints={["mix(a, b, t) は t が0なら a、1なら b。左右で変えたいので、uv の横の成分を使います"]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="画面上のスライダーで「光らせる水深」を変えるたびに、なめらかに表示を変えたい。どの方法が軽いでしょうか？"
          options={[
            { label: "水深の attribute をすべて書き直して送る" },
            { label: "uniform の値だけを書き換える", correct: true },
            { label: "ShaderMaterial を作り直す" },
          ]}
          explanation="uniform は数値1つを GPU に渡すだけなので、毎フレーム書き換えても負荷はほとんどありません。attribute の書き直しは頂点の数だけ送り直しになり、マテリアルの作り直しはシェーダーのコンパイルからやり直しになります。"
        />
      </div>
    </PageLayout>
  );
}
