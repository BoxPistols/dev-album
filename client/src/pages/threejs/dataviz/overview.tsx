import { Link } from "wouter";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import { useState } from "react";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import Demo from "@/features/threejs/Demo";
import Quiz from "@/components/Quiz";
import { STAGE, HARBOR_DATA, BUILD_TERRAIN, DEPTH_COLORS, LIGHTS } from "./snippets";

const PAGES: { path: string; title: string; learn: string }[] = [
  { path: "/threejs/dataviz/grid-terrain", title: "格子データから地形を作る", learn: "BufferGeometry・頂点と面・法線・高さの強調" },
  { path: "/threejs/dataviz/color-mapping", title: "値を色で表す", learn: "頂点色・色の補間・色空間・凡例・等深線" },
  { path: "/threejs/dataviz/shading", title: "陰影と影で起伏を読ませる", learn: "法線と光・シャドウマップ・bias" },
  { path: "/threejs/dataviz/glsl-basics", title: "GLSL入門", learn: "ShaderMaterial・attribute / uniform / varying" },
  { path: "/threejs/dataviz/underwater", title: "水面と水中の表現", learn: "波・フレネル・onBeforeCompile・フォグ" },
  { path: "/threejs/dataviz/particles", title: "粒子と光の筋", learn: "Points・加算合成・描画順" },
  { path: "/threejs/dataviz/picking", title: "クリックで読む・断面", learn: "Raycaster・座標の変換・断面図" },
  { path: "/threejs/dataviz/react", title: "ReactとThree.jsの分担", learn: "作成と破棄・Strict Mode・R3Fとの使い分け" },
  { path: "/threejs/dataviz/performance", title: "測って軽くする", learn: "renderer.info・dispose・解像度の比較" },
  { path: "/threejs/dataviz/workflow", title: "業務の画面に組み込む", learn: "データの重ね合わせ・判定・モックAPI" },
];

const demo = (exag: number) => `${STAGE}${HARBOR_DATA}${BUILD_TERRAIN.replace('const EXAG = 6;', `const EXAG = ${exag};`)}${DEPTH_COLORS}${LIGHTS}
// ---- 組み立て：地形に水深の色を塗り、薄い水面を重ねる ----
const terrain = buildTerrain(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
paintByDepth(terrain.geometry);
scene.add(terrain);
const water = new THREE.Mesh(
  new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0x2a9db5, transparent: true, opacity: 0.18 })
);
water.position.y = 0.02;
scene.add(water);
`;

export default function DatavizOverviewPage() {
  const [exag, setExag] = useState(6);
  return (
    <PageLayout>
      <h1 className="mb-6">計測データを3Dで読む</h1>

      <WhyNowBox tags={["データ可視化", "海底地形", "計測データ"]}>
        <p>
          Three.jsは見た目を作る道具ですが、仕事では「数値の意味を伝える」ために使う場面が多くあります。
          地形・気象・設備の状態など、場所と結びついた計測データは、平面の表よりも3Dの方が状況をつかみやすくなります。
        </p>
        <p>
          この編では、架空の漁港の海底地形を題材に、格子のデータを3Dにするところから、陰影・シェーダー・操作・性能の測り方までを順に組み立てます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mb-4">題材：架空の港の海底</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        港の出入口や船を停める場所は、土砂がたまって浅くなります。浅くなりすぎると船が底をこするので、定期的に深さを測り、
        必要なら土砂を取り除く工事（しゅんせつ）をします。深さを測るデータには、性質の違う2つの出どころがあります。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted">
            <tr><th className="p-2 text-left">データ</th><th className="p-2 text-left">頻度</th><th className="p-2 text-left">正確さ</th><th className="p-2 text-left">範囲</th></tr>
          </thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">測量船の深浅測量</td><td className="p-2">年1回ほど</td><td className="p-2">誤差は数cm</td><td className="p-2">港の中と航路</td></tr>
            <tr className="border-t border-border"><td className="p-2">漁船の魚群探知機</td><td className="p-2">毎日（漁のついで）</td><td className="p-2">誤差は十数cm</td><td className="p-2">船が通った所</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-6 leading-relaxed">
        この編のデモは、すべてこの架空の港のデータで動きます。データは乱数から作った疑似データで、実在の港や製品とは関係ありません。
      </p>

      <h2 className="text-2xl font-bold mb-4">この編で組み立てるもの</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        下のプレビューは、2〜3ページ目の内容だけで作った地形です。ドラッグで回し、1回クリックしてからホイールで寄れます。
        「高さの強調」を変えると、深さの方向だけが伸び縮みします。
      </p>
      <Demo
        title="この編の出発点：水深で色分けした地形"
        code={demo(exag)}
        controls={<ParameterSlider label="高さの強調" value={exag} min={1} max={16} step={1} unit="倍" onChange={setExag} />}
      />

      <h2 className="text-2xl font-bold mt-10 mb-4">各ページで学ぶこと</h2>
      <ol className="space-y-2 mb-8">
        {PAGES.map((p, i) => (
          <li key={p.path} className="flex gap-3 items-baseline">
            <span className="text-primary font-bold tabular-nums w-6 text-right">{i + 1}</span>
            <span>
              <Link href={p.path} className="font-semibold hover:text-primary">{p.title}</Link>
              <span className="text-muted-foreground text-sm">　{p.learn}</span>
            </span>
          </li>
        ))}
      </ol>

      <InfoBox type="info" title="前提にする基礎">
        <p>
          シーン・カメラ・レンダラー・ジオメトリ・マテリアル・ライトの基本は、基礎編の
          <Link href="/threejs/basics/scene" className="text-primary underline mx-1">シーンを作ろう</Link>
          から
          <Link href="/threejs/basics/light" className="text-primary underline mx-1">ライト（光）</Link>
          までで扱っています。この編ではその内容を使い、同じ説明は繰り返しません。
        </p>
      </InfoBox>

      <InfoBox type="success" title="この編のデモは素のThree.jsで書く">
        <p>
          React Three Fiber（R3F）を使わず、<code>THREE</code>を直接呼ぶ書き方で進めます。
          シーンの作成から破棄までを自分で書くと、描画の仕組みと負荷の原因を追いやすくなるためです。
          R3Fとの使い分けは「ReactとThree.jsの分担」のページで扱います。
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
          explanation="土砂は日々たまるので、正確でも古いデータは今の深さとずれます。新しい漁船のデータを優先し、漁船が通っていない所を測量船のデータで補うと、今の状態に近い地図になります。この重ね方は最後のページで実装します。"
        />
      </div>
    </PageLayout>
  );
}
