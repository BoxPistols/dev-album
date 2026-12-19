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

const surface = (steep: number, count: number, horizontal: boolean, wire: boolean) => `${OCEAN_STAGE}${WAVES}
const STEEP = ${steep};          // 尖り具合の倍率
const COUNT = ${count};            // 重ねる波の数（1〜4）
const HORIZONTAL = ${horizontal};   // 頂点を横にも動かす（falseなら上下だけ＝sin波）
const WIRE = ${wire};         // 面を線で表示する

const mat = new THREE.ShaderMaterial({
  wireframe: WIRE,
  uniforms: {
    uTime: { value: 0 }, uSteep: { value: STEEP }, uCount: { value: COUNT }, uWaves: { value: WAVES },
    uHorizontal: { value: HORIZONTAL ? 1 : 0 },
  },
  vertexShader: WAVES_GLSL + \`
    uniform float uHorizontal;
    varying vec3 vW;
    void main() {
      vec3 n;
      vec3 q = oceanAt(position, n);
      q.xz = mix(position.xz, q.xz, uHorizontal);   // 0なら横の動きを捨てる
      vW = q;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0);
    }\`,
  fragmentShader: \`
    varying vec3 vW;
    void main() {
      // 法線は前の編と同じく、画素の差分から作る（次のページで別の求め方と比べる）
      vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); if (n.y < 0.0) n = -n;
      float light = 0.35 + 0.65 * max(dot(n, normalize(vec3(-0.5, 0.8, 0.3))), 0.0);
      vec3 col = mix(vec3(0.05, 0.3, 0.45), vec3(0.45, 0.8, 0.85), smoothstep(-0.6, 1.0, vW.y));
      gl_FragColor = vec4(col * light, 1.0);
    }\`,
});
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(40, 40, 160, 160).rotateX(-Math.PI / 2), mat));
onFrame.push((t) => { mat.uniforms.uTime.value = t; });
`;

