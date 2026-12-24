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

const SEABED = harborDemo("glsl");
const WAVES = harborDemo("waves");

export default function DatavizGlslBasicsPage() {
  const [band, setBand] = useState(12);
  const [sweep, setSweep] = useState(false);
  const [soft, setSoft] = useState(true);
  const [amp, setAmp] = useState(0.3);
  const [wire, setWire] = useState(false);

  return (
    <PageLayout>
      <h1 className="mb-6">GLSL入門</h1>

      <WhyNowBox tags={["GLSL", "ShaderMaterial", "attribute / uniform / varying", "fwidth"]}>
        <p>
          標準の材質（マテリアル）では足りない表現（水中の光、特定の値だけを光らせる、など）は、シェーダーを自分で書いて作ります。シェーダーはGPUの上で、頂点ごと・画素ごとに同時に動く小さなプログラムで、GLSLという言語で書きます。
        </p>
        <p>
          このページでは、港の海底の色・光・等深線を、標準の材質を使わずに描きます。そのあと、頂点を動かして水面を波打たせます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">2つのシェーダーと、値の受け渡し</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        シェーダーは2つ1組で動きます。先に頂点シェーダーが、頂点を画面のどこに置くかを決めます。次に、三角形の内側に入る画素の色を、フラグメントシェーダーが決めます。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="頂点シェーダーとフラグメントシェーダーの仕事">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">名前</th><th className="p-2 text-left">いつ動くか</th><th className="p-2 text-left">主な仕事</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">頂点シェーダー</td><td className="p-2">頂点1つにつき1回</td><td className="p-2">頂点の位置を画面上の位置に変える（<code>gl_Position</code>）</td></tr>
            <tr className="border-t border-border"><td className="p-2">フラグメントシェーダー</td><td className="p-2">三角形が覆う画素1つにつき1回</td><td className="p-2">その画素の色を決める（<code>gl_FragColor</code>）</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        シェーダーへ渡す値は、どの単位で変わるかによって、3つの種類に分かれます。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="JavaScriptから渡す値の種類">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">種類</th><th className="p-2 text-left">値の単位</th><th className="p-2 text-left">例</th><th className="p-2 text-left">変えるには</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2"><code>attribute</code></td><td className="p-2">頂点ごと</td><td className="p-2">位置・法線・水深</td><td className="p-2">配列を書き換えて、<code>needsUpdate</code>を<code>true</code>にする。頂点の数だけ送り直す</td></tr>
            <tr className="border-t border-border"><td className="p-2"><code>uniform</code></td><td className="p-2">全体で1つ</td><td className="p-2">時刻・光の向き・光らせる水深</td><td className="p-2"><code>uniforms.名前.value</code>に代入する。送るのは値1つ</td></tr>
            <tr className="border-t border-border"><td className="p-2"><code>varying</code></td><td className="p-2">頂点から画素へ</td><td className="p-2">補間された水深・法線</td><td className="p-2">頂点シェーダーで代入する</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>varying</code>には、頂点シェーダーで値を代入します。三角形の内側の画素には、3つの頂点の値を位置に応じて補間した値が届きます。
        <Link href="/threejs/dataviz/color-mapping" className="text-primary underline mx-1">値を色で表す</Link>
        のページの頂点色がなめらかにつながったのも、この仕組みです。
        <code>attribute</code>を読めるのは頂点シェーダーだけなので、画素の計算に使う値は、<code>varying</code>に写して渡します。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">ShaderMaterialで地形を塗る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水深を<code>attribute</code>で渡し、フラグメントシェーダーで色・光・等深線を計算します。さらに、光らせる水深を<code>uniform</code>で渡して、その深さに沿って帯を光らせます。
      </p>
      <Demo
        title="海底の色・光・等深線・光る帯を、1つのシェーダーで描く"
        code={SEABED}
        height={440}
        params={{ band, sweep, soft }}
        controls={
          <>
            <ParameterSlider label="光らせる水深" value={band} min={1} max={25} step={0.5} unit="m" onChange={setBand} />
            <div className="flex flex-wrap gap-2">
              <Toggle label="帯を時間で動かす" value={sweep} onChange={setSweep} />
              <Toggle label="線の縁をなめらかにする" value={soft} onChange={setSoft} />
            </div>
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        沖の側から、岸を見た向きです。「光らせる水深」を動かすと、オレンジの帯が、同じ深さの所を移っていきます。
        4.5mにすると、平らに掘られた港の底が、一面に光ります。「帯を時間で動かす」をオンにすると、2mと24mの間を、約10秒で往復します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        どの操作でも、形と材質は作り直していません。次のように、<code>uniform</code>の値を書き換えているだけです。
      </p>
      <CodeBlock language="js" title="操作の値を、uniformに写す" code={excerpt(HARBOR.glslDemo, "let sweep = false;", "onFrame.push((t) => { if (sweep)")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>listen</code>は、操作の最初の値と関数を受け取り、値が変わるたびに、その関数を呼びます。<code>onFrame</code>に足した処理は、経過した秒数<code>t</code>を受け取って、毎フレーム動きます。
        <code>uniform</code>には、数のほかに、真偽値・<code>THREE.Vector3</code>・<code>THREE.Color</code>なども渡せます。
      </p>

      <h3 className="text-xl font-bold mt-8 mb-3">頂点シェーダー：位置を決め、水深を渡す</h3>
      <CodeBlock language="js" title="水深の配列を、頂点ごとの値として形に付ける" code={excerpt(HARBOR.glslDemo, "const meters = depth.map", "terrain.geometry.setAttribute('aDepth'")} />
      <CodeBlock language="glsl" title="頂点シェーダー" code={excerpt(HARBOR.glslDemo, "attribute float aDepth;", "gl_Position = projectionMatrix") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>depth</code>は水深の配列です。陸には値が無い（<code>NaN</code>）ので、-1に置き換えて渡し、シェーダーの中で、0より小さい所を灰色に塗ります。
        <code>BufferAttribute</code>の2つ目の引数の<code>1</code>は、頂点1つにつき数が1つ、という意味です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>gl_Position</code>には、頂点が画面のどこに来るかを代入します。<code>modelViewMatrix</code>で物体の座標をカメラから見た座標へ、<code>projectionMatrix</code>で画面の座標へ直します。
        <code>vNormal</code>は、物体の座標で表した法線を、シーンの座標（ワールド座標）に直したものです。太陽の向きをシーンの座標で渡すので、法線もそろえます。そろえないと、物体を回したときに、明るい側も一緒に回ります。
        法線に掛けるのは、<code>modelMatrix</code>そのものではなく、逆行列の転置（<code>transpose(inverse(…))</code>）です。縦だけを2倍に伸ばすと、斜面は急になり、法線は水平に近づきます。<code>modelMatrix</code>をそのまま掛けると、法線の縦の成分も2倍になって、逆に真上へ近づきます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        名前の頭の<code>a</code>・<code>u</code>・<code>v</code>は、<code>attribute</code>・<code>uniform</code>・<code>varying</code>を見分けるための目印です。動きには関係しません。
      </p>
      <CodeBlock language="glsl" title="Three.jsが自動で用意する値（ShaderMaterialの場合）" code={`// 頂点シェーダーで、宣言なしで使える
attribute vec3 position;          // 頂点の位置
attribute vec3 normal;            // 頂点の法線
attribute vec2 uv;                // 頂点が画像のどこに当たるか（テクスチャ座標）
uniform mat4 modelMatrix;         // 物体の座標 → シーンの座標
uniform mat4 modelViewMatrix;     // 物体の座標 → カメラから見た座標
uniform mat4 projectionMatrix;    // カメラから見た座標 → 画面の座標
uniform mat3 normalMatrix;        // 法線をカメラから見た向きへ直す
uniform vec3 cameraPosition;      // カメラの位置（シーンの座標）。画素の側でも使える`} />
      <InfoBox type="info" title="RawShaderMaterialとの違い">
        <p>
          <code>ShaderMaterial</code>は、上の値を自動で宣言します。<code>RawShaderMaterial</code>はこの宣言を足さないので、使う値をすべて自分で宣言します。最初は<code>ShaderMaterial</code>で始めると、書く量が少なく済みます。
        </p>
      </InfoBox>

      <h3 className="text-xl font-bold mt-8 mb-3">フラグメントシェーダー：色を決め、光を掛ける</h3>
      <CodeBlock language="glsl" title="水深から色を決め、2つの光を掛ける" code={excerpt(HARBOR.glslDemo, "// 色：砂の色から", "color *= sun * vec3(2.2")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>mix(a, b, t)</code>は、<code>t</code>が0なら<code>a</code>、1なら<code>b</code>、その間なら混ぜた色を返します。
        <code>smoothstep(0.0, 9.0, vDepth)</code>は、水深0mで0、9mで1になり、間をなめらかにつなぐ割合です。砂の色から始めて、青緑、紺の順に重ねています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>sun</code>は、
        <Link href="/threejs/dataviz/shading" className="text-primary underline mx-1">陰影と影で起伏を読ませる</Link>
        のページで説明した、法線と光の向きの内積です。<code>sky</code>は、真上を向いた面で1、真横で0.5、真下で0になります。太陽だけでは、光の当たらない面が真っ黒になります。そこで、環境光の代わりに、上を向いた面ほど明るい空の光を足しました。太陽は黄み、空は青みに寄せています。どちらの強さも、見やすさで選んだ値です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>vNormal</code>は補間されて届くため、長さが1より短くなっています。向きだけを使うので、<code>normalize</code>で長さを1に戻します。
      </p>
      <div className="space-y-4">
        <InfoBox type="info" title="ShaderMaterialは、シーンに置いた光を使わない">
          <p>
            <code>DirectionalLight</code>などを置いても、<code>ShaderMaterial</code>の明るさは変わりません（<code>lights</code>の既定値が<code>false</code>のため）。太陽の向きも、<code>uSun</code>として自分で渡します。模型の切り口は標準の材質なので、同じ向きに<code>DirectionalLight</code>を置いて、明るい側をそろえました。台に落ちる影も、この光で出しています。
          </p>
        </InfoBox>
        <InfoBox type="warning" title="最後の1行で、画面の色へ直す">
          <p>
            シェーダーの中では、光の量に比例した値（リニア）で計算します。標準の材質は、最後に画面の色（sRGB）へ直しますが、<code>ShaderMaterial</code>では、その処理を自分で書きます。デモの最後にある<code>{"#include <colorspace_fragment>"}</code>が、その1行です。<code>#include</code>は、Three.jsが用意したGLSLの部品を、その場所に差し込む書き方です。この行を消すと、海底の全体が暗くなり、色が濃く出ます。
          </p>
        </InfoBox>
      </div>

      <h2 className="text-2xl font-bold mt-10 mb-4">等深線：どこでも同じ太さで、なめらかに引く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        線の形は作りません。画素ごとに「ここは線の上か」を判定し、線の上だけを暗くします。
      </p>
      <CodeBlock language="glsl" title="2mごとの等深線" code={excerpt(HARBOR.glslDemo, "// 等深線：いちばん近い", "color *= mix(0.4")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>level</code>は、水深を2mで割った値です。整数になる所が線なので、いちばん近い整数との差で、線からの離れ具合が分かります。
        <code>fwidth(level)</code>は、となりの画素へ進んだときに、<code>level</code>がどれだけ変わるかを返します（横の差と縦の差の、絶対値の和）。差をこの値で割ると、線までの距離が、深さではなく画素の数で表せます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        深さで太さを決めると、そろいません。「線から0.1m以内を塗る」と決めて描いてみると、急な斜面では線が細く、なだらかな所では太くなりました。同じ0.1mでも、斜面の傾きと見る距離によって、画面の上での長さが変わるためです。画素の数で決めれば、近づいても離れても、約2画素の太さで見えます。横と縦の差を足しているので、斜めの線は、最大で約1.4倍の太さになります。
      </p>

      <h3 className="text-xl font-bold mt-8 mb-3">stepで切ると、縁が階段になる</h3>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>clear</code>は、線の上で0、離れた所で1になる値です。0の所では、色を0.4倍まで暗くします。
        <code>uSoft</code>は、デモの「線の縁をなめらかにする」の値で、オンなら<code>smoothstep</code>、オフなら<code>step</code>を使います。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>step(1.0, pixels)</code>は、線から1画素より近ければ0、遠ければ1を返します。画素は塗るか塗らないかの2通りになるので、斜めの線の縁が、階段のようにぎざぎざになります。
        <code>smoothstep(0.5, 1.5, pixels)</code>は、縁の1画素の幅で、0から1へ少しずつ変わります。途中の明るさの画素が間に入り、段差が目立たなくなります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        2つの違いは、デモで切り替えて見比べられます。3Dを1回クリックしてから、ホイールか＋キーで近づくと、違いがはっきりします。
      </p>
      <div className="space-y-4">
        <InfoBox type="info" title="antialiasが効くのは、三角形の縁だけ">
          <p>
            レンダラーの<code>antialias: true</code>は、三角形の縁のぎざぎざを減らす設定です。三角形の内側では、フラグメントシェーダーが動くのは1画素につき1回なので、シェーダーで描いた模様の縁には効きません。模様の縁は、上の方法で自分でぼかします。
          </p>
        </InfoBox>
        <InfoBox type="warning" title="平らな所では、fwidthが0になる">
          <p>
            陸のように、深さがどこも同じ面では、<code>fwidth(level)</code>が0になり、0で割ることになります。試した環境では、<code>max</code>で下限を付けずに描くと、陸に細かい砂嵐のような模様が出ました。割る数には、0にならない下限を付けておきます。
          </p>
        </InfoBox>
      </div>
      <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
        「値を色で表す」のページでは、線の形を先に計算しました。その方法なら、線に沿って数字を置いたり、線を細い帯の形にしたりできます。画素ごとに判定するこの方法は、割る数を変えるだけで線の間隔が変わります。代わりに、線の形のデータは残りません。このデモの線が細かく折れているのは、水深をならさずに使っていて、砂の波がそのまま出ているためです。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">帯を光らせる：混ぜてから、光を足す</h2>
      <CodeBlock language="glsl" title="指定した水深に沿って、縁のやわらかい帯を描く" code={excerpt(HARBOR.glslDemo, "// 光る帯：uBandの深さで", "color = mix(color, glow")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>away</code>は、光らせる水深との差（m）です。<code>exp(-away * away * 8.0)</code>は、差が0のとき1で、離れるとすぐに0へ近づきます。0.5m離れると0.14、1m離れると0.0003です。この割合で、元の色をオレンジ（<code>glow</code>）に置き換えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        その上に、<code>exp(-away * 1.2)</code>に比例した光を足します。こちらは1m離れても0.3、2m離れても0.09残るので、帯のまわりに光がにじんだように見えます。
        8.0・1.2・0.35は、絵を見て選んだ値です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        足すだけにすると、明るい砂の上では、帯がほとんど見えなくなりました。砂の色はもともと明るく、オレンジを足しても白に近づくだけのためです。先に<code>mix</code>で置き換えると、下地が砂でも紺でも、同じオレンジに見えます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">頂点シェーダーで形を動かす</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        頂点の位置も、頂点シェーダーの中で計算できます。CPUで水面を波打たせると、毎フレーム、全部の頂点の位置を計算して送り直すことになります。頂点シェーダーで動かせば、CPUから送るのは、時刻（<code>uTime</code>）の値1つです。
      </p>
      <Demo
        title="平らな板の頂点を動かして、海から切り出した水に見せる"
        code={WAVES}
        height={420}
        params={{ amp, wire }}
        controls={
          <>
            <ParameterSlider label="波の高さ" value={amp} min={0.1} max={0.6} step={0.1} onChange={setAmp} />
            <Toggle label="三角形の辺を表示" value={wire} onChange={setWire} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「波の高さ」を上げると、峰がとがり、側面の縁も同じ形に波打ちます。「三角形の辺を表示」をオンにすると、平らな板の細かいマスが動いて、この形になっていることが分かります。
      </p>

      <h3 className="text-xl font-bold mt-8 mb-3">波の高さと傾きを、同じ関数で求める</h3>
      <CodeBlock language="glsl" title="向きと細かさの違う波を重ねる" code={excerpt(HARBOR.wavesDemo, "vec3 wave(vec2 at, int count) {", "return sum;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>at</code>は水面の上の位置、<code>count</code>は重ねる波の数です。1つ足すごとに、高さ（<code>size</code>）を0.74倍、細かさ（<code>fine</code>）を1.26倍にします。
        <code>phase</code>は、波のどこにいるかを表す角度です。<code>dot(dir, at)</code>で進む向きに沿った位置を測り、時刻を引くと、波がその向きへ進みます。
        <code>sqrt(fine)</code>を掛けたのは、深い水の波では、上下する速さが細かさの平方根に比例するためです。1.4は、ゆったり見えるように選びました。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>exp(sin(phase) - 1.0)</code>は、ただの<code>sin</code>より峰がとがり、谷が平らな形になります。平均の高さが約0.47なので、引いておくと、水面の高さの平均が0にそろいます。返す値は3つ組で、1つ目が高さ、2つ目と3つ目が、高さを横と奥行きで微分した傾きです。傾きは、このあと面の向きを作るのに使います。
      </p>

      <h3 className="text-xl font-bold mt-8 mb-3">板の外側の1列を折り曲げて、水の側面にする</h3>
      <CodeBlock language="glsl" title="頂点シェーダー：波の高さへ動かし、縁は底まで下げる" code={excerpt(HARBOR.wavesDemo, "bool outside = max(", "gl_Position = projectionMatrix")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        板は、8×8の水面の四方に、1マスずつ余分に足した大きさです。<code>outside</code>は、はみ出た頂点でだけ<code>true</code>になります。その頂点を<code>clamp</code>で縁の真下へ寄せ、底まで下げると、外側の1列が折れ曲がって側面になります。水面と側面が同じ頂点を共有しているので、波がどう動いても、すき間が空きません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>vSide</code>は、水面で0、底で1です。側面の画素には、途中の値が補間されて届きます。フラグメントシェーダーは、この値が大きいほど、色を暗く、透明にします。
      </p>

      <h3 className="text-xl font-bold mt-8 mb-3">傾きから面の向きを作り、空と太陽を映す</h3>
      <CodeBlock language="glsl" title="フラグメントシェーダー：水の色に、2つの映り込みを重ねる" code={excerpt(HARBOR.wavesDemo, "vec3 w = wave(vAt.xz, 16);", "color += vec3(2.0, 1.84")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        横の傾きが<code>w.y</code>、奥行きの傾きが<code>w.z</code>のとき、面の向きは<code>vec3(-w.y, 1.0, -w.z)</code>です。長さを1にそろえると、法線になります。重ねる波は、頂点の側では9本、ここでは16本です。板の1マスは0.125です。いちばん細かい波は、長さが約0.22でマス2つ分より短く、頂点の上下では表せません。そこで、細かい波は面の向きだけに入れます。ここも9本に減らすと、映り込みが大きな塊になり、水らしい細かなきらめきが消えました。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>v</code>は水面から目へ向かう向き、<code>r</code>は、目からの視線が水面ではね返った先の向きです。はね返った先が水平に近いほど白っぽい空、上を向くほど青い空の色を選びます。空がどれだけ映るかは、見る角度で決まります（フレネル効果）。0.02は、水を真上から見たときに、はね返る光の割合です。式の意味は、次の
        <Link href="/threejs/dataviz/underwater" className="text-primary underline mx-1">水面と水中の表現</Link>
        のページで説明します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        太陽の映り込みは、はね返った先と太陽の向きの内積を500乗したものです。約3度ずれるだけで半分になるので、太陽の方をぴったり向いた面だけが光り、細かなきらめきになります。
        <code>thin</code>は、水が薄い峰ほど光が透けて明るく見えることを、高さだけでまねた割合です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この編の模型の水は、板を平らなまま置き、面の向きだけを傾けます。波の形を海らしくし、空や泡まで加える手順は、海のシェーダー編の
        <Link href="/threejs/ocean/gerstner" className="text-primary underline mx-1">Gerstner波で海面を作る</Link>
        から順に扱います。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">シェーダーのエラーを読む</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        GLSLは、ページを開いて、その材質を最初に描くときにコンパイルされます。JavaScriptから見るとただの文字列なので、型の検査やビルドでは、書き間違いが見つかりません。間違いがあると、その材質の物が描かれず、開発者ツールのコンソールに次のようなエラーが出ます。
      </p>
      <CodeBlock language="text" title="コンソールに出たエラー（途中を省略）" code={`THREE.WebGLProgram: Shader Error 0 - VALIDATE_STATUS false
Program Info Log: Fragment shader is not compiled.

ERROR: 0:59: '=' : cannot convert from 'const int' to 'highp float'

  58: void main() {
> 59:   float a = 1;
  60:   gl_FragColor = vec4(a);`} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>ERROR</code>の行に、理由が書かれています。この例は、「整数の<code>1</code>を、小数の変数に入れられない」という意味です。よくある原因は、次の2つです。
      </p>
      <ul className="list-disc pl-6 text-muted-foreground space-y-1 mb-4">
        <li>小数を<code>1</code>と書いた（GLSLは、整数と小数を自動で変換しない。<code>1.0</code>と書く）</li>
        <li>文の終わりの<code>;</code>を忘れた</li>
      </ul>
      <InfoBox type="warning" title="仕様では行番号が出る、実測では自分のコードの行とずれる">
        <p>
          仕様では、エラーに行番号が付きます。実測では、2行目に書いた<code>float a = 1;</code>が、59行目と表示されました。Three.jsが、自動で用意する値の宣言などを、コードの前に足してからコンパイルするためです。足される行の数は、影を使うかどうかなどの設定で変わります。
          <code>&gt;</code>の付いた行と、その前後の中身を手がかりに、自分のコードの中を探します。
        </p>
      </InfoBox>

      <div className="mt-8">
        <CodingChallenge
          title="uvで色を塗る"
          description="板の全体が、青1色で塗られています。左の端から右の端へ、青から白へ変わる色にしてください。板の上の位置（uv）は、頂点シェーダーからvUvで届いています。横の成分は、左の端で0、右の端で1です。"
          preview
          edits={["t = 0.0;"]}
          initialCode={`const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2b3e4a);
const aspect = window.innerWidth / window.innerHeight;
const camera = new THREE.PerspectiveCamera(31 / Math.min(1, aspect), aspect, 0.1, 100);
camera.position.set(-1.2, 2.8, 6.4); camera.lookAt(0.3, 0.6, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const material = new THREE.ShaderMaterial({
  vertexShader: \`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }\`,
  fragmentShader: \`
    varying vec2 vUv;
    void main() {
      vec3 blue = vec3(0.02, 0.13, 0.3);
      vec3 white = vec3(0.85, 0.93, 0.95);
      float t;
      t = 0.0; // 左で0、右で1に書き換える
      gl_FragColor = vec4(mix(blue, white, t), 1.0);
      #include <colorspace_fragment>
    }\`,
});
const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.9, 0.1), material);
board.position.y = 0.95;
board.castShadow = true;

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
  new THREE.ShadowMaterial({ opacity: 0.5 })
);
floor.receiveShadow = true;
const sun = new THREE.DirectionalLight(0xffffff, 1);
sun.position.set(-1, 5, -3.6);
sun.castShadow = true;
scene.add(board, floor, sun);
renderer.render(scene, camera);`}
          answer={`t = vUv.x;`}
          keywords={["vUv.x"]}
          hints={["mix(a, b, t)は、tが0ならa、1ならbになります。左右で変えたいので、vUvの横の成分を使います"]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="スライダーを動かすたびに、「光らせる水深」の表示を変えます。GPUへ送る量がいちばん少ないのは、どの方法でしょうか？"
          options={[
            { label: "水深のattributeをすべて書き直して送る" },
            { label: "uniformの値だけを書き換える", correct: true },
            { label: "ShaderMaterialを作り直す" },
          ]}
          explanation="uniformなら、送るのは数1つです。attributeの書き直しでは、頂点の数だけ送り直します。このページの地形なら、65,536個です。ShaderMaterialの作り直しでは、uniformをすべて渡し直し、シェーダーのコンパイルからやり直しになることもあります。"
        />
      </div>
    </PageLayout>
  );
}
