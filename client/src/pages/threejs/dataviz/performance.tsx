import { useRef, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { ClipboardCopy, Plus, Trash2, Unplug } from "lucide-react";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import Quiz from "@/components/Quiz";
import { Toggle } from "@/features/threejs/Demo";
import { excerpt } from "@/features/threejs/excerpt";
import { useNearViewport } from "@/hooks/useNearViewport";
import SeabedViewer from "./SeabedViewer";
import { simulateContextLoss, type SeabedOptions, type SeabedStats } from "./harbor";
import harborCode from "./harbor.ts?raw";

/** 測るときに選ぶ条件 */
type Condition = Pick<SeabedOptions, "resolution" | "shadows" | "water" | "pixelRatio">;
const FIRST: Condition = { resolution: 256, shadows: "once", water: true, pixelRatio: 2 };
const RESOLUTIONS = [64, 128, 256, 512];
const SHADOWS: { value: Condition["shadows"]; label: string }[] = [
  { value: "off", label: "なし" },
  { value: "once", label: "1回だけ" },
  { value: "always", label: "毎フレーム" },
];
const PIXEL_RATIOS = [1, 2, 3];

const isMeasured = (stats: SeabedStats, condition: Condition) =>
  (Object.keys(condition) as (keyof Condition)[]).every((key) => stats.options[key] === condition[key]);

/** 記録の表の列。画面の表と、Markdownの表の両方に使う */
const COLUMNS: { title: string; cell: (row: SeabedStats) => string }[] = [
  { title: "格子", cell: ({ options }) => `${options.resolution}×${options.resolution}` },
  { title: "影", cell: ({ options }) => SHADOWS.find(({ value }) => value === options.shadows)?.label ?? "" },
  { title: "水", cell: ({ options }) => (options.water ? "あり" : "なし") },
  { title: "密度", cell: ({ options }) => `${options.pixelRatio}倍` },
  { title: "fps", cell: ({ fps }) => String(fps) },
  { title: "描画の処理", cell: ({ frameMs }) => `${frameMs.toFixed(2)}ms` },
  { title: "ドローコール", cell: ({ calls }) => String(calls) },
  { title: "三角形", cell: ({ triangles }) => triangles.toLocaleString("ja-JP") },
  { title: "描いた画素", cell: ({ width, height }) => `${width}×${height}` },
];

const toMarkdown = (rows: SeabedStats[]) => [
  `測定環境：${navigator.userAgent}／画面 ${window.innerWidth}×${window.innerHeight}・倍率 ${window.devicePixelRatio}`,
  "",
  `| ${COLUMNS.map(({ title }) => title).join(" | ")} |`,
  `|${"---|".repeat(COLUMNS.length)}`,
  ...rows.map((row) => `| ${COLUMNS.map(({ cell }) => cell(row)).join(" | ")} |`),
].join("\n");

const RECORD_BUTTON =
  "text-sm px-3 py-1.5 rounded-md border border-border inline-flex items-center gap-1.5 disabled:opacity-50 hover:bg-muted transition-colors duration-150";

export default function DatavizPerformancePage() {
  const [failed, setFailed] = useState(false);
  const lostDemo = useRef<HTMLDivElement>(null);
  const near = useNearViewport(lostDemo);
  const loseContext = () => {
    const canvas = lostDemo.current?.querySelector("canvas");
    if (canvas) simulateContextLoss(canvas);
  };

  return (
    <PageLayout>
      <h1 className="mb-6">測って軽くする</h1>

      <WhyNowBox tags={["renderer.info", "fps", "ドローコール", "dispose", "LOD"]}>
        <p>
          「重い」と感じたとき、原因は頂点の数・描画の命令の数・画素ごとの計算・CPU側の処理のどれかです。数値を取らずに直すと、効かない対策に時間を使います。まず測り、どれが効いているかを確かめてから手を入れます。
        </p>
        <p>
          測るのは、
          <Link href="/threejs/dataviz/react" className="text-primary underline">ReactとThree.jsの分担</Link>
          で作った港の模型です。影・環境光・透ける水のそれぞれが、何をどれだけ増やすのかを数えます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">測る項目</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3Dの重さは、1つの数では表せません。CPUの仕事とGPUの仕事に分かれ、増える原因がそれぞれ違うためです。次のデモでは、これらの値を模型の下に出しています。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="測る項目">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">項目</th><th className="p-2 text-left">取り方</th><th className="p-2 text-left">増える原因</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">fps</td><td className="p-2">1秒間の描画回数を数える</td><td className="p-2">重くなると下がる（下の項目が合わさった結果）</td></tr>
            <tr className="border-t border-border"><td className="p-2">描画の処理</td><td className="p-2"><code>render()</code>の前後で<code>performance.now()</code></td><td className="p-2">CPUが描画の命令を組み立てる時間</td></tr>
            <tr className="border-t border-border"><td className="p-2">ドローコール</td><td className="p-2"><code>renderer.info.render.calls</code></td><td className="p-2">物の数・材質の数。影と、透ける水の屈折のための描き直し</td></tr>
            <tr className="border-t border-border"><td className="p-2">三角形</td><td className="p-2"><code>renderer.info.render.triangles</code></td><td className="p-2">格子の細かさ。描き直した分も足される</td></tr>
            <tr className="border-t border-border"><td className="p-2">影の撮影</td><td className="p-2">影を撮ったフレームを自分で数える</td><td className="p-2"><code>shadowMap.autoUpdate</code>が<code>true</code>（初期値）のまま</td></tr>
            <tr className="border-t border-border"><td className="p-2">描いた画素</td><td className="p-2"><code>canvas.width</code>と<code>canvas.height</code></td><td className="p-2">表示の大きさと、画素の密度（<code>setPixelRatio</code>）</td></tr>
            <tr className="border-t border-border"><td className="p-2">GPU上の形</td><td className="p-2"><code>renderer.info.memory.geometries</code></td><td className="p-2"><code>dispose</code>の書き忘れ（増え続けるなら、メモリの漏れ）</td></tr>
            <tr className="border-t border-border"><td className="p-2">GPU上の画像</td><td className="p-2"><code>renderer.info.memory.textures</code></td><td className="p-2">材質の画像のほかに、影・環境光・屈折のための画像も数える</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ドローコールは、CPUからGPUへ送る「この形を、この材質で描く」という命令です。前のページまでは、「描画の命令」と書いてきました。三角形の合計が同じでも、細かく分けて何度も送るほど、CPUの準備の時間が延びます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        計測は、描画ループの中に入れます。1フレーム描くたびに、次の処理を行います。
      </p>
      <CodeBlock language="ts" title="0.5秒ぶんを足し込み、平均にして画面へ渡す" code={excerpt(harborCode, "const { meter } = this;", "this.meter = { ...newMeter()")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>time</code>は描画ループから渡される時刻、<code>busy</code>は<code>render()</code>にかかった時間、<code>shot</code>はこのフレームで影を撮ったかどうかです。
        1フレームごとの値は揺れるので、<code>meter</code>に足し込み、0.5秒（<code>REPORT_MS</code>）ごとに平均を出します。<code>onStats</code>は、値を画面に出す側の関数です。
        受け取った値の状態は、値を出す小さな部品の中に置きます。ページの側に置くと、0.5秒ごとに本文まで描き直し、その重さが計測値に混ざります。
      </p>
      <InfoBox type="warning" title="仕様では「1回のrender()で描いた分」、r160の実測では影の分が抜ける">
        <p>
          <code>renderer.info.render</code>の値は、<code>render()</code>を呼ぶたびに0から数え直します。ほかのページのプレビューで使っているr160では、影を撮り終えた後に0へ戻すので、影のドローコールが入りません。このページで使っているnpmの0.187は、影を撮る前に0へ戻すので、影の分も入ります。違うバージョンで取った値は、そのまま比べられません。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">条件を変えて測る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        条件を選び、数値が落ち着いてから「この条件で記録」を押します。数値は0.5秒ごとに入れ替わります。記録はMarkdownの表としてコピーでき、READMEや資料にそのまま貼れます。比べるときは、同じ端末・同じブラウザー・同じ画面の大きさで測り、条件は1つずつ変えます。
      </p>
      <MeasureDemo onFail={() => setFailed(true)} />

      <p className="text-muted-foreground mb-4 leading-relaxed">
        最初の条件（256×256・影は1回だけ・水あり）では、ドローコールは23回、三角形は301,994枚です。ここから1つだけ変えると、次のようになります。この2つは描く物だけで決まるので、どの端末でも同じ値になります。模型の全体が枠に入っているときの数で、近づくと、枠の外に出た物の分だけ減ります。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="条件を変えて測った結果">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">変えた条件</th><th className="p-2 text-left">ドローコール</th><th className="p-2 text-left">三角形</th><th className="p-2 text-left">見た目</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">影を毎フレーム撮る</td><td className="p-2">37</td><td className="p-2">469,008</td><td className="p-2">1回だけのときと同じ</td></tr>
            <tr className="border-t border-border"><td className="p-2">影をなしにする</td><td className="p-2">23</td><td className="p-2">301,994</td><td className="p-2">防波堤・灯台・船の影が消える</td></tr>
            <tr className="border-t border-border"><td className="p-2">水を外す</td><td className="p-2">17</td><td className="p-2">167,222</td><td className="p-2">海底の色がそのまま見える</td></tr>
            <tr className="border-t border-border"><td className="p-2">格子を512×512にする</td><td className="p-2">23</td><td className="p-2">1,092,522</td><td className="p-2">岩礁のとがりが細かくなる</td></tr>
            <tr className="border-t border-border"><td className="p-2">格子を64×64にする</td><td className="p-2">23</td><td className="p-2">53,162</td><td className="p-2">砂の波がほとんど見えなくなり、岩礁がなだらかな丘になる</td></tr>
            <tr className="border-t border-border"><td className="p-2">画素の密度を1倍にする</td><td className="p-2">23</td><td className="p-2">301,994</td><td className="p-2">家や灯台の輪郭が粗くなる</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        町の家と木は合わせて500を超えますが、ドローコールは壁・屋根・木の3回で済んでいます。同じ形を<code>InstancedMesh</code>にまとめると、位置・大きさ・色だけが違う物を、1回の命令で描けるためです。防波堤・灯台・漁船も同じようにまとめています。1つずつ描けば866回になる物が、8回で済みます（影と屈折のための描き直しを除いた数）。
      </p>

      <InfoBox type="warning" title="仕様では「画面の更新に合わせる」、実測は画面と状況で変わる">
        <p>
          <code>requestAnimationFrame</code>は画面の更新に合わせて呼ばれるので、120Hzの画面では最大120fps、60Hzでは60fpsが上限です。タブが裏に回ると止まり、ノートPCは電源の設定で上限を下げることがあります。fpsの数字は、測った条件と一緒に残します。
        </p>
        <p>
          「描画の処理」はCPUが命令を組み立てる時間で、GPUが実際に描く時間は含みません。fpsが低いのに処理の時間が短いときは、GPU側（画素の計算や影）が重い可能性があります。ただし、フレームの時間には<code>render()</code>以外のJavaScriptやブラウザーの処理も入ります。それらが軽いことを開発者ツールのPerformanceパネルで確かめてから、GPU側を疑います。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">どの描画の工夫に、どれだけかかるか</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        描画の工夫は、それぞれ増やす仕事が違います。仕事は、ドローコールの数（CPUが命令を組み立てる）、頂点の数（GPUが位置を計算する）、画素ごとの計算（GPUが色を決める）の3つです。分けて見ると、どこを減らせばよいかが決まります。次の表の数は、256×256の格子の模型で数えたものです。頂点の数は、三角形の数で表しています。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="描画の工夫ごとの重さ">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left min-w-28">工夫</th><th className="p-2 text-left min-w-40">ドローコール</th><th className="p-2 text-left">三角形</th><th className="p-2 text-left min-w-40">画素ごとの計算</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">影（毎フレーム）</td><td className="p-2">14回増える。影を落とす物を、太陽の側から1回ずつ描く</td><td className="p-2 whitespace-nowrap">約17万枚増える</td><td className="p-2">影の画像を5回読み、日なたの割合を出す</td></tr>
            <tr className="border-t border-border"><td className="p-2">影（1回だけ）</td><td className="p-2">増えない。撮るのは、設定を変えた直後の1フレームだけ</td><td className="p-2">増えない</td><td className="p-2">上と同じ</td></tr>
            <tr className="border-t border-border"><td className="p-2">環境光</td><td className="p-2">増えない。部屋を撮るのは、最初の1回だけ</td><td className="p-2">増えない</td><td className="p-2">部屋の画像を2回読む（明るさと、映り込み）</td></tr>
            <tr className="border-t border-border"><td className="p-2">透ける水</td><td className="p-2">6回増える。水のほかに、不透明な物をもう1回ずつ描く</td><td className="p-2 whitespace-nowrap">約13万枚増える</td><td className="p-2">画面と同じ大きさの画像を、もう1枚塗る。水の画素では、その画像を8回読む</td></tr>
            <tr className="border-t border-border"><td className="p-2">後処理</td><td className="p-2">塗り直す回数だけ増える。1回ごとに、画面を覆う板を描く</td><td className="p-2">ほぼ増えない</td><td className="p-2">画面全体の画素を、その回数だけ塗る</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        画像を読む回数は、npmの0.187が組み立てるシェーダーを数えたもので、バージョンによって変わります。画素ごとの計算は、画素の数だけ繰り返されるので、画面が大きく、密度が高いほど効いてきます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        影の仕事は、撮ることと読むことに分かれます。動かない物の影は1回撮れば済むので、撮る仕事は無くせます。残るのは、画素ごとに影の画像を読む仕事だけです。
      </p>
      <CodeBlock language="ts" title="影を撮る回数を決める" code={excerpt(harborCode, "/** 影を撮る回数を決める。", "  }")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>sun</code>は太陽の光、<code>shadows</code>はデモで選んだ値です。<code>castShadow</code>が<code>false</code>の間は、影を撮りません。<code>autoUpdate</code>が<code>true</code>の間は毎フレーム撮り、<code>false</code>なら<code>needsUpdate</code>を<code>true</code>にした次の描画で1回だけ撮ります。この関数は設定が変わるたびに呼ばれるので、形を作り直したときも、影が古いまま残りません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        環境光は、まわり全体から届く光です。この模型では、部屋を撮った画像から、面の向きに応じた明るさを読みます（<Link href="/threejs/dataviz/shading" className="text-primary underline">陰影と影で起伏を読ませる</Link>）。部屋が変わらないので、撮るのは最初の1回だけです。毎フレーム増えるのは、画素ごとに画像を読む仕事だけです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        透ける水は、水の奥にある物を先に1枚の画像へ描き、それをずらして屈折に見せます（<Link href="/threejs/dataviz/underwater" className="text-primary underline">水面と水中の表現</Link>）。不透明な物を1フレームに2回描くので、頂点と画素の両方が増えます。画像の大きさは、レンダラーの<code>transmissionResolutionScale</code>で決まります。初期値の1から0.5に下げると、縦と横が半分になり、この画像で塗る画素は4分の1です。その代わり、水を通して見える海底の細部が、わずかにぼけます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        後処理は、描き終えた画面を画像として読み、塗り直す工夫です。この模型では使っていません。例えば<code>three/addons</code>の<code>UnrealBloomPass</code>（明るい所のにじみ）は、画面を覆う板を13回描きます。ぼかしは縮めた画像で行うので、塗る画素は合わせて画面約2.2枚分に収まります。その代わり、ぼかす画素では、1つの色を決めるために画像を7〜23回読みます。作り方は、海のシェーダー編の<Link href="/threejs/ocean/hdr" className="text-primary underline mx-1">HDRと後処理</Link>で扱います。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">画素の数は、密度の2乗で増える</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>setPixelRatio</code>は、CSSの1pxを、縦と横それぞれ何画素で描くかを決めます。幅と高さの両方に効くので、2倍にすると、塗る画素は4倍になります。幅800px・高さ340pxの枠なら、次のとおりです。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="画面の密度と、塗る画素の数">
        <table className="w-full text-sm border border-border tabular-nums">
          <thead className="bg-muted"><tr><th className="p-2 text-left">密度</th><th className="p-2 text-left">canvasの大きさ</th><th className="p-2 text-left">塗る画素</th><th className="p-2 text-left">1倍のときと比べて</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">1倍</td><td className="p-2">800×340</td><td className="p-2">272,000</td><td className="p-2">1倍</td></tr>
            <tr className="border-t border-border"><td className="p-2">1.5倍</td><td className="p-2">1200×510</td><td className="p-2">612,000</td><td className="p-2">2.25倍</td></tr>
            <tr className="border-t border-border"><td className="p-2">2倍</td><td className="p-2">1600×680</td><td className="p-2">1,088,000</td><td className="p-2">4倍</td></tr>
            <tr className="border-t border-border"><td className="p-2">3倍</td><td className="p-2">2400×1020</td><td className="p-2">2,448,000</td><td className="p-2">9倍</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        端末の密度は<code>window.devicePixelRatio</code>で分かります。スマートフォンでは2を超える機種が多く、密度3の端末にそのまま渡すと、1倍のときの9倍の画素を塗ることになります。
        2を上限にすると4倍で済み、塗る画素は9分の4（約44％）に減ります。
      </p>
      <CodeBlock language="ts" title="端末の密度に合わせ、2で止める" code={excerpt(harborCode, "private resize() {", "  }")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>MAX_PIXEL_RATIO</code>が2です。設定が<code>"device"</code>のときは端末に合わせ、このページのデモのように数を渡したときは、その数で描きます。
        <code>setSize</code>の3つ目の<code>false</code>は、canvasの見た目の大きさをCSSに任せる指定です。最後の<code>fitView</code>は、枠の形が変わっても模型が収まる距離へ、カメラを動かします。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>resize</code>は、枠の大きさが変わった瞬間ではなく、次に描く直前に呼びます。<code>setSize</code>はcanvasの絵を消すので、すぐに描き直さないと、1フレームだけ何も映らない枠が見えます。
        端末の密度も、描くたびに前の値と比べます。ページを拡大したときや、密度の違う画面へウィンドウを移したときに変わるためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        2で止める理由は、目で見分けられる細かさです。視力1.0は、角度で60分の1度の隙間を見分ける力です。30cm離れて見る画面なら、1インチに約290画素が境目と計算できます。
        1インチ460画素・密度3の画面を2倍で描くと、1インチに約307画素になり、この境目に届きます。密度の高い端末では、デモの「画素の密度」で2倍と3倍を切り替えて、見た目の差を確かめられます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">軽くする手立て</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        手を入れる前に、どの仕事が重いかを切り分けます。条件を1つだけ軽くして、fpsが上がるかを見ます。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="軽くする条件と、分かること">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">軽くする条件</th><th className="p-2 text-left">fpsが上がったときに分かること</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">画素の密度を2倍から1倍へ</td><td className="p-2">画素ごとの計算が重い</td></tr>
            <tr className="border-t border-border"><td className="p-2">格子を256×256から64×64へ</td><td className="p-2">頂点の数が重い</td></tr>
            <tr className="border-t border-border"><td className="p-2">影を「毎フレーム」から「1回だけ」へ</td><td className="p-2">影を撮る仕事が重い</td></tr>
            <tr className="border-t border-border"><td className="p-2">水を外す</td><td className="p-2">屈折のための描き直しか、水の画素の計算が重い</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        どれを変えてもfpsが動かないときは、CPUの側を見ます。「描画の処理」が長ければドローコールを、短ければ<code>render()</code>の外のJavaScriptを調べます。
        fpsが画面の更新の上限に届いているときも動きません。この場合は、重い条件を足して差を見ます。
      </p>

      <h3 className="text-xl font-bold mt-8 mb-3">見た目を変えない手立てから試す</h3>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        重い所が分かったら、次の順に手を入れ、目標のfpsに届いた所で止めます。1番だけで届けば、見た目は変わりません。
      </p>
      <ol className="list-decimal pl-6 text-muted-foreground space-y-1 mb-4">
        <li>見た目が変わらないもの：動かない影は1回だけ撮る、同じ形を<code>InstancedMesh</code>にまとめる、画面の外にある間は描かない</li>
        <li>差が見えにくいもの：画素の密度に上限を付ける、影の画像（<code>shadow.mapSize</code>）と屈折の画像を小さくする、遠い所だけ格子を粗くする</li>
        <li>見た目が変わるもの：全体の格子を粗くする、後処理・水・影を外す</li>
      </ol>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        画面の外で描かない処理は、数行で足せます。長いページに3Dを置くとき、読んでいない間もGPUを使い続けるのを防げます。
      </p>
      <CodeBlock language="ts" title="画面の外にある間は、描画ループを止める" code={excerpt(harborCode, "// 画面の外にある間は", "seen.observe(canvas);")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>IntersectionObserver</code>は、canvasが画面に入ったときと、出たときに呼ばれます。<code>this.frame</code>が1フレーム分の処理で、代わりに<code>null</code>を渡すとループが止まります。
        <code>restartClock</code>は時計を合わせ直す処理です。止まっていた時間が、動きの速さやfpsの計算に混ざるのを防ぎます。
      </p>

      <h3 className="text-xl font-bold mt-8 mb-3">原因ごとの手立て</h3>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="原因ごとの手立て">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">原因</th><th className="p-2 text-left">手立て</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">三角形が多い</td><td className="p-2">格子を粗くする。遠い所だけ粗くする（LOD）</td></tr>
            <tr className="border-t border-border"><td className="p-2">ドローコールが多い</td><td className="p-2">同じ材質の物を、1つの形にまとめる。同じ形の大量の物は<code>InstancedMesh</code>にする</td></tr>
            <tr className="border-t border-border"><td className="p-2">画素の計算が重い</td><td className="p-2"><code>setPixelRatio</code>の上限を下げる。屈折と後処理の画像を小さくする</td></tr>
            <tr className="border-t border-border"><td className="p-2">影を撮る仕事が重い</td><td className="p-2">撮る回数を減らす。影を落とす物を絞る（<Link href="/threejs/dataviz/shading" className="text-primary underline">陰影と影で起伏を読ませる</Link>）</td></tr>
            <tr className="border-t border-border"><td className="p-2">CPUで毎フレーム配列を書き換えている</td><td className="p-2">動きをシェーダーに移す（<Link href="/threejs/dataviz/particles" className="text-primary underline">粒子と光の筋</Link>）</td></tr>
            <tr className="border-t border-border"><td className="p-2">GPU上の形が増え続ける</td><td className="p-2">作り直す前に、古い物を<code>dispose()</code>する（<Link href="/threejs/dataviz/react" className="text-primary underline">ReactとThree.jsの分担</Link>）</td></tr>
          </tbody>
        </table>
      </div>

      <h3 className="text-xl font-bold mt-8 mb-3">大きなデータ：タイルとLOD</h3>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        測量船のデータは、広い海域で数百万点を超えることがあります。1つの格子のまま描くと、見えていない所や、遠くて細部が見分けられない所まで描くことになります。海域をタイル（例：256×256の区画）に分け、カメラから遠いタイルほど粗い格子に切り替えます。この方法をLOD（Level of Detail）と呼びます。画面の見た目を保ったまま、三角形の数を抑えられます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        例えば、一辺4,096の格子（約1,678万点）をそのまま描くと、三角形は約3,354万枚です。これを256枚のタイルに分け、カメラに近い16枚だけを256×256、残りを64×64で描くと、約400万枚（約12％）になります。タイルの境目で細かさが変わると隙間ができるので、境目の頂点の高さをそろえる処理が要ります。
      </p>

      <h3 className="text-xl font-bold mt-8 mb-3">WebGLのコンテキストの消失</h3>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ほかのページと合わせてGPUの負担が大きくなりすぎたときや、GPUのドライバーが更新されたときなどに、WebGLの描画が止まることがあります。GPUとのやり取りの状態（コンテキスト）が失われ、GPUに送った物もすべて消えます。展示のように長時間動かす画面では、止まったことを知らせ、戻ったら描き直す処理を入れておきます。
      </p>
      <CodeBlock language="ts" title="消失と復帰の扱い" code={excerpt(harborCode, 'canvas.addEventListener("webglcontextlost"', "}, { signal });")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>onLost</code>は、3Dの枠に知らせを出す側の関数、<code>signal</code>は、3Dを片付けるときに登録をまとめて外すための合図です。ブラウザーに復帰を試みてもらうには、消失のイベントで<code>preventDefault()</code>を呼ぶ必要があります。これはThree.jsのレンダラーが呼んでいるので、自分で書く必要はありません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        戻ったあと、形・材質・画像は、JavaScriptの側に元のデータが残っているので、次の描画でThree.jsが送り直します。環境光と影の画像は、GPUに描かせて作った物で、元のデータがありません。この2つだけは、<code>lightRoom</code>（環境光を作る関数）と<code>needsUpdate</code>で作り直します。作り直さずに試すと、環境光が無くなり、日の当たらない面が真っ黒になりました。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        めったに起きないことなので、復帰の処理は、わざと失わせて確かめます。<code>WEBGL_lose_context</code>という拡張機能が、そのための関数を持っています。
      </p>
      <CodeBlock language="ts" title="コンテキストを失わせて、2秒後に戻す" code={excerpt(harborCode, "export function simulateContextLoss", "}")} />
      <div className="flex flex-wrap items-center gap-3 mb-3 p-4 bg-card border border-border rounded-lg">
        <button type="button" onClick={loseContext} disabled={failed} className={RECORD_BUTTON}>
          <Unplug size={14} aria-hidden="true" />コンテキストを失わせる
        </button>
        <span className="text-sm text-muted-foreground">描画が止まり、2秒後に戻ります</span>
      </div>
      {/* 3Dが入る前から高さを取っておき、下の文章が動かないようにする */}
      <div ref={lostDemo} className="mb-4" style={{ minHeight: "calc(min(300px, 76vw) + 35px)" }}>
        {near && <SeabedViewer title="コンテキストの消失と復帰" options={{ ...FIRST, exag: 6, releaseOld: true }} height={300} showStats={false} />}
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        止まっている間は、3Dの代わりに知らせが出ます。戻ると、影も環境光も元のとおりに描かれます。
      </p>

      <div className="mt-8">
        <Quiz
          question="fpsが低いのに、render() の前後で測った処理時間は1msと短い状態です。開発者ツールで見ると、render() 以外のJavaScriptも軽いことが分かっています。次に疑う所はどれでしょうか？"
          options={[
            { label: "JavaScriptの計算が重い" },
            { label: "GPU側の負荷（画素ごとの計算・影・画素の密度）", correct: true },
            { label: "ネットワークの遅さ" },
          ]}
          explanation="render() の時間はCPUが命令を組み立てる時間です。ここもほかのJavaScriptも軽いのにfpsが低いなら、GPUが描くのに時間がかかっている可能性が高くなります。画素の密度を下げる、影を撮る回数を減らす、などでfpsが上がるかを確かめます。"
        />
      </div>
    </PageLayout>
  );
}

/**
 * 条件を選んで測り、記録する部分。計測値は0.5秒ごとに届くので、ページから切り離しておく。
 * ページの側に状態を置くと、届くたびに本文とコードまで描き直し、その重さが計測値に混ざる
 */
function MeasureDemo({ onFail }: { onFail: () => void }) {
  const [condition, setCondition] = useState(FIRST);
  const [latest, setLatest] = useState<SeabedStats | null>(null);
  const [rows, setRows] = useState<SeabedStats[]>([]);
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  // 条件を変えた直後は、まだ前の条件の計測値が残っている。条件が一致するまで記録させない
  const ready = !failed && latest !== null && isMeasured(latest, condition);
  const choose = (change: Partial<Condition>) => setCondition((now) => ({ ...now, ...change }));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(toMarkdown(rows));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <div className="grid gap-3 md:grid-cols-2 mb-3 p-4 bg-card border border-border rounded-lg">
        <Choice label="格子の細かさ">
          {RESOLUTIONS.map((resolution) => (
            <Toggle key={resolution} label={`${resolution}×${resolution}`} value={condition.resolution === resolution} onChange={() => choose({ resolution })} />
          ))}
        </Choice>
        <Choice label="影を撮る回数">
          {SHADOWS.map(({ value, label }) => (
            <Toggle key={value} label={label} value={condition.shadows === value} onChange={() => choose({ shadows: value })} />
          ))}
        </Choice>
        <Choice label="画素の密度">
          {PIXEL_RATIOS.map((pixelRatio) => (
            <Toggle key={pixelRatio} label={`${pixelRatio}倍`} value={condition.pixelRatio === pixelRatio} onChange={() => choose({ pixelRatio })} />
          ))}
        </Choice>
        <Choice label="透ける水">
          <Toggle label="水を載せる" value={condition.water} onChange={(water) => choose({ water })} />
        </Choice>
      </div>
      <SeabedViewer title="架空の港の模型" options={{ ...condition, exag: 6, releaseOld: true }} height={360} onStats={setLatest} onError={() => { setFailed(true); onFail(); }} />

      <div className="mt-4 mb-8">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <h3 className="text-lg font-bold m-0 mr-auto">記録</h3>
          <button
            type="button"
            onClick={() => { if (latest) setRows((now) => [...now, latest]); }}
            disabled={!ready}
            className="text-sm px-3 py-1.5 rounded-md border border-primary text-foreground font-semibold inline-flex items-center gap-1.5 hover:bg-primary/10 transition-colors duration-150 disabled:opacity-50"
          >
            <Plus size={14} className="text-primary" aria-hidden="true" />{failed ? "計測できません" : ready ? "この条件で記録" : "計測中…"}
          </button>
          <button type="button" onClick={() => void copy()} disabled={!rows.length} className={RECORD_BUTTON}>
            <ClipboardCopy size={14} aria-hidden="true" />{copied ? "コピーしました" : "Markdownの表としてコピー"}
          </button>
          <button type="button" onClick={() => setRows([])} disabled={!rows.length} className={RECORD_BUTTON}>
            <Trash2 size={14} aria-hidden="true" />消す
          </button>
        </div>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="記録した計測値">
          <table className="w-full text-sm border border-border tabular-nums whitespace-nowrap">
            <thead className="bg-muted"><tr>{COLUMNS.map(({ title }) => <th key={title} className="p-2 text-left">{title}</th>)}</tr></thead>
            <tbody>
              {rows.length ? rows.map((row, i) => (
                <tr key={i} className="border-t border-border">{COLUMNS.map(({ title, cell }) => <td key={title} className="p-2">{cell(row)}</td>)}</tr>
              )) : <tr><td colSpan={COLUMNS.length} className="p-3 text-muted-foreground whitespace-normal">まだ記録がありません。条件を選んで「この条件で記録」を押してください</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

/** 1つを選ぶ操作。項目の名前と、並んだボタン */
function Choice({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground mb-1.5">{label}</p>
      <div role="group" aria-label={label} className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