export default function OceanGerstnerPage() {
  const [steep, setSteep] = useState(0.7);
  const [count, setCount] = useState(4);
  const [horizontal, setHorizontal] = useState(true);
  const [wire, setWire] = useState(false);

  return (
    <PageLayout>
      <h1 className="mb-6">Gerstner波で海面を作る</h1>

      <WhyNowBox tags={["Gerstner波", "頂点シェーダー", "波長と速さ", "波の重ね合わせ"]}>
        <p>
          sin波を重ねた水面は、池のさざ波には見えても、外洋のうねりには見えにくい形になります。
          実際の波は峰が尖り、谷が広く平らです。この形は、頂点を上下だけでなく横にも動かすと作れます。
        </p>
      </WhyNowBox>

      <p className="text-muted-foreground mb-4 leading-relaxed">
        この編は
        <Link href="/threejs/dataviz/glsl-basics" className="text-primary underline mx-1">GLSL入門</Link>
        と
        <Link href="/threejs/dataviz/underwater" className="text-primary underline mx-1">水面と水中の表現</Link>
        の続きです。<code>ShaderMaterial</code>、<code>uniform</code>、頂点シェーダーで頂点を動かす方法は、そちらで扱っています。
        ここで作る海は見た目を近づけるための近似で、流体の計算ではありません。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">上下だけの波と、横にも動く波</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水面に浮かぶものは、波が通ると上下するだけでなく、前後にも動いて円を描きます。Gerstner波はこの動きを式にしたものです。
        頂点が峰に向かって寄り集まるので峰は尖り、谷では頂点が離れるので広く平らになります。
      </p>
      <Demo
        title="sin波とGerstner波を比べる"
        code={surface(steep, count, horizontal, wire)}
        height={340}
        controls={
          <>
            <ParameterSlider label="尖り具合" value={steep} min={0.2} max={1.4} step={0.1} onChange={setSteep} />
            <ParameterSlider label="重ねる波の数" value={count} min={1} max={4} step={1} unit="本" onChange={setCount} />
            <div className="flex flex-wrap gap-2">
              <Toggle label="横にも動かす" value={horizontal} onChange={setHorizontal} />
              <Toggle label="線で表示" value={wire} onChange={setWire} />
            </div>
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「横にも動かす」をオフにすると、同じ波がsin波になります。「線で表示」をオンにして見比べると、Gerstner波では峰のあたりで線の間隔が詰まっているのが分かります。
        「重ねる波の数」を1本にすると、波1本の形だけを確かめられます。デモは、40m四方の海面を切り出して表示しています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">波1本の式</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        波1本は、進む向き・波長・尖り具合の3つで決まります。頂点が波のどの位置にいるかを表す値<code>f</code>を作り、縦には<code>sin(f)</code>、横には<code>cos(f)</code>で動かします。
      </p>
      <CodeBlock language="glsl" title="波1本ぶんの、頂点のずれ" code={`float k = 6.2831853 / wavelength;            // 波数：1mあたり何ラジアン進むか
float c = sqrt(9.8 / k);                     // 速さ
float f = k * (dot(dir, p.xz) - c * uTime);  // 波のどの位置にいるか
float a = steep / k;                         // 振幅

p.x += dir.x * a * cos(f);   // 横：峰に向かって寄る
p.y += a * sin(f);           // 縦
p.z += dir.y * a * cos(f);   // 横`} />
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">値</th><th className="p-2 text-left">意味</th><th className="p-2 text-left">変えるとどうなるか</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">向き</td><td className="p-2">波が進む方向</td><td className="p-2">向きの違う波を重ねると、峰が一直線に並ばなくなる</td></tr>
            <tr className="border-t border-border"><td className="p-2">波長</td><td className="p-2">峰から次の峰までの距離</td><td className="p-2">長いほど大きく、速いうねりになる</td></tr>
            <tr className="border-t border-border"><td className="p-2">尖り具合</td><td className="p-2">0（平ら）〜1（峰が一点に尖る）</td><td className="p-2">大きいほど峰が尖り、振幅も大きくなる</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        振幅を直接決めずに尖り具合から求めているのは、波長の違う波でも同じ感覚で形を調整できるようにするためです。
        速さの式<code>sqrt(9.8 / k)</code>は、深い水の波で成り立つ関係（重力加速度9.8m/s²と波数から速さが決まる）です。
        この編で物理の式をそのまま使うのはここだけで、長い波ほど速く進むという見え方がこれで揃います。座標の1単位を1mとして扱っています。
      </p>

      <InfoBox type="warning" title="式の上では1まで、重ねると1未満でも裏返る">
        <p>
          尖り具合は、波1本なら1まで使えます。1を超えると、峰で頂点が行き過ぎて面が裏返り、輪のような形になります。
          波を重ねたときは、それぞれの尖り具合の合計が1を超えると、峰が重なった場所で同じことが起きます。
          上のデモは、倍率が1のとき合計がちょうど1になるようにしてあります。1.2以上に上げると、大きな峰の先が裏返るのを確かめられます。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">波を重ねる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        波1本では、同じ形が規則正しく並ぶだけです。向きと波長の違う波を足し合わせると、峰の高さや並びが場所ごとに変わります。
        ずれは元の位置<code>p</code>から計算して足していきます。前の波で動いた後の位置を次の波に渡すと、式の前提が崩れて形が乱れます。
      </p>
      <CodeBlock language="js" title="波の一覧をuniformの配列で渡す" code={`const WAVES = [                              // 向きx・向きz・尖り具合・波長（m）
  new THREE.Vector4(1.0, 0.2, 0.40, 12.0),   // 大きなうねり
  new THREE.Vector4(0.7, 0.7, 0.30, 7.0),
  new THREE.Vector4(0.2, 1.0, 0.20, 4.0),
  new THREE.Vector4(-0.5, 0.9, 0.10, 2.5),   // 小さな波
];
// GLSL側は「uniform vec4 uWaves[4];」で受け取る
material.uniforms.uWaves = { value: WAVES };`} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        波長の長い波に大きな尖り具合を、短い波に小さな尖り具合を割り当てると、大きなうねりの上に小さな波が乗った形になります。
        波長が互いに整数倍にならないようにしておくと、同じ模様の繰り返しが目立ちにくくなります。
      </p>

      <InfoBox type="info" title="板の分割数は、いちばん短い波長で決まる">
        <p>
          頂点は板の分割の交点にしかありません。波長2.5mの波を表すには、その中に頂点が数個は必要です。
          このデモは40mの板を160分割しているので、頂点の間隔は0.25mです。分割が足りないと、短い波が折れ線に見えます。負荷との釣り合いは
          <Link href="/threejs/ocean/finish" className="text-primary underline mx-1">細部と仕上げ</Link>
          で確かめます。
        </p>
      </InfoBox>

      <div className="mt-8">
        <CodingChallenge
          title="頂点を横にも動かす"
          description="下の波は上下にしか動いていません。x方向のずれを足して、峰が尖るGerstner波にしてください。"
          preview
          initialCode={`const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdde6e8);
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 3, 14);
camera.lookAt(0, 0, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
const mat = new THREE.ShaderMaterial({
  wireframe: true,
  uniforms: { uTime: { value: 0 } },
  vertexShader: \`
    uniform float uTime;
    void main() {
      vec3 p = position;
      float k = 6.2831853 / 6.0;                // 波長6m
      float f = k * (position.x - sqrt(9.8 / k) * uTime);
      float a = 0.8 / k;                        // 尖り具合0.8
      p.y += a * sin(f);
      p.x += a * 0.0;   // 0.0を書き換える
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }\`,
  fragmentShader: \`void main() { gl_FragColor = vec4(0.1, 0.4, 0.6, 1.0); }\`,
});
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(24, 6, 96, 4).rotateX(-Math.PI / 2), mat));
renderer.setAnimationLoop((ms) => {
  mat.uniforms.uTime.value = ms / 1000;
  renderer.render(scene, camera);
});`}
          answer={`p.x += a * cos(f);`}
          keywords={["cos(f)"]}
          hints={["縦がsin(f)なら、横は4分の1周期ずれたcos(f)。この2つで頂点が円を描きます"]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="波を4本重ねたら、大きな峰の先が輪のように裏返って見えました。最初に確かめるのはどれでしょうか？"
          options={[
            { label: "板の分割数を増やす" },
            { label: "4本の尖り具合の合計が1を超えていないか", correct: true },
            { label: "波長をすべて同じにする" },
          ]}
          explanation="峰が重なった場所では、横のずれも足し合わされます。尖り具合の合計が1を超えると、頂点が峰を行き過ぎて面が裏返ります。分割数を増やしても、裏返った形がなめらかになるだけです。"
        />
      </div>
    </PageLayout>
  );
}
