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
import { HARBOR, harborDemo } from "@/features/threejs/harbor";

const SMALL_GRID = harborDemo("smallGrid");
const GRID = harborDemo("grid");

/** 港の地形で選べる、格子の一辺の目の数 */
const SIZES: { n: number; gap: string; triangles: string; visible: string }[] = [
  { n: 32, gap: "32.3m", triangles: "1,922", visible: "港のくぼみと岩礁の位置。輪郭は丸い" },
  { n: 64, gap: "15.9m", triangles: "7,938", visible: "港の四角い形。砂の波は、まだらに出る" },
  { n: 128, gap: "7.9m", triangles: "32,258", visible: "砂の波の筋と、岩礁のとがり" },
  { n: 256, gap: "3.9m", triangles: "130,050", visible: "砂の波の山と谷、岩礁の細かい凹凸" },
];

export default function DatavizGridTerrainPage() {
  const [cell, setCell] = useState(4);
  const [flip, setFlip] = useState(false);
  const [exag, setExag] = useState(6);
  const [res, setRes] = useState(128);
  const [flat, setFlat] = useState(false);
  const [wire, setWire] = useState(false);
  return (
    <PageLayout>
      <h1 className="mb-6">格子データから地形を作る</h1>

      <WhyNowBox tags={["BufferGeometry", "頂点と面", "法線", "高さの強調"]}>
        <p>
          計測データの多くは、縦横に一定の間隔で並んだ点ごとの値、つまり格子の形で届きます。
          この格子を頂点と三角形に変換すると、地形・気温の分布・混雑度など、さまざまな値を立体で見せられます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">格子データの形</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        格子の線が交わる点を「目」、4つの目に囲まれた四角を「マス」と呼びます。水深は、目ごとに1つずつ持ちます。
        値は行ごとに並べて、1列の配列に入れます。横に<code>ix</code>番目、縦に<code>iz</code>番目の目は、配列の<code>iz * 幅 + ix</code>番目です（どれも0から数えます）。
        配列の型は<code>Float32Array</code>にします。1つの値が4バイトで隙間なく並ぶので、メモリが少なく、そのままGPUへ送れます。256×256の格子なら256KBです。
      </p>
      <CodeBlock
        language="ts"
        title="格子データの型（実データに差し替えやすい形）"
        code={`type DepthGrid = {
  width: number;          // 横の目の数
  height: number;         // 縦の目の数
  values: Float32Array;   // 行ごとに並べた水深（m）。値がない目はNaN
  spacing: number;        // 目の間隔（m）
};

const at = (g: DepthGrid, ix: number, iz: number) => g.values[iz * g.width + ix];`}
      />

      <h2 className="text-2xl font-bold mt-10 mb-4">頂点と三角形：BufferGeometry</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>BufferGeometry</code>は、頂点の位置を並べた配列（<code>position</code>）と、どの3つの頂点で三角形を作るかを並べた配列（<code>index</code>）でできています。
        格子の1マスは、2つの三角形で埋めます。
      </p>
      <Demo
        title="4×4の格子を、三角形でつなぐ"
        code={SMALL_GRID}
        height={420}
        params={{ cell, flip }}
        controls={
          <>
            <ParameterSlider label="マスの番号" value={cell} min={0} max={8} step={1} onChange={setCell} />
            <Toggle label="頂点を逆回りに並べる" value={flip} onChange={setFlip} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        番号の付いた球が頂点、球をつなぐ棒が三角形の辺、台から伸びる細い棒がその目の値（高さ）です。
        「マスの番号」を動かすと、そのマスを埋める2つの三角形が持ち上がり、左下に<code>index</code>へ入る番号が出ます。
        番号は、奥の行から手前の行へ、左から右へ増えます。1行進むと、行の長さの4だけ増えます。
      </p>
      <CodeBlock language="js" title="マスごとに、四隅の番号を求めてつなぐ" code={excerpt(HARBOR.smallGridDemo, "for (let iz = 0; iz < n - 1; iz++)", "index.push(a, c, b, b, c, d);") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>n</code>は一辺の目の数で、ここでは4です。1つの目が、1つの頂点になります。上から見て、<code>a</code>が左奥、<code>b</code>が右奥、<code>c</code>が左手前、<code>d</code>が右手前の頂点です。右隣は1つ先、手前の行は<code>n</code>だけ先の番号です。
        マスの数は、頂点の数より縦横とも1つ少ないので、くり返しは縦横とも<code>n - 1</code>回です。
      </p>
      <InfoBox type="warning" title="頂点を並べる順番で、面の表と裏が決まる">
        <p>
          三角形の上の円い矢印は、<code>index</code>に並べた順に頂点をたどる向きです。カメラから見て反時計回りに並んでいると、その面が表になります。
          「頂点を逆回りに並べる」をオンにすると、三角形が裏向きになり、面が消えて輪郭だけが残ります。Three.jsの既定の設定では、裏向きの面を描かないためです（<code>side: THREE.DoubleSide</code>にすると両面を描きます）。
          地形が消えたときは、まずこの順番を確かめます。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">法線：光の当たり方を決める向き</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        法線は「面がどちらを向いているか」を表すベクトルです。面の明るさは、法線と光の向きの角度で決まります。
        上の4×4の格子は、三角形1枚ごとの法線で塗ったので、三角形の境目で明るさが変わります。境目を目立たせず、なめらかな面に見せるときは、頂点ごとの法線を使います。
        <code>computeVertexNormals()</code>は、頂点のまわりの三角形の向きを平均して、頂点ごとの法線を作ります。頂点の高さを変えたら、毎回呼び直します。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">架空の水深データを作る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この編の港の水深は、計測したデータではなく、計算で作った値です。もとになるのは、なめらかに変わる乱数です。
      </p>
      <CodeBlock language="js" title="細かさの違う起伏を重ねる" code={excerpt(HARBOR.data, "// 細かさを変えながら4回重ねる", "const ridge")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>smooth</code>は、場所を渡すと0〜1のなめらかな乱数を返します。<code>layered</code>は、模様を細かくしながら4回重ね、1回ごとに混ぜる量を半分にします。
        大きな起伏の上に小さな凹凸が乗り、自然の地形に近い形になります。CGでは、この重ね方をfBmと呼びます。
        <code>ridge</code>は、重ねる前の値を0.5で折り返して、山の稜線のようにとがらせます。
      </p>
      <CodeBlock language="js" title="場所から水深を決める" code={excerpt(HARBOR.data, "// x：東向き0〜1、z：南向き0〜1", "return Math.max(0.5, d);") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>depthAt</code>は、東西の位置<code>x</code>と南北の位置<code>z</code>（どちらも0〜1）から水深を返します。<code>shoreAt</code>は岸の位置、<code>inHarbor</code>は港の中かどうか、<code>off</code>は岸からの距離です。
        はじめに、岸から沖へ深くなる斜面と、なだらかな起伏を足します。
        そこから、沖の岩礁（<code>reef</code>）と岩場（<code>rocky</code>）の所を浅くし、砂の波（<code>sand</code>）を加え、船のために掘った航路（<code>dredged</code>）を深くします。陸では、値が無いことを表す<code>NaN</code>（数ではない、という意味の値）を返します。
      </p>
      <CodeBlock language="js" title="格子の目ごとに水深を読み取り、計測データと同じ形にする" code={excerpt(HARBOR.data, "// n×nの格子の目ごとに", "const depth = sampleGrid(N);")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        実データに替えるときは、<code>depth</code>に入れる配列だけを差し替えます。ファイルやAPIから届いた値を、行ごとに並べた<code>Float32Array</code>にすれば、地形を作る側のコードは変わりません。
        ここで作る部品は、縦と横の目の数が同じ格子を前提にしています。長方形の格子なら、<code>buildTerrain</code>に幅と高さを別々に渡す形へ直します。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">高さの強調と、値のない目</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        4×4の格子と同じ作り方で、港の地形を作りました。倍率と細かさを動かして、見え方の違いを確かめてください。
      </p>
      <Demo
        title="港の地形を、倍率と細かさを変えて見る"
        code={GRID}
        height={420}
        params={{ exag, res, flat, wire }}
        controls={
          <>
            <ParameterSlider label="高さの強調" value={exag} min={1} max={16} step={1} unit="倍" onChange={setExag} />
            <div role="group" aria-label="格子の細かさ" className="flex flex-wrap gap-2">
              {SIZES.map(({ n }) => (
                <Toggle key={n} label={`${n}×${n}`} value={res === n} onChange={() => setRes(n)} />
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Toggle label="面ごとの陰影" value={flat} onChange={setFlat} />
              <Toggle label="三角形の辺" value={wire} onChange={setWire} />
            </div>
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        沖の側から岸を見た模型です。「高さの強調」を1倍にすると実際の縮尺になり、岩礁も港のくぼみも、ほとんど見えなくなります。16倍まで上げると、岩礁がとがった山のようにそびえます。
        「面ごとの陰影」をオンにすると、頂点の法線を平均せず、三角形1枚を1つの明るさで塗ります（<code>flatShading</code>）。32×32の格子で切り替えると、三角形の並びが見えます。
        光は低い角度から当てて、高さの小さい砂の波にも陰を付けています。その理由は、
        <Link href="/threejs/dataviz/shading" className="text-primary underline mx-1">陰影と影で起伏を読ませる</Link>
        で説明します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「三角形の辺」をオンにすると、面の上に辺が重なります。32×32と64×64では1枚ずつ見分けられ、128×128では細かい網のように見えます。
        256×256ではほとんど見えません。3Dを1回クリックしてから、ホイールか＋キーで近づくと現れます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        模型にしたのは一辺1000mの範囲で、深さは最大で約28mです。実際の縮尺のままでは、ほぼ平らな板に見えます。
        そこで、深さの方向だけを6倍に伸ばしています（高さの強調）。起伏を読み取りやすくする代わりに、斜面は実際より急に見えます。5度の斜面は、6倍では約28度です。見る人が実際の急さと取り違えないように、画面に倍率を出しておきます。
      </p>
      <CodeBlock language="js" title="水深の配列から、地形の形を作る" code={excerpt(HARBOR.terrain, "function buildTerrain(material", "geo.computeVertexNormals();")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>buildTerrain</code>は、水深の配列から、頂点・三角形・法線をまとめて作ります。
        <code>across</code>は、目の番号を3Dの位置に直す関数です。模型の幅は10なので、-5〜5の値になります。
        <code>uv</code>は、頂点が画像のどこに当たるかを表す値です。くぼみの暗さを入れた画像を貼るときと、あとで三角形の辺を描くときに使います。
        高さは、次の<code>heightOf</code>が決めます。
      </p>
      <CodeBlock language="js" title="水深を、模型の高さに直す" code={excerpt(HARBOR.terrain, "const M_PER_UNIT = 100;", "const heightOf")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        陸のように値のない目は、<code>0</code>ではなく<code>NaN</code>で表します。<code>0</code>にすると「深さ0mの海」と区別が付きません。
        ただし、<code>NaN</code>をそのまま高さに入れると、その頂点を使う三角形が描かれず、陸の部分が抜けて模型の内側が見えます。コンソールには「Computed radius is NaN」というエラーも出ます。
        そこで<code>heightOf</code>は、陸の目を水面（高さ0）のすぐ下に沈めた平らな面にします。町や岸壁を置くデモでは、その上に陸の形をかぶせます。
      </p>
      <div className="mb-8">
        <InfoBox type="info" title="JSONで届いたデータは、nullをNaNに直してから入れる">
          <p>
            JSONには<code>NaN</code>を書けないので、値のない目は<code>null</code>で届くことがあります。
            <code>Float32Array</code>に<code>null</code>をそのまま入れると0になり、陸が「深さ0mの海」に変わります。配列に入れる前に置き換えます。
          </p>
        </InfoBox>
      </div>
      <CodeBlock language="js" title="倍率は、形を作り直さずに変える" code={excerpt(HARBOR.gridDemo, "if (exag !== shown.exag) {", "fitView(SIZE, 0, BASE_Y") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        形は6倍（<code>EXAG</code>）で作ってあるので、選んだ倍率との比を縦の縮尺（<code>scale.y</code>）に入れます。模型の四方の切り口も同じグループに入れてあり、一緒に伸びます。
        縮尺を変えたときの法線は、Three.jsが描くときに直すので、<code>computeVertexNormals()</code>を呼び直す必要はありません。
        <code>setFloor</code>で台を模型の底に合わせ、<code>fitView</code>で模型が枠に収まる所へカメラを動かします。<code>aoMapIntensity</code>は、くぼみの暗さの強さです。
        <code>shown</code>は、いま画面に出している値の控えです。倍率が変わっていないときは、この処理を飛ばします。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">細かくすると、何が見えてくるか</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        同じ海底でも、格子の細かさで見える物が変わります。デモの32×32と256×256を見比べてください。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted">
            <tr><th className="p-2 text-left">目の数</th><th className="p-2 text-left">目の間隔</th><th className="p-2 text-left">三角形</th><th className="p-2 text-left">見えるもの</th></tr>
          </thead>
          <tbody>
            {SIZES.map(({ n, gap, triangles, visible }) => (
              <tr key={n} className="border-t border-border">
                <td className="p-2">{n}×{n}</td>
                <td className="p-2">{gap}</td>
                <td className="p-2">{triangles}枚</td>
                <td className="p-2">{visible}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        違いがはっきり出るのは砂の波です。砂の波は、南北に約35mの間隔で並んでいます。32×32の格子は目の間隔が約32mなので、1つの波に目が1つしか入らず、山と谷を区別できません。
        くり返す形を写すには、1つの波に2つより多くの目が要ります（標本化定理）。64×64では約2.2個でぎりぎり、256×256では約8.9個入ります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        目の間隔が広すぎると、形が消えるだけでは済みません。35mごとの波を約32mおきに読むと、計算の上では約425mごとのゆるい波に変わります。実際には無い起伏が、データに混ざります。
        粗い格子に直すときは、間の目を飛ばして読むのではなく、周りの目を平均してから間引きます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        一方、細かくするほど三角形は増えます。目の数を縦横2倍にすると、三角形は約4倍です。見せたい形の大きさから、必要な細かさを決めます。
      </p>
      <CodeBlock language="js" title="細かさを変えるときは、前の形を捨ててから作り直す" code={excerpt(HARBOR.gridDemo, "function build(n) {", "cells.value = n;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>geometry</code>や画像を変数から外しても、GPUのメモリがすぐに空くとは限りません。<code>dispose()</code>で捨ててから、新しい形を作ります。<code>clay</code>は石こうのような材質、<code>sidesOf</code>は次の節で作る切り口、<code>cells</code>は三角形の辺を描くときに使う、一辺の目の数です。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">切り口を、同じ方法で埋める</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        地形の面には厚みがないので、そのままでは布を広げたように見えます。端の頂点から底までを面で埋めると、海底を四角く切り出した模型になります。この四方の面を、切り口と呼びます。
        使うのは、格子と同じ「1マスを2つの三角形で埋める」方法です。
      </p>
      <CodeBlock language="js" title="上の線と下の線の間を、面で埋める" code={excerpt(HARBOR.terrain, "// 上の線と下の線の間を", "  });") + "\n  // …配列からBufferGeometryを作り、法線を計算する\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>line</code>は、地形の端に沿って並べた点です。1つの点から、地形の高さと底の高さの2つの頂点を作ります。上の頂点が偶数番、下の頂点が奇数番になるので、となりの点との4つの頂点を、2つの三角形でつなぎます。
      </p>
      <CodeBlock language="js" title="地形の端の頂点を、そのまま使う" code={excerpt(HARBOR.gridDemo, "// 切り口：地形の4辺の頂点を", "return sides;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>north</code>などは、その辺の<code>k</code>番目の頂点の番号を返す関数です。どの辺も、外から見て左から右へたどります。こうすると切り口の三角形が反時計回りになり、外側が表になります。
        端の高さは、データから読み直さず、地形の頂点から写します。256×256のデータで作った切り口に32×32の地形を合わせると、端の高さが最大で約0.4m食い違い、すき間や出っ張りになるためです。
        格子の細かさを変えないほかのデモでは、部品にある<code>buildSides</code>を使います。水深の配列から端の高さを求めるだけの違いで、面の埋め方は同じです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        切り口のしま模様（材質の<code>layers</code>）は、高さから色を決めて付けた飾りです。実際の地層を測ったデータではありません。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">三角形の辺を、面に重ねて描く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        材質の<code>wireframe</code>をオンにすると辺が見えますが、面は消えます。線は常に1画素の太さなので、256×256の格子では線がすき間を埋め、面を塗ったときと見分けが付かなくなります。1マスが、画面では1〜2画素しかないためです。
        そこで、このデモは線を引かずに、面の色を決める計算の中で、辺に近い画素だけを暗くしています。
      </p>
      <CodeBlock language="glsl" title="いちばん近い辺までの画素の数から、線の濃さを決める" code={excerpt(HARBOR.gridDemo, "vec3 at = vec3(vGrid", "diffuseColor.rgb *= 1.0 - 0.75")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>vGrid</code>は、格子の目の番号です。頂点では整数になり、面の中ではその間の値になります。縦の辺の上では<code>x</code>が、横の辺の上では<code>y</code>が、斜めの辺の上では2つの和が整数です。整数からどれだけ離れているかが、辺までの距離になります。
        <code>fwidth</code>は、となりの画素との値の差を返します。これで割ると、距離の単位が画素に変わり、近くでも遠くでも線の太さがそろいます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>ink</code>は線の濃さで、辺の上では1、1画素離れると0です。<code>uWire</code>は、「三角形の辺」がオンのときに1になる値です。最後の行で、線の上の面の色を、最大で75％暗くします。
        <code>room</code>は、線と線の間が何画素あるかです。2.5画素より狭い所から線を薄くし、1画素で消します。線がすき間を埋めて、面の全体が暗くなるのを防ぐためです。
        ここで使っている書き方は、
        <Link href="/threejs/dataviz/glsl-basics" className="text-primary underline mx-1">GLSL入門</Link>
        と
        <Link href="/threejs/dataviz/underwater" className="text-primary underline mx-1">水面と水中の表現</Link>
        （<code>onBeforeCompile</code>）で説明します。
      </p>

      <InfoBox type="info" title="仕様では「なめらかな面」、見え方は格子の細かさしだい">
        <p>
          仕様では、<code>computeVertexNormals()</code>が頂点を共有する面の向きを平均するので、面はなめらかに見えます。
          実測では、港の壁のように高さが急に変わる所で、角が丸くぼやけて見えることがあります。理由は、平らな底と切り立った壁の向きまで平均されるためです。
          デモを32×32にすると、港の縁がにじみます。格子を細かくするか、境目の頂点を面ごとに分けると、角がはっきりします。
        </p>
      </InfoBox>

      <div className="mt-8">
        <CodingChallenge
          title="1マスを2つの三角形にする"
          description="格子の1マスの4頂点a（左奥）・b（右奥）・c（左手前）・d（右手前）から、2つの三角形をindexに入れてください。上から見て反時計回りになる順で並べると、頂点の間に面と辺が現れます。"
          preview
          initialCode={`// 4×4の頂点。高さは、なだらかな起伏にする
const n = 4, points = [], index = [];
for (let i = 0; i < n * n; i++) {
  const ix = i % n, iz = Math.floor(i / n);
  const y = 0.7 + 0.42 * Math.sin(ix * 1.4 + 0.6) * Math.cos(iz * 1.1);
  points.push(new THREE.Vector3(ix - 1.5, y, iz - 1.5));
}
for (let iz = 0; iz < n - 1; iz++) for (let ix = 0; ix < n - 1; ix++) {
  const a = iz * n + ix, b = a + 1, c = a + n, d = c + 1;
  index.push(___);   // ここを書き換える
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe2e8ea);
const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.1, 50);
camera.position.set(2.6, 5.2, 5.6).multiplyScalar(Math.max(1, 1.1 / camera.aspect));
camera.lookAt(0, 0.2, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xdfeaf2, 0x9a948a, 1.4));
const sun = new THREE.DirectionalLight(0xfff0da, 2.6);
sun.position.set(-4, 5, 1.5);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

function add(geometry, color) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  scene.add(mesh);
  return mesh;
}
const floor = add(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), 0xffffff);
floor.material = new THREE.ShadowMaterial({ opacity: 0.2 });   // 影だけを受ける床
floor.receiveShadow = true;
// 面と、頂点の球と、辺の細い棒。空欄のままでも動くように、番号は数に直しておく
const geo = new THREE.BufferGeometry().setFromPoints(points).setIndex(index.map(Number));
const surface = add(geo, 0x7fb6bf);
surface.material.flatShading = true;
surface.material.shadowSide = THREE.DoubleSide;   // 厚みのない面にも、影を落とさせる
for (const p of points) add(new THREE.SphereGeometry(0.07, 24, 16), 0x2f4650).position.copy(p);
const ends = new THREE.WireframeGeometry(geo).attributes.position;
const end = (i) => new THREE.Vector3().fromBufferAttribute(ends, i);
for (let i = 0; i + 1 < ends.count; i += 2) {
  const edge = new THREE.LineCurve3(end(i), end(i + 1));
  add(new THREE.TubeGeometry(edge, 1, 0.02, 10), 0x3f5964);
}
renderer.render(scene, camera);`}
          answer={`index.push(a, c, b, b, c, d);`}
          keywords={["a, c, b", "b, c, d"]}
          hints={[
            "1つ目の三角形は左奥aから始め、左手前c、右奥bの順に回ります",
            "2つ目の三角形は右奥bから始め、左手前c、右手前dの順に回ります",
          ]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="頂点の高さを書き換えたあと、陰影が古いままになりました。足りない処理はどれでしょうか？"
          options={[
            { label: "renderer.render()をもう一度呼ぶ" },
            { label: "position.needsUpdate = trueにして、computeVertexNormals()を呼ぶ", correct: true },
            { label: "材質を作り直す" },
          ]}
          explanation="GPUに送り直す印（needsUpdate）を立て、新しい形に合わせて法線を計算し直す必要があります。材質を作り直す必要はありません。"
        />
      </div>
    </PageLayout>
  );
}
