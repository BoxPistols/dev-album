import { useState } from "react";
import { Link } from "wouter";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import Quiz from "@/components/Quiz";
import Demo, { Toggle } from "@/features/threejs/Demo";
import { excerpt } from "@/features/threejs/excerpt";
import { HARBOR, harborDemo } from "@/features/threejs/harbor";

const MODEL = harborDemo("overview");

const PAGES: { path: string; title: string; learn: string }[] = [
  { path: "/threejs/dataviz/grid-terrain", title: "格子データから地形を作る", learn: "BufferGeometry・頂点と面・法線・高さの強調" },
  { path: "/threejs/dataviz/color-mapping", title: "値を色で表す", learn: "頂点色・色の補間・色空間・凡例・等深線" },
  { path: "/threejs/dataviz/shading", title: "陰影と影で起伏を読ませる", learn: "法線と光・環境光・くぼみの暗さ・シャドウマップ" },
  { path: "/threejs/dataviz/glsl-basics", title: "GLSL入門", learn: "ShaderMaterial・attribute / uniform / varying" },
  { path: "/threejs/dataviz/underwater", title: "水面と水中の表現", learn: "透過と屈折・フレネル・onBeforeCompile・水中の光" },
  { path: "/threejs/dataviz/particles", title: "粒子と光の筋", learn: "Points・加算合成・描く順・インスタンシング" },
  { path: "/threejs/dataviz/picking", title: "クリックで読む・断面", learn: "Raycaster・座標の変換・断面図" },
  { path: "/threejs/dataviz/react", title: "ReactとThree.jsの分担", learn: "作成と破棄・Strict Mode・R3Fとの使い分け" },
  { path: "/threejs/dataviz/performance", title: "測って軽くする", learn: "renderer.info・描画の工夫ごとの負荷・軽くする手立て" },
  { path: "/threejs/dataviz/workflow", title: "業務の画面に組み込む", learn: "データの重ね合わせ・判定・モックAPI" },
];

/** 模型を作る段階。並びの番号（1から）がデモのstepになる。pathが無い段階は、このページで説明する */
const STAGES: { name: string; adds: string; path?: string }[] = [
  { name: "石こうの形", adds: "水深の格子から作った海底の形と、地層を描いた四方の切り口", path: "/threejs/dataviz/grid-terrain" },
  { name: "水深の色", adds: "浅い所は淡い黄、深い所は紺になる塗り分け", path: "/threejs/dataviz/color-mapping" },
  { name: "影とくぼみの暗さ", adds: "太陽の影と、くぼんだ所の暗がり", path: "/threejs/dataviz/shading" },
  { name: "透ける水", adds: "海底が透けて見える水面と、水の切り口", path: "/threejs/dataviz/underwater" },
  { name: "岸の町と船", adds: "防波堤・建物・木・船" },
];
const stageLabel = (index: number) => `${index + 1}：${STAGES[index].name}`;

