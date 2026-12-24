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
import { excerpt } from "@/features/threejs/excerpt";
import { BLOCK, OCEAN_STAGE, WAVES } from "./snippets";

const surface = (steep: number, count: number, horizontal: boolean, grid: boolean) => `${OCEAN_STAGE}${WAVES}${BLOCK}
const STEEP = ${steep};          // 尖り具合の合計
const COUNT = ${count};           // 重ねる波の数（1〜16）
const HORIZONTAL = ${horizontal};   // 頂点を横にも動かす（falseなら上下だけ＝sin波）
const GRID = ${grid};        // 動く前の位置に引いた、1mごとの線を表示する
const SEGMENTS = 240;       // 板の一辺の分割数

const uniforms = {
  uTime: { value: 0 }, uSteep: { value: steepScale(STEEP, COUNT) }, uCount: { value: COUNT }, uWaves: { value: WAVES },
  uHorizontal: { value: HORIZONTAL ? 1 : 0 }, uGrid: { value: GRID ? 1 : 0 },
};
const mat = new THREE.ShaderMaterial({
  uniforms,
  vertexShader: MOVE_GLSL + \`
    varying vec3 vW;   // 波で動いた後の位置
    varying vec2 vP;   // 動く前の位置
    void main() {
      vec3 n;
      vP = position.xz;
      vW = moved(position, n);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(vW, 1.0);
    }\`,
  fragmentShader: LOOK_GLSL + \`
    uniform float uGrid;
    varying vec3 vW;
    varying vec2 vP;
    void main() {
      // 法線は前の編と同じく、画素の差分から作る（次のページで別の求め方と比べる）
      vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); if (n.y < 0.0) n = -n;
      vec2 away = abs(fract(vP - 0.5) - 0.5) / fwidth(vP);   // いちばん近い線まで、何画素あるか
      float line = 1.0 - min(min(away.x, away.y), 1.0);
      gl_FragColor = vec4(mix(water(vW, n), vec3(0.9, 1.0, 1.0), line * uGrid * 0.65), 1.0);
    }\`,
});
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS).rotateX(-Math.PI / 2), mat));
addWalls(uniforms, SEGMENTS);
onFrame.push((t) => { uniforms.uTime.value = t; });
`;

