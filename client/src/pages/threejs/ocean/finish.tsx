import { useState } from "react";
import { Link } from "wouter";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import Quiz from "@/components/Quiz";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import Demo, { Toggle } from "@/features/threejs/Demo";
import { excerpt } from "@/features/threejs/excerpt";
import { REDUCED_MOTION_QUERY } from "@/features/threejs/useDemoChannel";
import { CLOUDS, NOISE, OCEAN_STAGE, oceanScene } from "./snippets";

const finished = (detail: boolean, segments: number, fullRes: boolean, motion: boolean) => `${OCEAN_STAGE}
view.r = 14; view.phi = 1.42; view.theta = 0.5; view.target.set(0, 1.6, 0); placeCamera();
const FULL_RES = ${fullRes};   // 端末の解像度で描く（falseなら縦横とも半分）
const MOTION = ${motion};     // 波を動かす（falseなら止めた1枚を描く）
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio) * (FULL_RES ? 1 : 0.5));
${oceanScene({ segments, steep: 0.9, reflect: true, foam: true, foamAt: 0.35, tone: true, detail })}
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

/** 本文に抜き出すための、設定を固定したコード */
const SAMPLE = finished(true, 192, true, true);

export default function OceanFinishPage() {
  const [detail, setDetail] = useState(true);
  const [segments, setSegments] = useState(192);
  const [fullRes, setFullRes] = useState(true);
  // OSで動きを減らす設定にしている読者には、止めた状態から見せる
  const [motion, setMotion] = useState(() => typeof window === "undefined" || !window.matchMedia(REDUCED_MOTION_QUERY).matches);

  return (
    <PageLayout>
      <h1 className="mb-6">細部と仕上げ</h1>

      <WhyNowBox tags={["GLSLのノイズ", "さざ波", "分割数と解像度", "動きを減らす設定"]}>
        <p>
          ここまでの海は、遠目には海に見えますが、近くで見ると面がつるりとしています。波を増やして細部を作ると頂点が足りなくなるので、細かい起伏は頂点を動かさず、法線だけを揺らして作ります。
          あわせて、端末ごとの負荷と、動きを控えたい人への配慮を入れて、試作として人に見せられる状態にします。
        </p>
      </WhyNowBox>

      <Demo
        title="細部・分割数・解像度・動きの切り替え"
        code={finished(detail, segments, fullRes, motion)}
        height={420}
        controls={
          <>
            <div className="flex flex-wrap gap-2">
              <Toggle label="細部（さざ波・泡の模様・雲）" value={detail} onChange={setDetail} />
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
        では、島の高さをGLSLのノイズで計算し、1枚の画像に残しました。ここでは、海面の細かい模様を、描くたびに画素ごとに計算します。
        格子の角に乱数を置き、その間をなめらかにつなぎ、細かさを倍にしながら重ねる（fbm）という手順は同じです。
      </p>
      <CodeBlock language="glsl" title="乱数・ノイズ・fbm" code={excerpt(NOISE, "float hash", "return s;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        重ねるたびに掛けている<code>mat2(1.6, 1.2, -1.2, 1.6)</code>は、座標を2倍に細かくしながら、向きも約37度回す行列です。
        回さずに重ねると、4回とも格子の縦横が揃い、模様に縦横の筋が残ります。
      </p>
      <InfoBox type="warning" title="式は同じでも、模様が端末で変わることがある">
        <p>
          <code>fract(sin(…) * 43758.5453)</code>は、大きな数の小数部分を乱数の代わりに使う書き方です。短く書けるので広く使われています。
          ただし<code>sin</code>の計算の細かい桁はGPUによって違うため、一部の端末では模様が変わったり、縞が出たりすることがあります。
          試作の段階ではこの書き方で進め、複数の端末で揃える必要が出たら、整数の演算で作る乱数や、ノイズを焼いた画像に替えます。
          整数の演算で作る例は、次の
          <Link href="/threejs/ocean/sky" className="text-primary underline mx-1">空と雲を計算で描く</Link>
          のデモの下に折りたたんである、「雲」の部品（<code>pcg3</code>）にあります。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">さざ波：法線だけを揺らす</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ノイズを小さな起伏の高さとみなし、
        <Link href="/threejs/ocean/normals" className="text-primary underline mx-1">波の法線と光</Link>
        で扱った有限差分で傾きを求めて、Gerstner波の法線に足します。頂点は動かさないので、板の分割数に関係なく細かい模様が出ます。
        座標に時刻を足して、ノイズ全体をゆっくり流しています。
      </p>
      <CodeBlock language="glsl" title="ノイズの傾きで法線を傾ける" code={excerpt(SAMPLE, "vec2 p = vP * 1.4", "n = normalize(n + vec3(dx")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>0.13</code>がさざ波の強さです。<code>near</code>は、カメラから離れるほど小さくなる係数です。
        遠くの海面では、ノイズの模様が画面の1画素より細かくなります。そのまま法線を揺らすと、隣り合う画素の明るさがばらばらになり、動かしたときにちらつきます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「細部」のオンとオフを見比べると、オンのときは、映り込む空の輪郭が細かく崩れ、太陽の反射が粒になって散るのが分かります。
        泡も、同じノイズでしきい値をずらして縁を不揃いにし、中に穴をあけています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        法線だけを揺らす方法には限界があります。面の輪郭は変わらないので、水平線ぎりぎりの低い視点では、波の縁がなめらかなままに見えます。
        近くで見せる場面が多いなら、Gerstner波の本数を増やして頂点も動かします。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">同じノイズで、薄い雲を足す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        空の高い所に水平な板があると考え、視線がその板に当たる場所のノイズを、雲の濃さとして使います。
        雲を足した関数を、背景と映り込みの両方で使うので、海面にも雲が映ります。
      </p>
      <CodeBlock language="glsl" title="視線が板に当たる場所のノイズを、雲の濃さにする" code={excerpt(CLOUDS, "vec3 skyWithClouds", "  }")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この雲は板に描いた模様なので、厚みはありません。雲の中を光が通る様子まで計算する方法は、次のページで扱います。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">負荷を決める2つの数</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        デモの左上に、三角形の数・描く画素の数・fpsを出しています。分割数と解像度を切り替えて、どちらが効くかを確かめてください。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        海面は、カメラを中心に700m先まで広げた1枚の板です。均等に分割すると、遠くの三角形は1画素より小さくなり、手前は粗くなります。
        そこで頂点シェーダーの中で、手前ほど頂点を密に、遠くほど粗く並べ直しています。頂点の間隔より短い波は折れ線になるだけなので、その場所では形に足しません。
        次のコードの<code>{"${SEGMENTS}"}</code>の所には、JavaScriptの側で板の分割数が入ります。
      </p>
      <CodeBlock language="glsl" title="手前ほど頂点を密に並べる" code={excerpt(SAMPLE, "float r = max(abs(position.x)", "vW = oceanAt(")} />
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">数</th><th className="p-2 text-left">増やすもの</th><th className="p-2 text-left">どの計算が増えるか</th><th className="p-2 text-left">下げたときの見え方</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">三角形の数</td><td className="p-2">板の分割数（2倍にすると4倍）</td><td className="p-2">頂点シェーダー（波の形）</td><td className="p-2">短い波が形から外れ、波の輪郭が単調になる</td></tr>
            <tr className="border-t border-border"><td className="p-2">画素の数</td><td className="p-2">表示の大きさと<code>setPixelRatio</code></td><td className="p-2">フラグメントシェーダー（波の法線・空・ノイズ）</td><td className="p-2">全体が少しぼやける</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この海は、fbmを画素ごとに7回呼んでいます（さざ波に3回、映り込む雲に3回、泡に1回）。1回のfbmはノイズを4回重ねます。
        さらに、頂点が粗い遠くでも短い波の陰影が出るように、法線のための16本の波を、頂点ではなく画素ごとに計算しています。画素あたりの計算が多いので、画素の数の影響を強く受けます。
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
      <p className="text-muted-foreground mb-4 leading-relaxed">
        設定がオフの人にも、止める手段は要ります。Webアクセシビリティの指針（WCAG 2.2の達成基準2.2.2、レベルA）は、自動で始まり、5秒より長く続き、ほかの内容と並んで表示される動きに、一時停止・停止・非表示のどれかを用意するよう求めています。
        その動きが欠かせない場合は例外です。この編のほかのページで、デモの上に「止める」のボタンを置いているのは、このためです。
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
        ここまでで作ったのは、16本の波を足し合わせる海です。試作や背景には十分ですが、波の本数が少ないので、長く見ていると同じ形の繰り返しに気づきます。
        この編の後半では、空・波・海面の光・画面への出し方を1つずつ、ゲームや映画で使われている方法に置き換え、船を浮かべるところまで進めます。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">方法</th><th className="p-2 text-left">仕組み</th><th className="p-2 text-left">向いている場面</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">Gerstner波の足し合わせ（ここまで）</td><td className="p-2">数本〜数十本の波を、頂点シェーダーで直接足す</td><td className="p-2">試作、背景、仕組みを理解したいとき</td></tr>
            <tr className="border-t border-border"><td className="p-2"><Link href="/threejs/ocean/fft" className="text-primary underline">FFTの海</Link></td><td className="p-2">風の強さから数万本ぶんの波の強さを決め、高速フーリエ変換でまとめて高さの画像にする</td><td className="p-2">海が主役で、近くでも遠くでも繰り返しを見せたくないとき</td></tr>
            <tr className="border-t border-border"><td className="p-2">Three.jsのaddonsの<code>Water</code></td><td className="p-2">シーンを上下逆さまにもう一度描いて映り込みを作り、法線は画像から読む</td><td className="p-2">船や建物を水面に映したいとき</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        FFTの海は、Jerry Tessendorfが2001年の講義資料「Simulating Ocean Water」でまとめた方法で、映画やゲームで広く使われています。
        波の式の考え方はGerstner波と同じで、足し合わせる本数と計算の方法が違います。
      </p>
      <InfoBox type="info" title="このサイトのプレビューでは、WaterとSkyを読み込めない">
        <p>
          このサイトのプレビューは、Three.js 0.160.1の本体と、<code>OrbitControls</code>など一部のaddonsを読み込んでいます。<code>Water</code>と<code>Sky</code>は入っていないので、この編ではすべてシェーダーを自分で書きました。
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
            { label: "波の動きを遅くする" },
          ]}
          explanation="分割数を下げても変わらないなら、重いのは頂点シェーダーではなくフラグメントシェーダーです。この海は画素ごとに波とノイズを何度も計算しているので、描く画素の数を減らすのが効きます。動きを遅くしても、1枚を描くための計算の量は変わりません。"
        />
      </div>
    </PageLayout>
  );
}
