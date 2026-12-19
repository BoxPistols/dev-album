import { useState } from "react";
import { Link } from "wouter";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import Quiz from "@/components/Quiz";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import Demo, { Toggle } from "@/features/threejs/Demo";
import { OCEAN_STAGE, oceanScene } from "./snippets";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const finished = (ripple: boolean, segments: number, fullRes: boolean, motion: boolean) => `${OCEAN_STAGE}
view.r = 20; view.phi = 1.48; view.theta = 0.35; view.target.set(0, 1.5, 0); placeCamera();
const FULL_RES = ${fullRes};   // 端末の解像度で描く（falseなら等倍）
const MOTION = ${motion};     // 波を動かす（falseなら止めた1枚を描く）
renderer.setPixelRatio(FULL_RES ? Math.min(2, window.devicePixelRatio) : 1);
${oceanScene({ segments, steep: 0.8, reflect: true, foam: true, foamAt: 0.6, tone: true, ripple })}
// ---- 計測：三角形の数・描く画素の数・fpsを左上に出す ----
const hud = document.createElement('div');
hud.style.cssText = 'position:fixed;left:8px;top:8px;font:12px monospace;color:#fff;background:rgba(0,0,0,.6);padding:4px 8px;border-radius:4px';
document.body.appendChild(hud);
let frames = 0, since = 0;
onFrame.push((t) => {
  shared.uTime.value = MOTION ? t : 12;   // 止めるときは、時刻を固定する
  frames++;
  if (t - since >= 0.5) {
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    hud.textContent = '三角形 ' + renderer.info.render.triangles.toLocaleString() + ' / 画素 ' + (size.x * size.y).toLocaleString() + ' / ' + Math.round(frames / (t - since)) + 'fps';
    frames = 0; since = t;
  }
});
`;

