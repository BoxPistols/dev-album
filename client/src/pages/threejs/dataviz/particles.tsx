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
import { HARBOR, harborDemo } from "@/features/threejs/harbor";

const SNOW = harborDemo("snow");
const SCHOOL = harborDemo("school");

export default function DatavizParticlesPage() {
  const [count, setCount] = useState(20000);
  const [gpu, setGpu] = useState(true);
  const [additive, setAdditive] = useState(true);

  const [fish, setFish] = useState(600);
  const [snow, setSnow] = useState(4000);
  const [speed, setSpeed] = useState(60);

  return (
    <PageLayout>
      <h1 className="mb-6">粒子と光の筋</h1>

      <WhyNowBox tags={["Points", "加算合成", "描く順", "GPUで動かす", "インスタンシング"]}>
        <p>
          水中を漂う細かな粒や、水面から差し込む光の筋は、静止画では分かりにくい「水の中の奥行き」を伝えます。数万個の粒や数百匹の魚を動かすときは、動きの計算をGPUに任せます。このページでは、粒だけの小さなデモで書き方を確かめてから、同じ考え方で、海の中に魚の群れを泳がせます。
        </p>
      </WhyNowBox>

      <p className="text-muted-foreground mb-4 leading-relaxed">
        最初は、暗い水に漂う粒と、差し込む光の筋だけのデモです。深い海では、主に有機物の細かな粒が、上の層から降り続けています。マリンスノーと呼ばれるこの粒を手がかりにしました。
      </p>
      <Demo
        title="漂う粒と光の筋：粒の数・計算する場所・重ね方"
        code={SNOW}
        height={420}
        params={{ count, gpu, additive }}
        controls={
          <>
            <ParameterSlider label="粒の数" value={count} min={2000} max={100000} step={2000} unit="個" onChange={setCount} />
            <div className="flex flex-wrap gap-2">
              <Toggle label="動きをGPUで計算" value={gpu} onChange={setGpu} />
              <Toggle label="加算合成" value={additive} onChange={setAdditive} />
            </div>
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        左上の数字は、1フレームでJavaScriptが使った時間です。「動きをGPUで計算」を切ってから粒を増やすと、粒の数につれて数字が大きくなります。オンのままなら、100,000個まで増やしても、ほとんど変わりません。「加算合成」は、下の色に明るさを足す重ね方です。切ると、光の筋は灰色がかった膜のようになり、粒の輝きも弱くなります。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="粒の数ごとの計算時間">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">粒の数</th><th className="p-2 text-left">2,000個</th><th className="p-2 text-left">20,000個</th><th className="p-2 text-left">50,000個</th><th className="p-2 text-left">100,000個</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">CPUで計算したときのJavaScript</td><td className="p-2">0.3ms</td><td className="p-2">1.2ms</td><td className="p-2">2.7ms</td><td className="p-2">5.0ms</td></tr>
            <tr className="border-t border-border"><td className="p-2">GPUで計算したときのJavaScript</td><td className="p-2">0.2ms</td><td className="p-2">0.3ms</td><td className="p-2">0.2ms</td><td className="p-2">0.2ms</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        表は、検証用の環境で4回ずつ計った平均です。値は端末によって変わるので、増え方を見てください。画面を1秒に60回描くなら、1フレームに使える時間は約16.7msです。開いた直後は、シェーダーや配列をGPUへ渡す準備の時間も入るので、数字が大きめに出ます。この時間に、GPUの仕事は含まれません。粒を増やすと、描く点が増えた分だけGPUの仕事は増えます。
      </p>
      <InfoBox type="info" title="仕様ではマイクロ秒まで、実測では0.1ms刻みになることがある">
        <p>
          時間を計る<code>performance.now()</code>は、マイクロ秒の細かさまで返せる仕様です。実測では、0.1ms刻みなどに丸められることがあります。理由は、処理にかかる時間のわずかな差から情報を読み取る攻撃を防ぐためです。このデモは、30フレームの平均を出して、丸めと揺れの影響を減らしています。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">Points：頂点を、四角い点として描く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>THREE.Points</code>は、形の頂点1つを、1つの四角い点として描きます。三角形を作らず、粒が何万個あっても描画の命令は1回です。点はいつもカメラの正面を向きます。大きさは頂点シェーダーの<code>gl_PointSize</code>で決め、単位は画素です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        フラグメントシェーダーでは、<code>gl_PointCoord</code>で、点の中の位置（0〜1）が分かります。真ん中からの距離<code>r</code>を求め、縁へ向かって薄くすると、四角い点が、縁のにじんだ丸い粒になります。
      </p>
      <CodeBlock language="glsl" title="四角い点を、縁のにじんだ丸にする" code={excerpt(HARBOR.snowDemo, "float r = length(gl_PointCoord", "gl_FragColor = vec4(0.8")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>vLight</code>は粒の明るさ、<code>vEdge</code>は薄くなり始める位置です。小さい粒は真ん中から、大きくぼけた粒は縁の近くから薄くします。ピントの外れた光は、縁の見える円に写るためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        仕様では、<code>gl_PointSize</code>に好きな大きさを書けます。実際に描かれる大きさは、端末ごとの上限で止まることがあります。理由は、点の大きさの範囲がGPUによって違うためです。範囲は、WebGLの<code>getParameter</code>に<code>gl.ALIASED_POINT_SIZE_RANGE</code>を渡すと調べられます。検証用の環境では1〜1023画素でした。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">奥行き：遠い粒は小さく暗く、手前の粒は大きくぼかして薄く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        同じ大きさの点を並べただけでは、どの粒が近いのか分かりません。このデモは、大きさ・ぼけ・明るさの3つで奥行きを出しています。
      </p>
      <CodeBlock language="glsl" title="距離から、点の大きさを決める" code={excerpt(HARBOR.snowDemo, "vec3 p = uGpu > 0.5", "vEdge = 0.7")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        1行目の<code>p</code>は粒のいまの位置で、求め方は次の節で説明します。<code>seen</code>はカメラから見た位置、<code>dist</code>は粒までの距離（m）、<code>own</code>は粒ごとの違い（0〜1）です。
        <code>uPixels</code>は、1m先にある1mの物が何画素の高さで映るかを表す値で、画角と枠の高さから求めて渡しています。
        <code>sharp</code>は、直径1.2〜3.2cmの粒が、その距離で映る大きさです。粒の直径は、見やすさで選びました。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>blur</code>は、5m先にピントを合わせたレンズのつもりで足すぼけです。ぼけの直径は、「粒までの距離」と「ピントの距離」の逆数の差に、レンズの口径（ここでは5cm）を掛け、<code>uPixels</code>で画素の数に直した値です。
        5mより遠い側にできるぼけは、枠の高さが420画素のとき最大でも4画素ほどなので、省きました。
      </p>
      <CodeBlock language="glsl" title="大きさと距離から、明るさを決める" code={excerpt(HARBOR.snowDemo, "// 大きく描いた分だけ薄くして", "vLight *= smoothstep(0.2")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        大きくぼけた粒では、同じ量の光が広い面積に散らばります。そこで、ぼけの無い大きさと、描く大きさの比<code>spread</code>を2乗して、明るさに掛けます。遠い粒は、点の大きさを1.5画素で止める代わりに、同じ計算で薄くします。直径2cmの粒の場合は、次のようになります（枠の高さが420画素のとき）。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="距離ごとの、粒の見える大きさ">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">粒までの距離</th><th className="p-2 text-left">0.5m</th><th className="p-2 text-left">1m</th><th className="p-2 text-left">2m</th><th className="p-2 text-left">5m</th><th className="p-2 text-left">8m</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">ぼけの無い大きさ</td><td className="p-2">16画素</td><td className="p-2">8画素</td><td className="p-2">4画素</td><td className="p-2">1.6画素</td><td className="p-2">1画素</td></tr>
            <tr className="border-t border-border"><td className="p-2">描く大きさ</td><td className="p-2">52画素</td><td className="p-2">24画素</td><td className="p-2">10画素</td><td className="p-2">1.6画素</td><td className="p-2">1.5画素</td></tr>
            <tr className="border-t border-border"><td className="p-2">濃さに掛ける割合</td><td className="p-2">9％</td><td className="p-2">11％</td><td className="p-2">16％</td><td className="p-2">100％</td><td className="p-2">45％</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        このほかに、間の水で暗くなる分として<code>exp(-0.18 * dist)</code>を掛けます。1.2mより近い粒は、薄くして消します。目の前を横切る大きな円が、奥の粒を隠すのを防ぐためです。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">動きをGPUで計算する</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        CPUで動かすときは、毎フレーム、全部の粒の位置を計算し直して、配列をGPUへ送ります。
        GPUで動かすときは、最初の位置を1回だけ渡しておき、毎フレーム送るのは時刻だけです。いまの位置は、頂点シェーダーが粒ごとに計算します。送り直す配列が無いので、粒を増やしてもJavaScriptの時間は増えません。
      </p>
      <CodeBlock language="glsl" title="GPU：時刻から、いまの位置を求める" code={excerpt(HARBOR.snowDemo, "vec3 place() {", "return mod(p, uBox)") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>position</code>には、最初の位置を、箱の中の割合（0〜1）で入れてあります。箱の大きさ<code>uBox</code>を掛け、時刻<code>uTime</code>に比例して動かします。
        <code>own</code>は粒ごとの違い（0〜1）で、沈む速さと、揺れる時期をずらします。
        <code>mod(p, uBox)</code>は割った余りです。箱の端から出た粒が反対側から入り直すので、箱の中の粒の数は変わりません。
      </p>
      <CodeBlock language="js" title="CPU：同じ動きを計算して、送り直す" code={excerpt(HARBOR.snowDemo, "const wrap = (v, size)", "now.needsUpdate = true;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>start</code>は最初の位置、<code>now</code>は計算した位置を入れる属性です。2つのコードが求める位置は、計算の丸めを除いて同じです。<code>wrap</code>で<code>%</code>を使わないのは、JavaScriptの<code>%</code>が、負の数を割ると余りも負になるためです。<code>Math.floor</code>を使うと、GLSLの<code>mod</code>と同じ結果になります。
        <code>needsUpdate</code>は、配列をGPUへ送り直す合図です。位置は1個につき3つの数（1つ4バイト）なので、100,000個では毎フレーム約1.2MBを送ります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        粒は最初に100,000個分を作り、スライダーでは<code>setDrawRange</code>で描く数だけを変えます。最初の位置は、種を固定した乱数で決めているので、数を変えても、ページを開き直しても、同じ所に同じ粒があります。
      </p>
      <div className="space-y-4">
        <InfoBox type="info" title="向いているもの、向いていないもの">
          <p>
            時刻から位置が決まる動きは、GPUに向いています。落下・漂い・波のほか、雪や火花も同じ書き方で作れます。ほかの粒とぶつかる、いまの位置から次の向きを決める、といった動きでは、粒ごとの状態を次のフレームへ引き継ぎます。こうした動きには、CPUで計算するか、状態を画像に書き込んでGPUで更新する方法（GPGPU）を使います。クリックで1つを選ぶときも、JavaScriptの側にいまの位置が無いので、同じ計算をCPUでもう一度行います。
          </p>
        </InfoBox>
        <InfoBox type="warning" title="視点を動かすと、粒が一度に全部消えるとき">
          <p>
            Three.jsは、物を囲む球が画面の外にあると、その物の描画を省きます。球は、形に入っている最初の位置から求めます。このデモの最初の位置は、1m四方の箱に収まっています。この判定を残したまま、箱が画面の外へ出る向きを見ると、まだ見えるはずの粒まで全部消えました。位置をシェーダーで動かす物には<code>frustumCulled = false</code>を付けて、この判定を止めます。
          </p>
        </InfoBox>
      </div>

      <h2 className="text-2xl font-bold mt-10 mb-4">光の筋：細長い板をカメラへ向け、中を通る粒を照らす</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        このデモの光の筋は、細長い板です。長い辺を光の向きに合わせ、短い辺は、光の向きとカメラへの向きの両方に直角な向きへ伸ばします。視点を回しても、板はいつも表を見せます。
      </p>
      <CodeBlock language="glsl" title="板の向きと、筋の濃さ" code={excerpt(HARBOR.snowDemo, "vec3 at = modelMatrix[3].xyz;", "p += normalize(cross(uLight")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>uLight</code>は光が来る向き、<code>at</code>は筋の水面での位置です。<code>cross</code>（外積）が、2つの向きの両方に直角な向きを返します。<code>modelMatrix[0].x</code>には、板の<code>scale.x</code>に入れた太さが入っています。
        <code>vPower</code>が筋の強さです。フラグメントシェーダーでは、この強さを、<code>vSide</code>が0から離れるほど弱めて、縁のぼけた筋にします。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        粒の明るさは、筋の中にいるかどうかで変えます。粒から光の来る向きへ水面までさかのぼり、着いた場所を、筋の水面での位置と比べます。
      </p>
      <CodeBlock language="glsl" title="粒が、どの筋の中にいるかを調べる" code={excerpt(HARBOR.snowDemo, "// 光の来る向きへ水面まで", "vLight += exp(") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>uBeams</code>は、筋ごとの水面での位置（x・z）と太さです。くり返す回数の<code>{"${BEAMS.length}"}</code>は、JavaScriptが筋の数を文字として埋め込む所です。粒の明るさは、筋の外でも0.25を残し、筋の真ん中に近いほど強くします。こうすると、粒が筋を横切る間だけ明るくなります。波の形から光の筋を計算する方法は、
        <Link href="/threejs/dataviz/underwater" className="text-primary underline mx-1">水面と水中の表現</Link>
        で説明しています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">加算合成と、透明な物の描く順</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        透明な物を重ねる計算には、いくつかの種類があります。光の筋と粒には、下の色に明るさを足す加算合成（<code>AdditiveBlending</code>）を使っています。重なった所ほど明るくなるので、光らしく見えます。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="加算合成と通常の合成の違い">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left"></th><th className="p-2 text-left">加算合成（AdditiveBlending）</th><th className="p-2 text-left">通常の合成（NormalBlending）</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">計算</td><td className="p-2">下の色 + 上の色 × 濃さ</td><td className="p-2">下の色 ×（1 − 濃さ）+ 上の色 × 濃さ</td></tr>
            <tr className="border-t border-border"><td className="p-2">描く順</td><td className="p-2">入れ替えても、同じ絵になる</td><td className="p-2">奥から順に描く必要がある</td></tr>
            <tr className="border-t border-border"><td className="p-2">合う物</td><td className="p-2">光の筋・火花・光を受けた粒</td><td className="p-2">煙・葉・色の付いた膜</td></tr>
            <tr className="border-t border-border"><td className="p-2">背景</td><td className="p-2">暗い背景に合う。白い背景では、足しても色が変わらない</td><td className="p-2">明るさを選ばない</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        デモで粒と光の筋の描く順を入れ替えると、加算合成では絵が変わらず、通常の合成では変わりました。背景を白にすると、加算合成の粒と筋は、どちらも見えなくなりました。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        通常の合成では、描く順が大切です。Three.jsは、透明な物をカメラから遠い順に並べ替えてから描きます。比べるのは、物を囲む球の中心の奥行きです。そのため、大きな物や交差する物では、順番が入れ替わって見えることがあります。<code>Points</code>は粒が何万個あっても1つの物なので、中の粒どうしは並べ替えられず、配列の順に描かれます。
      </p>
      <CodeBlock language="js" title="粒を、光の筋より後に描く" code={excerpt(HARBOR.snowDemo, "const snow = new THREE.Points", "scene.add(snow);")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>renderOrder</code>を付けると、奥行きより先に、この番号の小さい順で並びます。視点を回したときに、筋と粒の順番が途中で入れ替わるのを防げます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        もう1つ、透明な物の材質には<code>depthWrite: false</code>を付けます。奥行きを記録しない設定です。記録したままだと、手前の大きな粒の後ろで、四角い範囲の粒が消えました。点の透明な隅まで、物がある場所として扱われるためです。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">魚の群れ：1匹の形から、何百匹も描く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ここからは、前のページと同じ海の中です。魚・海草・漂う粒の位置と動きを、すべて頂点シェーダーで計算しています。
      </p>
      <Demo
        title="海の中の魚の群れと、漂う粒"
        code={SCHOOL}
        height={420}
        params={{ fish, snow, speed }}
        controls={
          <>
            <ParameterSlider label="魚の数" value={fish} min={20} max={1200} step={20} unit="匹" onChange={setFish} />
            <ParameterSlider label="漂う粒の数" value={snow} min={0} max={8000} step={200} unit="個" onChange={setSnow} />
            <ParameterSlider label="泳ぐ速さ" value={speed} min={20} max={200} step={10} unit="cm/秒" onChange={setSpeed} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3Dを左へドラッグして太陽のほうを向くと、魚は逆光で暗くなり、差し込む光の筋がよく見えます。右へドラッグして太陽を背にすると、体が銀色に光ります。漂う粒は、暗い水を背にした所でよく見えます。「泳ぐ速さ」を上げると、尾を振る速さも一緒に上がります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        魚は三角形でできた形なので、<code>Points</code>の代わりに、1匹の形を1つだけ作り、1回の描画の命令で何匹も描きます。この描き方をインスタンシングと呼びます。最初のページで建物や木に使った<code>InstancedMesh</code>も、同じ描き方です。1つごとに渡したのは、位置・向き・大きさ・色でした。魚には泳ぎ方の値も要るので、<code>InstancedBufferGeometry</code>に、頂点ごとの値（1匹の形）と、1匹ごとの値を分けて入れます。
      </p>
      <CodeBlock language="js" title="1匹ごとの値を用意する" code={excerpt(HARBOR.reef, "const bell = () =>", "g.instanceCount = count;")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>at</code>には、群れの通り道のどこにいるか（進み具合）、通り道の内外と上下へのずれ、魚ごとの違いの4つを入れます。<code>look</code>は、体の長さと、尾を振る速さです。
        <code>reefRandom</code>は種を固定した乱数（0〜1）、<code>pick(a, b)</code>はそれをaからbまでに直した値です。
        <code>bell</code>は、乱数3つの平均を−1〜1に直した値で、0の近くが出やすくなります。群れの真ん中ほど魚が多く、外側ほど少なくなります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>InstancedBufferAttribute</code>に入れた値は、頂点ごとではなく、1匹ごとに次の値へ進みます。シェーダーでは<code>iAt</code>と<code>iLook</code>の名前で受け取ります。魚を20匹から1,200匹に増やしても、1フレームの描画の命令の数は変わりませんでした。増えるのは三角形の数で、1匹につき約200枚です。
      </p>
      <CodeBlock language="js" title="描く数と、泳ぐ速さを変える" code={excerpt(HARBOR.schoolScene, "const swim = {", "flakes.geometry.setDrawRange(0, p.snow);") + "\n});\n\n// 毎フレームの処理の中\n" + excerpt(HARBOR.schoolScene, "swim.value += dt")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>instanceCount</code>は、先頭から何匹を描くかです。1,200匹分を最初に作ってあるので、数を変えても、残った魚の位置は動きません。
        <code>swim</code>は、群れだけが使う時計です。魚の位置は「時刻 × 速さ」で決まるので、速さの値を直接変えると、これまでに進んだ距離まで変わります。たとえば時刻が20秒のときに60cm/秒を200cm/秒へ変えると、魚は通り道の上を約1.8周分、一瞬で移動します。時計の進み方だけを変えると、いまの位置から新しい速さで泳ぎ続けます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">魚の動き：通り道・頭の向き・体のくねり</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        頂点シェーダーは、時刻と、1匹ごとの値だけから、その魚の位置・向き・体の形を決めます。最初に、群れが回る通り道を関数にします。
      </p>
      <CodeBlock language="glsl" title="通り道の上の位置" code={excerpt(HARBOR.reef, "vec3 way(float a) {", "return uHome.xyz") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>way</code>は、進み具合<code>a</code>（輪の角度）から位置を返します。<code>uHome</code>には輪の中心と半径が入っています。<code>sin</code>で輪をゆがめ、上下にも波打たせているので、群れは円とは違う道を回ります。<code>wander</code>は、魚ごとに違う小さな揺れです。
      </p>
      <CodeBlock language="glsl" title="頭の向きと、体のくねり" code={excerpt(HARBOR.reef, "float a = uTime * uSpeed", "p.x += sin(k) * bend;") + "\n\n// 体の向きに合わせて、通り道の上に置く\n" + excerpt(HARBOR.reef, "vW = c + (side * p.x")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        頭の向き<code>f</code>は、少し先の位置と、いまの位置<code>c</code>との差から求めます。通り道の形を変えても、魚はいつも進む向きを向きます。
        <code>side</code>は体の横、<code>top</code>は体の上の向きで、どちらも外積で求めます。最後の行で、1匹の形をこの3つの向きに合わせ、体の長さ<code>iLook.x</code>を掛けて、通り道の上に置きます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        体のくねりは、頭から尾へ送られる波です。<code>tail</code>は頭が0、尾の付け根が1で、振れ幅<code>bend</code>はその2乗に比例します。頭はほとんど振れず、尾に近いほど大きく振れます。
        <code>k</code>は波の進み具合で、体の前後の位置<code>p.z</code>を7倍し、尾を振る拍子<code>beat</code>を足した値です。拍子は魚ごとにずれているので、群れ全体が同時に尾を振ることはありません。
        <code>n</code>は面の向き（法線）です。体が曲がった分だけ傾けておくと、くねりに合わせて、銀色の光り方も変わります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この群れの魚は、互いの位置を見ていません。近づいた魚どうしが避け合う動きには、前に書いた、状態を次のフレームへ引き継ぐ方法を使います。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">海草：根元を止めて、先ほど大きく傾ける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        海草も、1枚の細長い葉をインスタンシングで並べた物です。葉の1枚ごとに、位置・向き・長さ・幅を変えています。
      </p>
      <CodeBlock language="glsl" title="流れに合わせて、葉をしならせる" code={excerpt(HARBOR.reef, "float h = position.y, t = uTime", "vW.xz += side * position.x * 2.0;")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>iAt</code>には根元の位置と葉の向き、<code>iLook</code>には長さ・幅・葉ごとの違いが入っています。<code>h</code>は葉の根元が0、先が1、<code>flow</code>は流れの向きと強さです。横へ動かす量<code>lean</code>には、<code>h</code>を2回掛けています。
        1回だけでは、葉がまっすぐな棒のまま傾きます。2回掛けると、根元は立ったままで、先へ行くほど大きくしなります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>sway</code>の<code>sin</code>には、葉の位置（<code>iAt.x</code>と<code>iAt.z</code>）を足してあります。場所ごとに揺れる時期がずれるので、流れが草地を渡っていくように見えます。しなった葉は、その分だけ先の高さを下げます。下げないと、しなるほど葉が伸びます。流れの強さが0.6のとき、下げない場合の長さは1.20倍、下げた場合は1.13倍です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>side</code>は葉の幅の向きです。遠くの葉は画面で1画素より細くなるので、距離<code>far</code>に応じて幅を広げ、葉が途切れて見えるのを防ぎます。根元を止めて先をしならせる書き方は、草原や旗にも使えます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">砂・岩・漂う粒：海底の残りの部品</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        海底の景色の残りも、画像や3Dのファイルを読み込まず、すべてコードで作っています。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="部品ごとの形と描き方">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">部品</th><th className="p-2 text-left">形</th><th className="p-2 text-left">描き方</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">砂</td><td className="p-2">1枚の板。カメラに近い中央ほど格子を細かくし、遠くへ行くほど粗くする</td><td className="p-2">砂の表面の細かな波模様は、形にせず、画素ごとに面の傾きを変えて描く</td></tr>
            <tr className="border-t border-border"><td className="p-2">岩</td><td className="p-2">球の表面を凹凸で押し引きする。細かさを約2倍、強さを約半分にしながら4回重ねる</td><td className="p-2">上を向いた面ほど藻の色を混ぜる</td></tr>
            <tr className="border-t border-border"><td className="p-2">消波ブロック</td><td className="p-2">同じ形の足4本を、中心から等しい角度で伸ばす</td><td className="p-2">岩と1つの形にまとめ、1回の命令で描く</td></tr>
            <tr className="border-t border-border"><td className="p-2">漂う粒</td><td className="p-2"><code>Points</code>。カメラを囲む箱の中だけに置く</td><td className="p-2">太陽の光が届く所ほど明るくし、加算合成で重ねる</td></tr>
          </tbody>
        </table>
      </div>
      <CodeBlock language="glsl" title="粒の箱を、カメラに付いて動かす" code={excerpt(HARBOR.reef, "vec3 p = mod(position * box + drift")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>box</code>は箱の大きさ、<code>drift</code>は時刻から求めた漂う動きです。カメラの位置を引いてから<code>mod</code>で箱の中へ折り返し、最後にカメラの位置を足して戻します。カメラが動いても、粒は水の中の同じ場所にとどまり、箱の外へ出た粒だけが反対側へ移ります。広い海を粒で満たさなくても、見える範囲だけの数で足ります。
      </p>

      <div className="mt-8">
        <Quiz
          question="10万個の粒を、時刻に合わせて上下に揺らしたい。軽い方法はどれでしょうか？"
          options={[
            { label: "毎フレーム、全部の粒のyをJavaScriptで書き換える" },
            { label: "時刻をuniformで渡し、頂点シェーダーでyを計算する", correct: true },
            { label: "粒ごとにMeshを作ってpositionを動かす" },
          ]}
          explanation="時刻だけを渡せば、位置の計算はGPUが粒ごとに並列で行います。JavaScriptで書き換えると、粒の数だけ計算と転送が増えます。粒ごとにMeshを作ると、描画の命令が10万回になります。"
        />
      </div>
    </PageLayout>
  );
}
