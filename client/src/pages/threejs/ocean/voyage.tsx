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
import { SEA, seaDemo } from "@/features/threejs/sea";

const DEMO = seaDemo("voyage");

interface Weather {
  /** 太陽の高さと方位（度） */
  sun: number;
  azimuth: number;
  /** 雲の量（0〜100）。デモには0〜1に直して渡す */
  cover: number;
  haze: number;
  /** 風速（m/s）と、風が吹き渡る距離（km） */
  wind: number;
  fetch: number;
  /** うねりの高さ（m） */
  swell: number;
}

const NOON: Weather = { sun: 38, azimuth: 60, cover: 25, haze: 1, wind: 9, fetch: 90, swell: 1.6 };
const WEATHERS: readonly { name: string; values: Weather }[] = [
  { name: "昼", values: NOON },
  { name: "朝", values: { sun: 9, azimuth: 150, cover: 20, haze: 2.4, wind: 4, fetch: 60, swell: 0.6 } },
  { name: "夕方", values: { sun: 4, azimuth: 118, cover: 35, haze: 1.3, wind: 7, fetch: 90, swell: 1.2 } },
  { name: "荒れた海", values: { sun: 30, azimuth: 60, cover: 90, haze: 2, wind: 18, fetch: 140, swell: 3 } },
];