export default function OceanFinishPage() {
  const [ripple, setRipple] = useState(true);
  const [segments, setSegments] = useState(192);
  const [fullRes, setFullRes] = useState(true);
  // OSで動きを減らす設定にしている読者には、止めた状態から見せる
  const [motion, setMotion] = useState(() => typeof window === "undefined" || !window.matchMedia(REDUCED_MOTION_QUERY).matches);

  return (
    <PageLayout>
      <h1 className="mb-6">細部と仕上げ</h1>

      <WhyNowBox tags={["GLSLのノイズ", "fbm", "分割数と解像度", "動きを減らす設定"]}>
        <p>
          ここまでの海は、遠目には海に見えますが、近くで見ると面がつるりとしています。波を増やして細部を作ると頂点が足りなくなるので、細かい起伏は頂点を動かさず、法線だけを揺らして作ります。
          あわせて、端末ごとの負荷と、動きを控えたい人への配慮を入れて、試作として人に見せられる状態にします。
        </p>
      </WhyNowBox>

      <Demo
        title="さざ波・分割数・解像度・動きの切り替え"
        code={finished(ripple, segments, fullRes, motion)}
        height={360}
        controls={
          <>
            <div className="flex flex-wrap gap-2">
              <Toggle label="さざ波" value={ripple} onChange={setRipple} />
              <Toggle label="端末の解像度で描く" value={fullRes} onChange={setFullRes} />
              <Toggle label="波を動かす" value={motion} onChange={setMotion} />
            </div>
            <ParameterSlider label="板の分割数" value={segments} min={32} max={256} step={32} onChange={setSegments} />
          </>
        }
      />

      <h2 className="text-2xl font-bold mt-10 mb-4">ノイズをGLSLで書く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <Link href="/threejs/game-dev/terrain" className="text-primary underline mx-1">地形と空の環境</Link>
        では、ノイズをJavaScriptで計算して頂点の高さに使いました。同じ考え方をGLSLで書くと、画素ごとに計算できます。
        格子の角に乱数を置き、その間をなめらかにつなぎ、細かさを倍にしながら重ねる（fbm）という手順は同じです。
      </p>
      <CodeBlock language="glsl" title="乱数・ノイズ・fbm" code={`// 座標から、0〜1のばらばらな値を作る
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// 格子の4つの角の値を、なめらかにつなぐ
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// 細かさを倍、強さを半分にしながら4回重ねる
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.0; a *= 0.5; }
  return s;
}`} />
      <InfoBox type="warning" title="式は同じでも、模様が端末で変わることがある">
        <p>
          <code>fract(sin(…) * 43758.5453)</code>は、大きな数の小数部分を乱数の代わりに使う書き方です。短く書けるので広く使われています。
          ただし<code>sin</code>の計算の細かい桁はGPUによって違うため、一部の端末では模様が変わったり、縞が出たりすることがあります。
          試作の段階ではこの書き方で進め、複数の端末で揃える必要が出たら、整数の演算で作る乱数や、ノイズを焼いた画像に替えます。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">さざ波：法線だけを揺らす</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ノイズを小さな起伏の高さとみなし、
        <Link href="/threejs/ocean/normals" className="text-primary underline mx-1">波の法線と光</Link>
        で扱った有限差分で傾きを求めて、Gerstner波の法線に足します。頂点は動かさないので、板の分割数に関係なく細かい模様が出ます。
        座標に時刻を足して、ノイズ全体をゆっくり流しています。
      </p>
      <CodeBlock language="glsl" title="ノイズの傾きで法線を傾ける" code={`vec2 p = vW.xz * 1.4 + uTime * vec2(0.35, 0.2);   // 細かさと、流れる速さ
float e = 0.06, h = fbm(p);
float dx = h - fbm(p + vec2(e, 0.0));             // xに進んだときの高さの差
float dz = h - fbm(p + vec2(0.0, e));             // zに進んだときの高さの差
n = normalize(n + vec3(dx, 0.0, dz) / e * 0.22);   // 0.22は、さざ波の強さ`} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        デモのコードでは、この強さにカメラからの距離に応じた係数を掛けて、遠くほど弱めています。
        遠くの海面では、ノイズの模様が画面の1画素より細かくなります。そのまま法線を揺らすと、隣り合う画素の明るさがばらばらになり、動かしたときにちらつきます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「さざ波」をオフにして見比べると、映り込む空の輪郭が細かく崩れ、太陽の反射が粒になって散るのが分かります。
        泡の縁も、同じノイズでしきい値をずらして不揃いにしています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        法線だけを揺らす方法には限界があります。面の輪郭は変わらないので、水平線ぎりぎりの低い視点では、波の縁がなめらかなままに見えます。
        近くで見せる場面が多いなら、Gerstner波の本数を増やして頂点も動かします。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">負荷を決める2つの数</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        デモの左上に、三角形の数・描く画素の数・fpsを出しています。分割数と解像度を切り替えて、どちらが効くかを確かめてください。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">数</th><th className="p-2 text-left">増やすもの</th><th className="p-2 text-left">どの計算が増えるか</th><th className="p-2 text-left">下げたときの見え方</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">三角形の数</td><td className="p-2">板の分割数（2倍にすると4倍）</td><td className="p-2">頂点シェーダー（Gerstner波）</td><td className="p-2">短い波が折れ線になる</td></tr>
            <tr className="border-t border-border"><td className="p-2">画素の数</td><td className="p-2">表示の大きさと<code>setPixelRatio</code></td><td className="p-2">フラグメントシェーダー（空・ノイズ）</td><td className="p-2">全体が少しぼやける</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この海は、fbmを画素ごとに4回呼んでいます（法線に3回、泡に1回）。1回のfbmはノイズを4回重ねるので、画素あたりの計算が多く、画素の数の影響を強く受けます。
        画素の比率が3の端末でそのまま描くと、等倍の9倍の画素を計算します。<code>Math.min(2, window.devicePixelRatio)</code>で上限を付けておくのは、このためです。
      </p>
      <InfoBox type="warning" title="fpsは、手元の端末の値でしかない">
        <p>
          ブラウザーは画面の更新に合わせて描くので、fpsは多くの画面で60が上限になり、それ以上は余裕があっても数字に表れません。
          手元で60fpsが出ていても、余裕がどれだけあるかは分かりません。分割数や解像度を上げていき、60を割りはじめる所を探すと、余裕の大きさがつかめます。
          計測の方法は
          <Link href="/threejs/dataviz/performance" className="text-primary underline mx-1">測って軽くする</Link>
          で詳しく扱っています。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">動きを減らす設定に従う</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        大きく揺れ続ける画面は、人によってはめまいや吐き気の原因になります。OSには動きを減らす設定があり、Webページからは<code>prefers-reduced-motion</code>で読み取れます。
        この設定がオンのときは、波を止めた1枚を見せ、動かすかどうかを本人が選べるようにします。このページのデモも、設定がオンなら「波を動かす」がオフの状態から始まります。
      </p>
      <CodeBlock language="js" title="設定を読み、途中で変えられたら追従する" code={`const query = window.matchMedia('(prefers-reduced-motion: reduce)');
let motion = !query.matches;
query.addEventListener('change', (e) => { motion = !e.matches; });

renderer.setAnimationLoop((ms) => {
  if (motion) material.uniforms.uTime.value = ms / 1000;   // 止めるときは、時刻を進めない
  renderer.render(scene, camera);
});`} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        止めている間は、毎フレーム描き直す必要もありません。カメラを動かしたときだけ描くようにすると、電池の消費も抑えられます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">この先に進むなら</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この編で作ったのは、波を数本足し合わせる海です。試作や背景には十分ですが、波の本数が少ないので、長く見ていると同じ形の繰り返しに気づきます。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">方法</th><th className="p-2 text-left">仕組み</th><th className="p-2 text-left">向いている場面</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">Gerstner波の足し合わせ（この編）</td><td className="p-2">数本〜数十本の波を、頂点シェーダーで直接足す</td><td className="p-2">試作、背景、仕組みを理解したいとき</td></tr>
            <tr className="border-t border-border"><td className="p-2">FFTの海</td><td className="p-2">風の強さから数千本ぶんの波の強さを決め、高速フーリエ変換でまとめて高さの画像にする</td><td className="p-2">海が主役で、近くでも遠くでも繰り返しを見せたくないとき</td></tr>
            <tr className="border-t border-border"><td className="p-2">Three.jsのaddonsの<code>Water</code></td><td className="p-2">シーンを上下逆さまにもう一度描いて映り込みを作り、法線は画像から読む</td><td className="p-2">船や建物を水面に映したいとき</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        FFTの海は、Jerry Tessendorfが2001年の講義資料「Simulating Ocean Water」でまとめた方法で、映画やゲームで広く使われています。
        波の式の考え方はGerstner波と同じで、足し合わせる本数と計算の方法が違います。
      </p>
      <InfoBox type="info" title="このサイトのプレビューでは、addonsを読み込めない">
        <p>
          このサイトのプレビューは、Three.js 0.160.1の本体だけを読み込んでいます。<code>Water</code>・<code>Sky</code>・<code>OrbitControls</code>などのaddonsは入っていないので、この編ではすべてシェーダーを自分で書きました。
          自分のプロジェクトでは、次のように読み込めます。
        </p>
      </InfoBox>
      <CodeBlock language="js" title="自分のプロジェクトでaddonsを使う" code={`import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';   // 映り込みのある水面
import { Sky } from 'three/addons/objects/Sky.js';       // 大気の散乱を計算する空`} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        addonsの<code>Water</code>も、法線・フレネル・太陽の反射を組み合わせて作られています。この編の内容が分かっていれば、ソースを読んで自分の海に必要な部分だけを取り入れられます。
      </p>

      <div className="mt-8">
        <Quiz
          question="スマートフォンで海の表示が重くなりました。板の分割数を半分にしても、fpsはほとんど変わりません。次に試すのはどれでしょうか？"
          options={[
            { label: "板の分割数をさらに半分にする" },
            { label: "setPixelRatioの上限を下げて、描く画素の数を減らす", correct: true },
            { label: "Gerstner波の本数を減らす" },
          ]}
          explanation="分割数を下げても変わらないなら、重いのは頂点シェーダーではなくフラグメントシェーダーです。この海は画素ごとにノイズを何度も計算しているので、描く画素の数を減らすのが効きます。Gerstner波の本数は頂点シェーダーの負荷なので、ここでは効きません。"
        />
      </div>
    </PageLayout>
  );
}
