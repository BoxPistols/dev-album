import { useState } from "react";
import { Link } from "wouter";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import CodingChallenge from "@/components/CodingChallenge";
import Quiz from "@/components/Quiz";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import Demo, { Toggle } from "@/features/threejs/Demo";
import { OCEAN_STAGE, WAVES } from "./snippets";

const NORMAL_MODES = [
  { id: 0, label: "板のまま（真上）" },
  { id: 1, label: "画素の差分" },
  { id: 2, label: "式の微分" },
] as const;
type NormalMode = (typeof NORMAL_MODES)[number]["id"];

const lit = (mode: NormalMode, segments: number, asColor: boolean) => `${OCEAN_STAGE}${WAVES}
const MODE = ${mode};           // 法線の求め方（0：板のまま、1：画素の差分、2：式の微分）
const SEGMENTS = ${segments};     // 板の一辺の分割数
const AS_COLOR = ${asColor};   // 法線の向きを色で表示する

const mat = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 }, uSteep: { value: 0.7 }, uCount: { value: 4 }, uWaves: { value: WAVES },
    uMode: { value: MODE }, uAsColor: { value: AS_COLOR ? 1 : 0 },
    uSun: { value: new THREE.Vector3(-0.6, 0.45, -0.5).normalize() },
  },
  vertexShader: WAVES_GLSL + \`
    varying vec3 vW;
    varying vec3 vN;
    void main() {
      vec3 n;
      vec3 q = oceanAt(position, n);   // 位置と一緒に、式から求めた法線も受け取る
      vW = q; vN = n;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0);
    }\`,
  fragmentShader: \`
    uniform float uMode, uAsColor;
    uniform vec3 uSun;
    varying vec3 vW;
    varying vec3 vN;
    void main() {
      vec3 n = vec3(0.0, 1.0, 0.0);                                      // 0：動かす前の板の法線
      if (uMode > 0.5) { n = normalize(cross(dFdx(vW), dFdy(vW))); if (n.y < 0.0) n = -n; }   // 1：画素の差分
      if (uMode > 1.5) n = normalize(vN);                                // 2：式の微分
      vec3 v = normalize(cameraPosition - vW);
      float diffuse = max(dot(n, uSun), 0.0);
      float spec = pow(max(dot(n, normalize(uSun + v)), 0.0), 90.0);
      vec3 col = vec3(0.04, 0.26, 0.4) * (0.3 + 0.7 * diffuse) + spec * 0.8;
      // 法線の各成分（-1〜1）を、色（0〜1）に直して表示する
      gl_FragColor = vec4(mix(col, n.xzy * 0.5 + 0.5, uAsColor), 1.0);
    }\`,
});
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(40, 40, SEGMENTS, SEGMENTS).rotateX(-Math.PI / 2), mat));
onFrame.push((t) => { mat.uniforms.uTime.value = t; });
`;