export default function OceanVoyagePage() {
  const [weather, setWeather] = useState(NOON);
  const [speed, setSpeed] = useState(3.6);
  const change = (key: keyof Weather) => (value: number) => setWeather({ ...weather, [key]: value });

  return (
    <PageLayout>
      <h1 className="mb-6">船を浮かべて仕上げる</h1>

      <WhyNowBox tags={["浮力", "GPUからの読み戻し", "平面の映り込み", "負荷の配分"]}>
        <p>
          空・波・光・仕上げがそろいました。最後に、海の上に物を置きます。船を1艘浮かべるだけで、海との関わりがいくつも必要になります。
          波に合わせて揺れる、水面に姿が映る、通った後に泡が残る。このページでは、この3つを足して1つの場面に仕上げ、最後に負荷の配り方を整理します。
        </p>
      </WhyNowBox>

      <Demo
        title="天候を選んで、船を走らせる"
        code={DEMO}
        height={480}
        params={{ ...weather, cover: weather.cover / 100, speed }}
        controls={
          <>
            <div role="group" aria-label="天候" className="flex flex-wrap gap-2">
              {WEATHERS.map(({ name, values }) => (
                // スライダーで値を動かすと、どのボタンも選ばれていない表示になる
                <Toggle key={name} label={name} value={weather === values} onChange={() => setWeather(values)} />
              ))}
            </div>
            <ParameterSlider label="太陽の高さ" value={weather.sun} min={1} max={60} step={1} unit="度" onChange={change("sun")} />
            <ParameterSlider label="雲の量" value={weather.cover} min={0} max={100} step={5} onChange={change("cover")} />
            <ParameterSlider label="風速" value={weather.wind} min={2} max={18} step={1} unit="m/s" onChange={change("wind")} />
            <ParameterSlider label="船の速さ" value={speed} min={0} max={6} step={0.4} unit="m/s" onChange={setSpeed} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        天候のボタンは、空・雲・波の値をまとめて切り替えます。ドラッグするまでは、カメラが船の周りをゆっくり回ります。
        「夕方」を選び、船の奥に太陽が来る向きにすると、帆を透けた光と、水面に伸びる太陽の反射が一緒に見えます。
        「荒れた海」では、船が波に乗り上げて傾きます。船の速さを0にすると、船首の波と航跡が消えます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">波の高さを、GPUから受け取る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        Gerstner波の海なら、同じ式をJavaScriptでも計算すれば、船の下の波の高さが分かります。FFTの波はGPUの画像の中にしか無いので、必要な点だけを読み取って受け取ります。
        このデモが調べるのは、船首・船尾・左右・中央の5か所です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        注意が要るのは、受け取り方です。GPUの仕事は順番待ちの列に並んでいて、画素を読む命令は、その列がすべて終わるまでJavaScriptを止めます。5画素を読むだけでも、毎フレーム待たされます。
        そこで、結果を置く場所を用意して書き込みを頼んでおき、できあがったのを確かめてから、後のフレームで受け取ります。
      </p>
      <CodeBlock language="js" title="待たずに受け取る" code={excerpt(SEA.boat, "function readHeights(first)", "gl.flush();") + "\n}"} />
      <InfoBox type="info" title="結果が何フレーム後に届くかは、決まっていない">
        <p>
          仕様では、頼んだ書き込みがいつ終わるかは定められていません。端末やそのときの負荷によって、次のフレームのことも、数フレーム後のこともあります。
          理由は、GPUの仕事の進み具合が環境ごとに違うためです。届くまでは前の値を使い続ける作りにしておくと、どの端末でも動きが途切れません。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">重さのある動きにする</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        受け取った高さをそのまま船の位置にすると、紙の船のように波へ張り付いて見えます。重さのある船は、波より少し遅れて持ち上がり、行きすぎてから戻ります。
        目標の高さへばねで引き、速さに応じた抵抗を掛けると、この動きになります。
      </p>
      <CodeBlock language="js" title="高さ・前後の傾き・左右の傾きを、それぞれのばねで追いかける" code={excerpt(SEA.boat, "const goal = {", "};") + "\n" + excerpt(SEA.boat, "m.vy += ((goal.y", "m.vRoll += ((goal.roll")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        前後の傾きは船首と船尾の高さの差から、左右の傾きは左と右の高さの差から求めます。左から右を引くのは、船首の向きを軸にした正の回転が、右側を下げる向きだからです。掛けている数（14と5など）は、ばねの強さと抵抗です。
        大きな船にするなら、ばねを弱くして、ゆっくり揺れるようにします。届く値が1、2フレーム古くても、このばねが間をなめらかにつなぎます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">水面に、船を映す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        海面が映しているのは、あらかじめ描いた空の画像です。船はその画像に入っていないので、別に描いておく必要があります。
        水面を鏡と考え、カメラを水面の反対側へ折り返した位置に置いて船だけを描くと、水面に映るはずの姿が得られます。
      </p>
      <CodeBlock language="js" title="水面で折り返した位置から、船だけを描く" code={excerpt(SEA.boat, "mirrorCamera.position.set(", "mirrorCamera.updateMatrixWorld();")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水面は平らではないので、この画像をそのまま重ねると、ガラスの床に映ったように見えます。波の傾きで曲がった反射の光が、船のどこに当たるかを求めてから画像を引き、傾きのばらつきの分だけぼかします。
        映り込みが波で途切れ、下へ伸びて見えるのは、この2つの処理によるものです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        映り込みには船しか描かないので、軽く済みます。Three.jsの<code>layers</code>で「映り込みのカメラに見える物」を船と太陽の光だけに絞っています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">船の中に、水を描かない</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        海面は1枚の板なので、船が沈み込むと、船体を突き抜けて甲板の上に水が出てきます。水面のシェーダーの側で、船体の内側に当たる画素を捨てて防ぎます。
      </p>
      <CodeBlock language="glsl" title="船から見た位置に直して、船体の内側なら捨てる" code={excerpt(SEA.boat, "bool extraHole(vec3 p) {", "return b.x > -5.2") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        船の向きや傾きを毎回計算に入れるのは大変なので、先に水面の点のほうを船の座標に直します。船の座標では船体の形が動かないため、決まった式で内側かどうかを調べられます。
        航跡の泡も、同じように船の座標に直してから、船首から斜めに広がる線と、船尾に残る帯を描いています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">負荷を、見える所に配る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        1フレームの中で、どの部品がどれだけの画素を計算しているかを並べると、減らす順番が決まります。画面が1920×880画素のときの目安です。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">部品</th><th className="p-2 text-left">1フレームの計算</th><th className="p-2 text-left">重いときに減らすもの</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">海面・空・船</td><td className="p-2">約169万画素。輪郭は1画素を4点で調べる</td><td className="p-2">画面の解像度。にじみも一緒に軽くなる（波と雲の量は変わらない）</td></tr>
            <tr className="border-t border-border"><td className="p-2">波（FFT）</td><td className="p-2">約354万画素。1画素の計算は軽い</td><td className="p-2">一辺を256から128へ。約4分の1になる</td></tr>
            <tr className="border-t border-border"><td className="p-2">雲</td><td className="p-2">約7万画素。雲のある向きでは、1画素につき最大300歩進むので重い</td><td className="p-2">画像の大きさと、歩数</td></tr>
            <tr className="border-t border-border"><td className="p-2">にじみ</td><td className="p-2">約113万画素。1画素につき10回あまり読むだけ</td><td className="p-2">画面の解像度に合わせて減る</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        このデモは、スマートフォンやGPUを使えない環境では、最初から雲と波の画像を小さくします。それ以外の環境でも、描く間隔が延びてきたら画面の解像度を1段ずつ下げます。
      </p>
      <CodeBlock language="js" title="間に合わないときだけ、解像度を下げる" code={excerpt(SEA.stage, "// 45フレームか3秒の平均が", "stale = true;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>stale</code>は、次に描く直前に画像の大きさを変えるための印です。描いた後に変えると、その1枚だけ画面が真っ黒になります。
        下げても速くならないときは、元に戻します。省電力の設定で描く回数が抑えられていると、いくら解像度を下げても回数は増えず、画質だけが落ちるためです。
        ほかに、画面の外にある間は描かない、OSで動きを減らす設定なら止めた状態から始める、という2つも土台の部品に入れてあります。重い3Dほど、この気配りで使いやすさが変わります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">自分の場面に持ち込む</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        海の編で作った部品は、上から順につなぐ作りです。船を別の物に替えるなら、「船・浮力・映り込み」の部品だけを書き換えます。
      </p>
      <ul className="list-disc pl-6 mb-6 text-muted-foreground space-y-2 leading-relaxed">
        <li>灯台や岩のように動かない物は、波の高さを受け取る処理が要りません。映り込みと、水際の泡だけを足します</li>
        <li>カメラを水面のすぐ上に置くと、うねりの向こうに物が隠れて、広さが伝わります。波が穏やかな場面なら、組み立ての<code>setView</code>の<code>phi</code>と<code>maxPhi</code>を1.65、<code>maxR</code>を30にすると、海面から2.5mほどの高さになります</li>
        <li>外部の3Dモデルを使うときは、<code>add</code>の代わりに<code>GLTFLoader</code>で読み込んだものを<code>boat</code>に入れます。映り込みと影の対象は起動時に決めているので、入れた後に<code>{"boat.traverse((o) => { o.layers.enable(BOAT_LAYER); o.castShadow = o.receiveShadow = true; })"}</code>を呼びます。船体の内側を捨てる式は、その形に合わせて直します</li>
        <li>React Three Fiberでは、毎フレームの処理を<code>useFrame</code>に、部品の用意を<code>useMemo</code>に移します</li>
        <li>
          海が背景に少し見えるだけの場面なら、
          <Link href="/threejs/ocean/finish" className="text-primary underline mx-1">細部と仕上げ</Link>
          までの1枚のシェーダーで足ります。主役が海かどうかで使い分けます
        </li>
      </ul>

      <div className="mt-8">
        <CodingChallenge
          title="箱を波に浮かべる"
          description="箱の左右の端の高さが、leftとrightに入っています。箱の高さを2つの平均に、傾きを2つの差に合わせて、波に乗って揺れるようにしてください。"
          preview
          edits={["box.position.y = 0;", "box.rotation.z = Math.atan2(0, 2);"]}
          initialCode={`const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd6eaf2);
const tall = 4 * window.innerHeight / window.innerWidth;   // 枠の縦横比に合わせる（箱がゆがまない）
const camera = new THREE.OrthographicCamera(-4, 4, tall, -tall, 0, 10);
camera.position.z = 5;
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

let t = 0;
const height = (x) => 0.7 * Math.cos(1.1 * x - 1.8 * t) + 0.2 * Math.cos(2.7 * x - 2.6 * t);   // 波の高さ
const box = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.7), new THREE.MeshBasicMaterial({ color: 0xc07a3a }));
// 海の断面：横に200等分した面の、上の辺だけを波の高さにする。箱の手前に置き、沈んだ所を透かして見せる
const sea = new THREE.Mesh(
  new THREE.PlaneGeometry(8, 20, 200, 1).translate(0, -10, 1),
  new THREE.MeshBasicMaterial({ color: 0x14607f, transparent: true, opacity: 0.8 })
);
scene.add(box, sea);

renderer.setAnimationLoop((ms) => {
  t = ms / 1000;
  const points = sea.geometry.attributes.position;
  for (let i = 0; i <= 200; i++) points.setY(i, height(points.getX(i)));   // 最初の201個が、上の辺の頂点
  points.needsUpdate = true;

  const left = height(-1), right = height(1);
  box.position.y = 0;                     // 左右の平均にする
  box.rotation.z = Math.atan2(0, 2);      // 左右の差から傾きを求める（2は左右の間隔）
  renderer.render(scene, camera);
});`}
          answer={`box.position.y = (left + right) / 2;
box.rotation.z = Math.atan2(right - left, 2);`}
          keywords={["(left + right) / 2", "Math.atan2(right - left, 2)"]}
          hints={["平均は、2つを足して2で割ります", "右が高いほど、左回り（正の向き）に傾きます。atan2の1つ目に高さの差、2つ目に間隔を渡します"]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="船を浮かべるために、毎フレームrenderer.readRenderTargetPixelsで波の高さを5画素だけ読むようにしたら、動きが重くなりました。いちばんありそうな原因はどれでしょうか？"
          options={[
            { label: "5画素のデータの転送に時間がかかっている" },
            { label: "GPUに頼んだ仕事が終わるまで、JavaScriptが待たされている", correct: true },
            { label: "浮力の計算が複雑すぎる" },
          ]}
          explanation="読み取りの命令は、それまでに頼んだ描画がすべて終わるのを待ちます。量が少なくても待ち時間は同じです。置き場所を用意して書き込みを頼み、できあがってから後のフレームで受け取ると、待たずに済みます。"
        />
      </div>
    </PageLayout>
  );
}