export default function OceanGerstnerPage() {
  const [steep, setSteep] = useState(0.7);
  const [count, setCount] = useState(4);
  const [horizontal, setHorizontal] = useState(true);
  const [grid, setGrid] = useState(false);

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
        pausable
        code={surface(steep, count, horizontal, grid)}
        height={400}
        controls={
          <>
            <ParameterSlider label="尖り具合" value={steep} min={0.2} max={1.4} step={0.1} onChange={setSteep} />
            <ParameterSlider label="重ねる波の数" value={count} min={1} max={16} step={1} unit="本" onChange={setCount} />
            <div className="flex flex-wrap gap-2">
              <Toggle label="横にも動かす" value={horizontal} onChange={setHorizontal} />
              <Toggle label="格子を表示" value={grid} onChange={setGrid} />
            </div>
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        値を変えると、デモは最初の向きと時刻から描き直されます。「止める」を押した状態で2つの設定を行き来すると、同じ瞬間の波で見比べられます。
        「横にも動かす」をオフにすると、同じ波がsin波になります。「格子を表示」は、動く前の位置に引いた1mごとの線です。
        オンにして見比べると、Gerstner波では峰のあたりで線の間隔が詰まっているのが分かります。
        「重ねる波の数」を1本にすると波1本の形を、16本まで増やすと海らしい不規則さを確かめられます。デモは、40m四方の海を水槽のように切り出して表示しています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">波1本の式</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        波1本は、進む向き・波長・尖り具合の3つで決まります。頂点が波のどの位置にいるかを表す値<code>theta</code>を作り、縦には<code>sin(theta)</code>、横には<code>cos(theta)</code>で動かします。
      </p>
      <CodeBlock language="glsl" title="波1本ぶんの、頂点のずれ" code={`float k = 6.2831853 / wavelength;                  // 波数：1m進むごとに増えるラジアン
float omega = sqrt(9.8 * k);                       // 角振動数：1秒ごとに増えるラジアン
float theta = k * dot(dir, p.xz) - omega * uTime;  // 波のどの位置にいるか
float a = steep / k;                               // 振幅

p.x += dir.x * a * cos(theta);   // 横：峰に向かって寄る
p.y += a * sin(theta);           // 縦
p.z += dir.y * a * cos(theta);   // 横`} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        資料によっては、縦を<code>cos</code>、横を<code>-sin</code>で書いています。波の始まる位置が4分の1周期ずれるだけで、波の形は同じです。
      </p>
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
        角振動数の式<code>sqrt(9.8 * k)</code>は、深い水の波で成り立つ関係（重力加速度9.8m/s²と波数から、揺れの速さが決まる）です。
        波が進む速さは<code>omega / k</code>、つまり<code>sqrt(9.8 / k)</code>になります。物理の式をそのまま使うので、長い波ほど速く進むという見え方が揃います。この編の後半では、空の色や波の強さにも物理の式を使います。座標の1単位を1mとして扱っています。
      </p>

      <InfoBox type="warning" title="波1本なら1まで、重ねるときは合計で考える">
        <p>
          尖り具合は、波1本なら1まで使えます。1を超えると、峰で頂点が行き過ぎて面が裏返り、輪のような形になります。
          波を重ねたときは、尖り具合の合計が1までなら裏返りません。1を超えると、峰が重なった場所で同じことが起きはじめます。向きの違う波では、横のずれの向きがそろわない分、起きはじめる合計は1より少し大きくなります。
        </p>
        <p>
          上のデモの「尖り具合」は、重ねた波の合計です。「重ねる波の数」を1本にして1.2以上に上げると、峰の先が裏返った筋が見えます。
          2本にすると、筋は峰が重なった場所だけに減り、4本以上では、このデモの範囲ではほとんど出なくなります。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">波を重ねる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        波1本では、同じ形が規則正しく並ぶだけです。向きと波長の違う波を足し合わせると、峰の高さや並びが場所ごとに変わります。
        ずれは元の位置<code>p</code>から計算して足していきます。前の波で動いた後の位置を次の波に渡すと、式の前提が崩れて形が乱れます。
      </p>
      <CodeBlock language="js" title="波の一覧と、尖り具合の割り振り" code={excerpt(WAVES, "const WAVES = [", "const steepScale")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        波長の長い波に大きな尖り具合を、短い波に小さな尖り具合を割り当てると、大きなうねりの上に小さな波が乗った形になります。
        最初の4本は手で決め、5本目からは波長を少しずつ短くしながら、向きを風下の周りに散らしています。
        波長が互いに整数倍にならないようにしておくと、同じ模様の繰り返しが目立ちにくくなります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        波の一覧は、<code>uniform vec4 uWaves[16];</code>という配列でシェーダーに渡します。頂点シェーダーの中では、この配列を順番に取り出して、波1本ぶんのずれを足していきます。
      </p>

      <InfoBox type="info" title="板の分割数は、いちばん短い波長で決まる">
        <p>
          頂点は板の分割の交点にしかありません。いちばん短い約1.4mの波を表すには、その中に頂点が数個は必要です。
          このデモは40mの板を240分割しているので、頂点の間隔は約0.17mです。分割が足りないと、短い波が折れ線に見えます。負荷との釣り合いは
          <Link href="/threejs/ocean/finish" className="text-primary underline mx-1">細部と仕上げ</Link>
          で確かめます。
        </p>
      </InfoBox>

      <div className="mt-8">
        <CodingChallenge
          title="頂点を横にも動かす"
          description="下の波は上下にしか動いていません。x方向のずれを足して、峰が尖るGerstner波にしてください。"
          preview
          edits={["p.x += a * 0.0;"]}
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
      float theta = k * position.x - sqrt(9.8 * k) * uTime;
      float a = 0.8 / k;                        // 尖り具合0.8
      p.y += a * sin(theta);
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
          answer={`p.x += a * cos(theta);`}
          keywords={["cos(theta)"]}
          hints={["縦がsin(theta)なら、横は4分の1周期ずれたcos(theta)。この2つで頂点が円を描きます"]}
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
          explanation="峰が重なった場所では、横のずれも足し合わされます。尖り具合の合計が1を超えると、頂点が峰を行き過ぎて、面が裏返ることがあります。分割数を増やしても、裏返った形がなめらかになるだけです。"
        />
      </div>
    </PageLayout>
  );
}