export default function DatavizOverviewPage() {
  const [step, setStep] = useState(STAGES.length);
  return (
    <PageLayout>
      <h1 className="mb-6">計測データを3Dで読む</h1>

      <WhyNowBox tags={["データ可視化", "海底地形", "計測データ"]}>
        <p>
          Three.jsは見た目を作る道具ですが、仕事では「数値の意味を伝える」ためにも使います。
          地形・気象・設備の状態など、場所と結びついた計測データを3Dにすると、高い所と低い所、近い所と遠い所の関係を、形のまま読み取れます。
        </p>
        <p>
          この編では、架空の漁港の海底地形を題材にします。縦横に並んだ計測値を3Dにするところから始めて、陰影・シェーダー・操作・性能の測り方までを順に学びます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">題材：架空の港の海底</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        港の出入口や船を停める場所は、土砂がたまって浅くなります。
        浅くなりすぎると船が底をこするので、定期的に深さを測り、必要なら土砂を取り除く工事（しゅんせつ）をします。
        この編では、深さのデータに、性質の違う2つの出どころがあることにします。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted">
            <tr><th className="p-2 text-left">データ</th><th className="p-2 text-left">頻度</th><th className="p-2 text-left">正確さ</th><th className="p-2 text-left">範囲</th></tr>
          </thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">測量船の計測</td><td className="p-2">年1回ほど</td><td className="p-2">誤差は数cm</td><td className="p-2">港の中と航路</td></tr>
            <tr className="border-t border-border"><td className="p-2">漁船の計測（魚群探知機の値）</td><td className="p-2">毎日（漁のついで）</td><td className="p-2">誤差は十数cm</td><td className="p-2">船が通った所</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        表の頻度と誤差は、この編のために決めた設定です。港の模型を使うデモは、どれもこの架空の港のデータで動きます。データも、水中のデモの景色も計算で作った物で、実在の港や製品とは関係ありません。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">この編で組み立てるもの</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        下の模型は、この編で作る物を、作る順に重ねたものです。段階を1から順に選ぶと、1つずつ加わります。
        ドラッグで回し、1回クリックしてからホイールで近づけます。キーボードでは、Tabキーで模型を選び、矢印キーで回し、＋と−のキーで近づく・離れる操作ができます。
      </p>
      <Demo
        title="港の模型を、作る順に見る"
        code={MODEL}
        height={440}
        params={{ step }}
        controls={
          <div role="group" aria-label="模型を作る段階" className="flex flex-wrap gap-2">
            {STAGES.map(({ name }, i) => (
              <Toggle key={name} label={stageLabel(i)} value={step === i + 1} onChange={() => setStep(i + 1)} />
            ))}
          </div>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「石こうの形」でも、沖の岩礁と、砂の波（波の形に並んだ、砂の盛り上がり）は見分けられます。ただし、どこが何mの深さなのかは読み取れません。
        「水深の色」を塗ると、岸から沖へ深くなっていく様子と、岩礁の浅さが色で分かります。「影とくぼみの暗さ」では、港の壁の下と岩礁の脇が暗くなり、高さの差がはっきりします。
        「透ける水」を足すと、海底が少し持ち上がって見えます。水面で光が曲がるためで、プールの底が浅く見えるのと同じ現象です。
        最後の「岸の町と船」は、平らなままだった陸を覆い、場所と大きさの手がかりになります。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted">
            <tr><th className="p-2 text-left">段階</th><th className="p-2 text-left">加わるもの</th><th className="p-2 text-left">作り方を説明するページ</th></tr>
          </thead>
          <tbody>
            {STAGES.map(({ name, adds, path }, i) => (
              <tr key={name} className="border-t border-border">
                <td className="p-2">{stageLabel(i)}</td>
                <td className="p-2">{adds}</td>
                <td className="p-2">
                  {path ? (
                    <Link href={path} className="text-primary underline">{PAGES.find((page) => page.path === path)?.title}</Link>
                  ) : (
                    "このページの後半"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="text-2xl font-bold mt-10 mb-4">各ページで学ぶこと</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「段階」の印が付いたページで、模型のその段階を作ります。そのあとは、模型から値を読み取る操作や、業務の画面への組み込みに進みます。
      </p>
      <ol className="space-y-2 mb-8">
        {PAGES.map((page, i) => {
          const stage = STAGES.findIndex(({ path }) => path === page.path);
          return (
            <li key={page.path} className="flex gap-3 items-baseline">
              <span className="w-6 shrink-0 text-right font-bold tabular-nums text-primary">{i + 1}</span>
              <span>
                <Link href={page.path} className="font-semibold hover:text-primary">{page.title}</Link>
                <span className="text-muted-foreground text-sm">　{page.learn}</span>
                {stage >= 0 && (
                  <span className="ml-2 inline-block rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">段階{stageLabel(stage)}</span>
                )}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="space-y-4 mb-8">
        <InfoBox type="info" title="前提にする基礎">
          <p>
            シーン・カメラ・レンダラー・ジオメトリ・マテリアル・ライトの基本は、基礎編の
            <Link href="/threejs/basics/scene" className="text-primary underline mx-1">シーンを作ろう</Link>
            から
            <Link href="/threejs/basics/light" className="text-primary underline mx-1">ライト（光）</Link>
            までで扱っています。この編ではその内容を使い、同じ説明は繰り返しません。ジオメトリは「形」、マテリアルは「材質」と書きます。
          </p>
        </InfoBox>
        <InfoBox type="success" title="この編のデモは素のThree.jsで書く">
          <p>
            React Three Fiber（R3F）を使わず、<code>THREE</code>を直接呼ぶ書き方で進めます。
            シーンの作成から破棄までを自分で書くと、描画の仕組みと負荷の原因を追いやすくなるためです。
            R3Fとの使い分けは
            <Link href="/threejs/dataviz/react" className="text-primary underline mx-1">ReactとThree.jsの分担</Link>
            のページで扱います。
          </p>
        </InfoBox>
      </div>

      <h2 className="text-2xl font-bold mt-10 mb-4">土台：カメラを、距離と2つの角度で置く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この編のデモの多くは、レンダラー・シーン・カメラ・視点の操作をまとめた、同じ土台の上で動きます。土台の中から、カメラの置き方を見ておきます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        カメラの位置は、x・y・zの値で直接決めずに、見つめる点（注視点）からの距離<code>r</code>と、2つの角度で決めます。
        <code>theta</code>は水平に回り込む角度、<code>phi</code>は真上から傾けた角度です。この表し方を球面座標といいます。
      </p>
      <CodeBlock language="js" title="距離と2つの角度から、カメラの位置を求める" code={excerpt(HARBOR.stage, "// カメラは「注視点からの距離", "camera.lookAt(view.target);") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        角度の単位はラジアンです。<code>phi</code>が0ならカメラは注視点の真上にあり、約1.57（90度）で真横に来ます。
        <code>Math.cos(view.phi)</code>が高さの割合、<code>Math.sin(view.phi)</code>が水平に離れる割合です。水平の分は、さらに<code>theta</code>でxとzに分けます。
        <code>theta</code>が0なら手前（+z）から見る位置になり、増やすと右（+x）へ回り込みます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この形にしておくと、操作がそれぞれ、1つの値の足し算か掛け算で済みます。
      </p>
      <CodeBlock language="js" title="回す操作は角度に足し、近づく操作は距離に掛ける" code={excerpt(HARBOR.stage, "function turn(dTheta, dPhi)", "view.r = Math.min(view.maxR") + "\n  placeCamera();\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ドラッグでは、動かした1pxにつき0.006ラジアン（約0.34度）を足します。ホイールでは、距離に足すのではなく掛けます。近くにいるときも遠くにいるときも、1回の操作で変わる割合がそろうためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>phi</code>は0.15〜1.5に収めています。0にして真上から見ると、視線とカメラの上方向が平行になり、画面のどちらを上にするかが決まりません。
        1.5は真横の少し手前で、カメラはいつも注視点より高い所に残ります。
      </p>
      <InfoBox type="info" title="ふだんの開発では、OrbitControlsを使う">
        <p>
          <Link href="/threejs/applied/orbit-controls" className="text-primary underline mx-1">OrbitControls</Link>
          も、内部では同じ球面座標（<code>THREE.Spherical</code>）で視点を持っています。
          プレビューで読み込んでいるThree.js本体には入っていない追加の部品なので、この編では仕組みが見える短い書き方にしました。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">岸の町と船：同じ形を、まとめて大量に置く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        岸には約260棟の建物と約280本の木があり、防波堤の外側には、波を弱める消波ブロックが約320個並んでいます。
        1つずつ<code>Mesh</code>を作ると、描画の命令（ドローコール）もその数だけ増えます。形と材質が同じ物は<code>InstancedMesh</code>にまとめ、置く場所・向き・大きさ・色だけを並べて渡すと、1回の命令で描けます。
      </p>
      <CodeBlock language="js" title="一覧を渡すと、同じ形をまとめて置く" code={excerpt(HARBOR.land, "// 同じ形をたくさん置く", "return mesh;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>geo</code>と<code>material</code>が共通の形と材質、<code>list</code>が置く物の一覧です。
        一覧の<code>p</code>は位置、<code>turn</code>は水平の向き、<code>size</code>は大きさ、<code>tilt</code>は前後の傾きです。
        <code>'YXZ'</code>は回す順番で、水平に向きを変えてから、その向きの前後に傾けます。
        <code>o</code>と<code>c</code>は画面に出さない計算用の物です。<code>o</code>で位置・向き・大きさを1つの行列にまとめ、<code>c</code>で色の文字列を数値に直してから渡します。
        できた物は、町全体をまとめた<code>land</code>に入れます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        建物は、壁と屋根の2種類の形でできています。別々の<code>Mesh</code>にすると、画面を1回描くだけで500回を超える命令になります。まとめておけば2回です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        家の位置や色は、乱数で決めています。ただし<code>Math.random()</code>は、最初の数（種）を選べません。開くたびに違う町になるので、不具合を調べるときや、変更の前後を見比べるときに困ります。
        そこで、種を固定した乱数を自分で作ります。
      </p>
      <CodeBlock language="js" title="種を固定した乱数と、値を選ぶ道具" code={excerpt(HARBOR.land, "let landSeed = 11;", "const pick")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        前の数に16807を掛け、2147483647で割った余りを、次の数にします。種が同じなら、同じ順に同じ数が出ます。<code>between</code>は範囲の中の1つの値を、<code>pick</code>は一覧の中の1つを返します。
        <code>landSeed</code>を12に変えると、別の並びの町になります。気を付けるのは、呼ぶ順番です。途中に乱数を1回足すと、そこから後の家の位置と色がすべて変わります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        町と船には、縮尺を伝える役割もあります。地形だけの模型では、幅10mの池なのか、1kmの海なのかが分かりません。大きさを知っている物が横にあると、見る人は、それを物差しにして全体の広さを見積もれます。
        この模型は3Dの1単位を100mとしているので、幅0.07〜0.1の家は7〜10m、長さ0.2の船は約20mです。
      </p>
      <InfoBox type="warning" title="船の大きさは、深さの物差しにならない">
        <p>
          家と船は、縦も横も同じ縮尺で作っています。一方、水深は、起伏を読み取りやすくするために、縦に6倍へ伸ばしています（高さの強調）。
          船の長さと水の深さを見比べると、実際より深く見積もってしまいます。深さは、色と凡例の数値で読むようにします。
        </p>
        <p className="mt-2">
          町・船・地層の模様は計測したデータではなく、場所と縮尺を伝えるための飾りです。業務の画面に飾りを足すときは、計測した値と取り違えられないように、飾りであることを説明に書いておきます。
        </p>
      </InfoBox>

      <div className="mt-8">
        <Quiz
          question="測量船と漁船のデータを1つの地図に重ねるとき、ある地点に両方のデータがある場合、どちらを優先するのが自然でしょうか？"
          options={[
            { label: "誤差が小さい測量船のデータを、常に優先する" },
            { label: "測った日が新しい漁船のデータを優先し、空白を測量船で補う", correct: true },
            { label: "2つの平均をとる" },
          ]}
          explanation="土砂は日々たまるので、正確でも古いデータは今の深さとずれます。新しい漁船のデータを優先し、漁船が通っていない所を測量船のデータで補うと、今の状態に近い地図になります。この重ね方は「業務の画面に組み込む」のページで実装します。"
        />
      </div>
    </PageLayout>
  );
}