export default function OceanNormalsPage() {
  const [mode, setMode] = useState<NormalMode>(2);
  const [segments, setSegments] = useState(160);
  const [asColor, setAsColor] = useState(false);

  return (
    <PageLayout>
      <h1 className="mb-6">波の法線と光</h1>

      <WhyNowBox tags={["法線", "dFdx・dFdy", "式の微分", "有限差分"]}>
        <p>
          頂点シェーダーで頂点を動かしても、法線は自動では変わりません。法線が動かす前の板のままだと、光の当たり方が波の形に付いてこず、動いているのに平らに見えます。
          海面の見え方のほとんどは法線で決まるので、形を作った次に取り組むのが法線です。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mb-4">3つの求め方を見比べる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        下のデモは、同じ波に対して法線の求め方だけを切り替えます。「板のまま」では、波の輪郭は見えても面の明るさが一様で、太陽の反射は波と関係のない1つの大きな光の塊になります。
      </p>
      <Demo
        title="法線の求め方を切り替える"
        code={lit(mode, segments, asColor)}
        height={340}
        controls={
          <>
            <div role="group" aria-label="法線の求め方" className="flex flex-wrap gap-2">
              {NORMAL_MODES.map((m) => (
                <Toggle key={m.id} label={m.label} value={mode === m.id} onChange={() => setMode(m.id)} />
              ))}
            </div>
            <ParameterSlider label="板の分割数" value={segments} min={16} max={200} step={8} onChange={setSegments} />
            <Toggle label="法線を色で表示" value={asColor} onChange={setAsColor} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        分割数を40ほどに下げて「画素の差分」と「式の微分」を切り替えると、差がはっきりします。
        画素の差分では三角形の1枚1枚が同じ明るさになり、面の継ぎ目が見えます。式の微分では、同じ分割数でも陰影がなめらかにつながります。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">求め方</th><th className="p-2 text-left">どこで計算するか</th><th className="p-2 text-left">向いている場面</th><th className="p-2 text-left">気を付ける点</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">画素の差分（<code>dFdx</code>・<code>dFdy</code>）</td><td className="p-2">フラグメントシェーダー</td><td className="p-2">波の式を試行錯誤している間。式を変えても書き直しが要らない</td><td className="p-2">三角形ごとに一定になり、分割が粗いと面が見える</td></tr>
            <tr className="border-t border-border"><td className="p-2">式の微分</td><td className="p-2">頂点シェーダー</td><td className="p-2">波の式が決まった後。なめらかで、追加の負荷が小さい</td><td className="p-2">式を変えるたびに微分も書き直す</td></tr>
            <tr className="border-t border-border"><td className="p-2">有限差分</td><td className="p-2">どちらでも</td><td className="p-2">ノイズのように、微分を式で書きにくい形</td><td className="p-2">形の計算を3回行うので、その分重くなる</td></tr>
          </tbody>
        </table>
      </div>

      <h2 className="text-2xl font-bold mt-10 mb-4">式の微分：傾きを2本作り、外積で法線にする</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        法線は面に垂直な向きです。面の上で向きの違う2本の傾き（x方向に進んだときの変化と、z方向に進んだときの変化）が分かれば、その2本の外積が法線になります。
        平らな板なら、傾きは<code>(1, 0, 0)</code>と<code>(0, 0, 1)</code>です。波1本ごとに、位置の式をxとzで微分したものをここへ足していきます。
      </p>
      <CodeBlock language="glsl" title="波1本ぶんの傾きを足し、最後に外積を取る" code={`vec3 tangent = vec3(1.0, 0.0, 0.0);    // x方向の傾き
vec3 binormal = vec3(0.0, 0.0, 1.0);   // z方向の傾き

// 波1本ごとに（位置の式のcosはsinに、sinはcosに変わる）
tangent  += vec3(-d.x * d.x * steep * sin(f), d.x * steep * cos(f), -d.x * d.y * steep * sin(f));
binormal += vec3(-d.x * d.y * steep * sin(f), d.y * steep * cos(f), -d.y * d.y * steep * sin(f));

// すべての波を足した後で
vec3 n = normalize(cross(binormal, tangent));`} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        外積は掛ける順番で向きが逆になります。<code>cross(binormal, tangent)</code>は、平らな板のとき<code>(0, 1, 0)</code>（真上）になる順番です。
        逆にすると法線が下を向き、面全体が暗くなります。
      </p>

      <InfoBox type="info" title="法線を色で表示して確かめる">
        <p>
          法線が合っているかは、陰影を見るだけでは判断しにくいものです。デモの「法線を色で表示」は、法線の3成分をそのまま色にしています。
          真上を向いた面は青、x方向に傾いた面は赤み、z方向に傾いた面は緑みが強くなります。
          波の斜面の向きと色が対応していれば合っています。面全体が1色なら法線が更新されておらず、色が市松模様のように乱れるなら外積の順番か微分の符号が違っています。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">有限差分：少し離れた点と比べる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        形を返す関数さえあれば、微分を式で書かなくても法線は求められます。元の点と、xに少し進んだ点、zに少し進んだ点の3か所で形を計算し、その差を傾きとして使います。
      </p>
      <CodeBlock language="glsl" title="形の関数を3回呼んで法線を作る" code={`float e = 0.05;                                    // ずらす幅
vec3 a = displace(position);
vec3 b = displace(position + vec3(e, 0.0, 0.0));   // xに少し進んだ点
vec3 c = displace(position + vec3(0.0, 0.0, e));   // zに少し進んだ点
vec3 n = normalize(cross(c - a, b - a));`} />
      <InfoBox type="warning" title="ずらす幅は、小さければ正確とは限らない">
        <p>
          式の上では、ずらす幅を小さくするほど本当の傾きに近づきます。実際のGPUは小数を限られた桁数で計算するので、幅が小さすぎると差が桁落ちして、法線にざらつきが出ます。
          逆に大きすぎると、細かい起伏がならされます。表したい最も短い波長の10分の1前後から始めて、表示を見ながら決めます。
        </p>
      </InfoBox>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この方法は
        <Link href="/threejs/ocean/finish" className="text-primary underline mx-1">細部と仕上げ</Link>
        で、ノイズで作るさざ波の法線に使います。
      </p>

      <div className="mt-8">
        <CodingChallenge
          title="sin波の法線を式で求める"
          description="高さが「0.5 * sin(2.0 * x)」の波です。法線が真上のままなので、明るさが一様になっています。高さをxで微分した傾きを入れて、光が波の形に沿うようにしてください。"
          preview
          initialCode={`const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdde6e8);
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 5, 9);
camera.lookAt(0, 0, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
const mat = new THREE.ShaderMaterial({
  vertexShader: \`
    varying vec3 vN;
    void main() {
      vec3 p = position;
      p.y = 0.5 * sin(2.0 * p.x);
      float slope;
      slope = 0.0;   // 高さをxで微分した値に書き換える
      vN = normalize(vec3(-slope, 1.0, 0.0));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }\`,
  fragmentShader: \`
    varying vec3 vN;
    void main() {
      float light = 0.25 + 0.75 * max(dot(normalize(vN), normalize(vec3(-0.7, 0.6, 0.2))), 0.0);
      gl_FragColor = vec4(vec3(0.1, 0.45, 0.65) * light, 1.0);
    }\`,
});
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(12, 6, 120, 1).rotateX(-Math.PI / 2), mat));
renderer.render(scene, camera);`}
          answer={`slope = 0.5 * 2.0 * cos(2.0 * p.x);`}
          keywords={["cos(2.0*p.x)"]}
          hints={["sin(2.0 * x)をxで微分すると、2.0 * cos(2.0 * x)。振幅の0.5も掛けます"]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="波の式を毎日書き換えて形を探している段階です。法線の求め方として合うのはどれでしょうか？"
          options={[
            { label: "式の微分を、式を変えるたびに書き直す" },
            { label: "画素の差分（dFdx・dFdy）で求め、形が決まってから式の微分に替える", correct: true },
            { label: "法線は板のままにして、色だけで波を表す" },
          ]}
          explanation="画素の差分は、波の式が何であっても同じ1行で動きます。形を探している間はこれで進め、式が決まってから、なめらかで負荷の小さい式の微分に替えると手戻りが少なくなります。"
        />
      </div>
    </PageLayout>
  );
}
