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

const MODEL_WATER = harborDemo("modelWater");
const DEEP = harborDemo("deep");

export default function DatavizUnderwaterPage() {
  const [clarity, setClarity] = useState(25);
  const [ripple, setRipple] = useState(16);
  const [thickness, setThickness] = useState(true);
  const [after, setAfter] = useState(true);

  const [sun, setSun] = useState(34);
  const [murk, setMurk] = useState(5);
  const [absorb, setAbsorb] = useState(true);
  const [caustic, setCaustic] = useState(true);
  const [shaft, setShaft] = useState(true);

  return (
    <PageLayout>
      <h1 className="mb-6">水面と水中の表現</h1>

      <WhyNowBox tags={["透過と屈折", "フレネル", "onBeforeCompile", "水中の光"]}>
        <p>
          水中の地形は、見る人が「水の中にある」と感じられると、深さの感覚がつかみやすくなります。
          このページでは、模型に載せて外から眺める水と、潜って中から見る水の2つを作ります。
          どちらも、実際の水で起きていることを手がかりにします。見やすさのために選んだ値は、そのつど書き分けます。
        </p>
      </WhyNowBox>

      <p className="text-muted-foreground mb-4 leading-relaxed">
        最初は、模型に載せる水です。海底は砂の1色で塗り、水深の色を外してあります。見えている青緑は、すべて水を通った光から生まれた色です。
      </p>
      <Demo
        title="模型の水：透明さ・さざ波・厚み・描く順"
        code={MODEL_WATER}
        height={420}
        params={{ clarity, ripple: ripple / 100, thickness, after }}
        controls={
          <>
            <ParameterSlider label="水の透明さ" value={clarity} min={5} max={80} step={5} unit="m" onChange={setClarity} />
            <ParameterSlider label="さざ波の強さ" value={ripple} min={0} max={50} step={2} unit="％" onChange={setRipple} />
            <div className="flex flex-wrap gap-2">
              <Toggle label="水深を厚みに使う" value={thickness} onChange={setThickness} />
              <Toggle label="水の上の物を後から描く" value={after} onChange={setAfter} />
            </div>
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「水の透明さ」を上げると、沖の海底まで砂の色が見えてきます。下げると、岸のすぐ先から青緑が濃くなります。
        「水深を厚みに使う」を切ると、浅い所も深い所も同じ濃さになり、深さを読む手がかりが消えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3Dを1回クリックしてから↓キーを押すと、カメラが水面に近づきます（マウスで上へドラッグしても同じです）。高い所から見ると海底が透け、低い所から見ると空が映ります。
        右上には、画面の中央の水面を見ている角度と、そこに空が映る割合が出ます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">透過と屈折：先に描いた画像を、ずらして見せる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水やガラスのように向こう側が見える物は、<code>MeshPhysicalMaterial</code>の<code>transmission</code>（透過の割合）を1にして作ります。
        <code>opacity</code>で薄くする方法と違い、光の曲がりと、通った長さによる色の変化を計算に入れられます。
      </p>
      <CodeBlock language="js" title="模型の水の材質" code={excerpt(HARBOR.water, "const waterMat = new THREE.MeshPhysicalMaterial({", "});")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        Three.jsは、まず海底や岸壁などの不透明な物だけを、画面とは別の画像に描きます。
        水を描くときは、視線が水面で曲がる向きを<code>ior</code>（屈折率）から求め、その向きへ<code>thickness</code>の長さだけ進みます。
        着いた点が画面のどこに当たるかを計算し、別の画像からその場所の色を取ります。
        光を1本ずつ追うのではなく、描いてある画像をずらして見せる方法です。不透明な物は、この画像と画面とで、1フレームに2回描かれます。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">値</th><th className="p-2 text-left">決め方</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2"><code>ior: 1.33</code></td><td className="p-2">水の屈折率。物理の値なので、見た目の調整には使わない</td></tr>
            <tr className="border-t border-border"><td className="p-2"><code>thickness</code>・<code>thicknessMap</code></td><td className="p-2">計測データの水深。模型の高さを6倍に伸ばしているので、厚みも同じだけ伸ばす</td></tr>
            <tr className="border-t border-border"><td className="p-2"><code>attenuationColor</code>・<code>attenuationDistance</code></td><td className="p-2">見やすさで選んだ値。水の中を25m進むと、赤が4％、緑が38％、青が48％残る</td></tr>
            <tr className="border-t border-border"><td className="p-2"><code>roughness: 0.05</code></td><td className="p-2">見やすさで選んだ値。映り込みと、透けて見える海底を少しぼかす</td></tr>
            <tr className="border-t border-border"><td className="p-2"><code>envMapIntensity: 1.2</code></td><td className="p-2">見やすさで選んだ値。周りの映り込みを2割強める</td></tr>
          </tbody>
        </table>
      </div>
      <InfoBox type="info" title="仕様では光が曲がる、実際に見えるのは画面に写っている物だけ">
        <p>
          屈折は、水に出入りする光の向きが変わる現象です。この方法で実際に見えるのは、いまの画面に写っている不透明な物だけになります。
          理由は、色を取る元の画像が、画面と同じ範囲しか描いていないためです。
          水面すれすれから見ると、手前の端で海底の色が縦の筋に引き伸ばされます。模型の沖側の縁に出る濃い青の帯は、曲がった視線が海底の外へ抜け、背景の色を水越しに見せている所です。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">水の上の物は、水より後に描く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        不透明な物は、すべて水が使う画像に入ります。水に浮かぶ船や、防波堤の上の灯台も例外ではないので、そのままでは、少しずれた位置の水中に同じ物がもう1つ写ります。
        デモの「水の上の物を後から描く」を切ると、防波堤・白い灯台・船のすぐ上に、水の色が混ざった二重の像が現れます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        Three.jsが描く順は、不透明な物、透過する物、透明な物です。水の上に出ている物の材質に<code>transparent: true</code>を付けると、見た目は不透明のままでも、透明な物として扱われます。
        水が使う画像には入らず、水を描いた後に描かれるので、二重の像が消えます。
      </p>
      <CodeBlock language="js" title="水の上に出ている物の材質" code={excerpt(HARBOR.land, "const above = (options)", "new THREE.MeshStandardMaterial({ roughness: 0.85, transparent")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>above</code>は、町・船・灯台と、防波堤や岸壁の水から出ている部分に使っています。海底や、岸壁の水に沈んだ部分のように、水を通して見せたい物には付けません。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">厚みによる色：深い所ほど濃くなる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水は、通り抜ける光を少しずつ吸います。同じ長さを進むたびに同じ割合だけ減るので、長さが2倍になると、残る割合は2乗になります。
        <code>attenuationDistance</code>だけ進んだときに残る色が<code>attenuationColor</code>です。ほかの深さでの色は、同じ割合で減るという決まりから求まります。デモの「水の透明さ」は、<code>attenuationDistance</code>を変えています。
      </p>
      <CodeBlock language="js" title="水深を、厚みの画像にする" code={excerpt(HARBOR.water, "const thick = new Uint8Array", "thickMap.needsUpdate = true;")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>depth</code>は水深の配列、<code>N</code>は格子の一辺の目の数です。水深0〜28mを0〜255に直し、格子と同じ大きさの画像にします。陸は<code>NaN</code>なので0にします。
        この画像を<code>thicknessMap</code>に、いちばん深い28mの長さを<code>thickness</code>に渡すと、画素ごとの厚みが決まります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        透明さが25mのとき、水深5mでは赤が53％、緑が82％、青が86％残ります。水深28mでは、赤が3％、緑が34％、青が44％です。
        赤が先に減るので、浅い所は砂の色のまま、深い所は青緑に寄ります。厚みの画像を外すと、どこも28mの厚みとして計算され、この差が無くなります。
      </p>
      <CodeBlock language="js" title="透明さを、3Dの長さに直して渡す" code={excerpt(HARBOR.modelWaterDemo, "// 透明さ（m）を", "waterMat.attenuationDistance")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        長さの単位に注意が要ります。<code>thickness</code>と<code>attenuationDistance</code>は、メートルではなく3Dの座標の長さです。
        この模型は1が100m（<code>M_PER_UNIT</code>）で、高さを6倍（<code>EXAG</code>）に伸ばしているので、25mは1.5になります。
        <code>p</code>は操作の値、<code>sideMat</code>は水の切り口の材質です。
        25をそのまま渡すと、水深28mの所でも赤が81％残り、水にほとんど色が付きません。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">フレネル：斜めから見るほど、空が映る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水面に当たった光は、一部がはね返り、残りが水へ入ります。はね返る割合は、真上から見たときがいちばん小さく、水面すれすれから見るほど100％に近づきます。
        これをフレネル効果と呼びます。真上から見たときの割合は屈折率で決まり、水では約2％です。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">真上から測った角度</th><th className="p-2 text-left">0度</th><th className="p-2 text-left">45度</th><th className="p-2 text-left">60度</th><th className="p-2 text-left">70度</th><th className="p-2 text-left">80度</th><th className="p-2 text-left">85度</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">空が映る割合（近似式）</td><td className="p-2">2％</td><td className="p-2">2％</td><td className="p-2">5％</td><td className="p-2">14％</td><td className="p-2">40％</td><td className="p-2">64％</td></tr>
            <tr className="border-t border-border"><td className="p-2">空が映る割合（厳密な式）</td><td className="p-2">2％</td><td className="p-2">3％</td><td className="p-2">6％</td><td className="p-2">13％</td><td className="p-2">35％</td><td className="p-2">58％</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        近似式は<code>0.02 + 0.98 × (1 − cos θ)⁵</code>で、θは真上から測った角度です。計算が軽く、3Dの描画ではこちらが広く使われます。デモの右上の割合も、この式で求めた、平らな水面での値です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>MeshPhysicalMaterial</code>は、この割合を<code>ior</code>から自分で求めます。映り込みが強くなる分だけ透けて見える海底は弱くなるので、式を書き足す必要はありません。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">さざ波：板は平らなまま、面の向きだけを傾ける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        模型の水面は、平らな1枚の板です。この縮尺では、高さ10cmの波は画面の1画素にも足りません。
        そこで波の形は作らず、光の計算に使う面の向き（法線）だけを、画素ごとに傾けます。波の間隔は、見て分かるように実際のさざ波より広くしてあります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        傾きは、あらかじめ作った画像から読みます。向きと細かさの違う波をいくつも足した画像です。どの波も、画像の幅の中でちょうど整数回くり返すので、敷き詰めても継ぎ目が出ません。
        この画像を、大きさと動く向きを変えて2枚重ねます。1枚だけでは、模様が形を変えずに流れるだけです。2枚の動きがずれると、重なり方が変わり続けます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「さざ波の強さ」を0にすると、太陽の反射が、1か所にまとまった白い光になります。上げると、光の粒になって広い範囲に散ります。水面のうち、ちょうど太陽を映す角度に傾いた所だけが光るためです。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">onBeforeCompile：標準の材質に処理を足す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水面を<code>ShaderMaterial</code>で書き直すと、光・影・映り込み・透過の計算もすべて自分で書くことになります。
        <code>onBeforeCompile</code>を使うと、<code>MeshPhysicalMaterial</code>のシェーダーがコンパイルされる直前に、文字列を置き換えて一部だけを足せます。
        Three.jsのシェーダーは<code>#include &lt;名前&gt;</code>という部品の集まりなので、その部品の前後に自分の処理を差し込みます。
      </p>
      <CodeBlock language="js" title="さざ波を、標準の材質に差し込む" code={excerpt(HARBOR.water, "waterMat.onBeforeCompile = (shader) => {", "};")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>waterTime</code>は時刻、<code>rippleHeight</code>はさざ波の強さ、<code>rippleMap</code>は傾きの画像です。<code>vAt</code>で、面の上の位置を頂点シェーダーから画素へ渡します。
        <code>slope</code>が2枚の傾きの合計で、引いている0.502は、画像の中で「傾きなし」を表す値（128 ÷ 255）です。
        Three.jsの<code>normal</code>はカメラから見た座標で表されているので、最後に<code>viewMatrix</code>で向きを直します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        置き換えた<code>normal_fragment_maps</code>は、法線マップ（面の向きを入れた画像）で面を傾けるための部品です。この後に続く標準の計算が、傾いた<code>normal</code>を使って映り込みと屈折の両方を求めます。
        そのため、映った空も、透けて見える海底も、同じさざ波で揺れます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>waterTime</code>と<code>rippleHeight</code>は<code>{"{ value: … }"}</code>の形の入れ物ごと渡しているので、中の値を書き換えるだけで、次のフレームから反映されます。
        一方、<code>clone()</code>で複製した材質には、<code>onBeforeCompile</code>は引き継がれません。水の切り口にさざ波が無いのは、このためです。
      </p>
      <InfoBox type="warning" title="仕様では使える、実際はバージョンごとに確かめる">
        <p>
          部品の名前（<code>normal_fragment_maps</code>など）は公開の仕様ではなく、Three.jsの内部の書き方です。バージョンが上がると、名前や順番が変わることがあります。
          バージョンを上げたときは、<code>shader.fragmentShader</code>をコンソールに出して、置き換えたい部品がまだあるかを確かめてください。
          置き換えに失敗しても例外は出ず、効果が消えるだけなので、気づきにくい点に注意します。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">水中の光：物と目の間は、すべて水</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ここからは、海に潜ります。景色は、港の模型とは別に作った物です。模型の水は、水面という1枚の面で光を計算しました。水中では、物と目の間がすべて水です。
        光が水の中でどう減り、どう散らばるかを式にして、海底・岩・魚・水面の裏側のすべてに同じ式を掛けます。
      </p>
      <Demo
        title="海に潜る：水中の光を1つずつ切り替える"
        code={DEEP}
        height={420}
        params={{ sun, murk, absorb, caustic, shaft }}
        controls={
          <>
            <div className="flex flex-wrap gap-2">
              <Toggle label="色の失われ方" value={absorb} onChange={setAbsorb} />
              <Toggle label="光の揺らぎ" value={caustic} onChange={setCaustic} />
              <Toggle label="光の筋" value={shaft} onChange={setShaft} />
            </div>
            <ParameterSlider label="太陽の高さ" value={sun} min={10} max={70} step={1} unit="度" onChange={setSun} />
            <ParameterSlider label="濁り" value={murk} min={1} max={15} step={1} unit="％" onChange={setMurk} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「色の失われ方」を切ると、水の青さが消えて灰色がかり、砂はベージュ、海草は黄緑の元の色に戻ります。
        「光の揺らぎ」は、海底で揺れる、明るい網目模様です。切ると、網目と一緒に、光の筋も消えます。「光の筋」だけを切ると、網目は残り、水中に差し込む筋だけが消えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「濁り」は、光が1m進む間に散る割合のめやすです。上げると、奥の消波ブロックはかすんで見えなくなり、手前の岩もぼんやりして、筋は太く明るくなります。1％まで下げると、消波ブロックまでくっきり見え、水は濃い青になります。
        「太陽の高さ」を下げると、水へ入る太陽の光が減って、海底が暗くなります。低い太陽の光は青が少ないので、水の色は緑へ寄ります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">赤い光から先に失われる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水が光を吸う強さは、光の色（波長）によって違います。表の「測定値」と「デモの値」は、1m進むごとにどれだけ減るかを表す係数で、大きいほど早く暗くなります。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">光の色</th><th className="p-2 text-left">純水の測定値</th><th className="p-2 text-left">半分になる距離</th><th className="p-2 text-left">デモの値</th><th className="p-2 text-left">半分になる距離</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">赤（650nm）</td><td className="p-2">0.32</td><td className="p-2">2.2m</td><td className="p-2">0.34</td><td className="p-2">2.0m</td></tr>
            <tr className="border-t border-border"><td className="p-2">緑（550nm）</td><td className="p-2">0.045</td><td className="p-2">15m</td><td className="p-2">0.076</td><td className="p-2">9.1m</td></tr>
            <tr className="border-t border-border"><td className="p-2">青（450nm）</td><td className="p-2">0.028</td><td className="p-2">24m</td><td className="p-2">0.040</td><td className="p-2">17m</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        純水の値は、1973年に発表された測定の表から計算しました。青の側は吸われ方が弱く、測定によって値が開きます。1997年の測定では、いちばん吸われにくい418nm（青紫）の係数は約0.0044です。
        デモの値は、赤・緑・青の順に失われる関係を保ったまま、見やすさで選んだものです。
        実際の水には、溶けた物質や細かな粒が混ざっています。沿岸の海が緑に、川や湖が茶色に見えることがあるのは、このためです。
      </p>
      <CodeBlock language="glsl" title="1m進むごとに失われる割合" code={excerpt(HARBOR.deep, "vec3 lost()", "vec3 sinking()")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>uAbsorb</code>が表のデモの値、<code>uMurk</code>が濁りです。<code>uAbsorbOn</code>は「色の失われ方」の切り替えで、切ると0になります。
        長さ<code>s</code>を進んだ後に残る割合は、<code>exp(-lost() * s)</code>で求めます。模型の水の「厚みによる色」と同じ決まりです。
        <code>sinking</code>は、水面から下へ届く光が減る割合です。粒に当たっても前へ進む光は下まで届くので、濁りの分は4分の1だけを数えます。4分の1は、おおよその値です。
        デモの海底は、水面からおよそ9m下にあります。真下へ9m進んだ光は、吸われる分だけで計算しても、赤は5％、緑は50％、青は70％になります。
        ここから目までの距離の分も減るので、遠い物ほど赤みが消えます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">散らばった光が、遠くを水の色にかすませる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水の中には細かな粒が漂っていて、当たった光をいろいろな向きへ散らします。物と目の間で散った光は、物の色に重なって見えます。
        計算するのは2つです。物から来る光が途中で減る分と、途中の水で散って目に入る光が加わる分です。
      </p>
      <CodeBlock language="glsl" title="目から物までの水を、色に重ねる" code={excerpt(HARBOR.deep, "// 向きdへ、どこまでも続く水の色", "return c * exp(-lost() * s)") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>c</code>は物の色、<code>p</code>は物の位置、<code>d</code>は視線の向き、<code>s</code>は物までの距離です。
        <code>glow</code>は、その深さの水が目の方へ散らす光で、太陽のある側を見るほど強くなります。
        <code>a</code>は、視線に沿って光が減る速さです。下を向くほど、水面から届く光も減っていくので大きくなります。0.012は、割る値が0に近づくのを防ぐ下限です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        物までの距離が長くなるほど、物の色の項は0に近づき、水が散らした光だけが残ります。行き着く色は<code>openWater</code>と同じなので、海底の果ては、背景の水に自然に溶け込みます。
        Three.jsの<code>FogExp2</code>（距離に応じて濃くなる霧）は、どの向きも同じ1色へ寄せます。水中では、見る向きと深さで色を変えると、太陽の側は明るく、下は暗い海になります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">見上げると、空は明るい円の中にある</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3Dを1回クリックしてから↓キーを何度か押すと、カメラが下がり、水面を見上げる形になります。空が見えるのは、真上を中心にした円の中だけです。円の外側は、水の中を映す鏡になります。円は画面より大きいので、画面の上のほうに入るのは、その縁のあたりです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水から空気へ出る光は、水面の側へ倒れるように曲がります。真上から測って約49度で水面に当たると、出ていく光は水面と平行になります。それより斜めの光は外へ出ず、すべて水の中へはね返ります。これを全反射、境目の角度を臨界角と呼びます。
        目に届く空の光も、この角度の内側からだけ来ます。そのため、空全体が、直径およそ97度の円の中に縮んで見えます。この円は、スネルの窓と呼ばれます。
      </p>
      <CodeBlock language="glsl" title="水面の裏側：窓の中は空、外は水中" code={excerpt(HARBOR.deep, "vec3 n = normalize(vec3(s.x, -1.0, s.y));", "c = mix(sky, mirror, k);") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>s</code>は波の傾き、<code>d</code>は目から水面への向きです。<code>refract</code>は曲がった後の向きを返すGLSLの関数で、全反射のときは長さ0の値を返します。<code>dot(up, up) &gt; 0.0</code>は、その見分けです。
        3つ目に渡す値は「いまいる側の屈折率 ÷ 出た先の屈折率」です。水から空気へ出るここでは1.33、空気から水へ入るときは1 / 1.33になります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>mirror</code>は水面に映る水中の色、<code>tPano</code>は空を描いた画像、<code>skyUv</code>は向きを画像の位置に直す関数です。<code>k</code>はフレネルの割合で、窓の中でも縁に近いほど空が弱くなります。
        円の縁が細かくちぎれて見えるのは、波で水面が傾き、臨界角に達する場所が1か所ずつ違うためです。
        空と波の作り方は、
        <Link href="/threejs/ocean/sky" className="text-primary underline mx-1">空と雲を計算で描く</Link>
        と
        <Link href="/threejs/ocean/fft" className="text-primary underline mx-1">風から波を作る（FFT）</Link>
        で説明しています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">光の揺らぎ：曲がった光が集まる所を描く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        海底の網目模様は、波打つ水面がレンズのように働き、太陽の光が集まった所です。この編では「光の揺らぎ」と書きます。CGでは、集光模様（コースティクス）と呼びます。
        模様そのものを式で作る代わりに、水面の傾きから、光がどこへ届くかを計算します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        まず、水面を細かい格子に分けます。格子の目ごとに、太陽の光がその場所の傾きで曲がって、海底のどこへ届くかを求めます。次に、格子の目を、光が届く位置へ動かして描きます。
        マスが縮んだ所は、同じ量の光が狭い面積に集まるので、その分だけ明るくします。
      </p>
      <CodeBlock language="glsl" title="光が届く位置と、マスの縮み方" code={excerpt(HARBOR.deep, "vec2 s = textureLod(tSlope1, at, 0.0).xy;", "vFrom = at * uPatch.y;") + "\n\n// 画素ごとの計算\n" + excerpt(HARBOR.deep, "vec2 a = dFdx(vFrom)", "float gather")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>bent</code>は傾いた水面で曲がった光、<code>plain</code>は平らな水面で曲がった光の向きです。2つの差に海底の深さを掛けた<code>shift</code>が、届く位置のずれになります。
        <code>{"${FOCUS}"}</code>と<code>{"${CAUSTIC_SIZE}"}</code>は、JavaScriptが数を文字として埋め込む所です。海底の深さ（9m）と、模様を描く画像の1辺の画素数が入ります。
        <code>at</code>は波の画像の中の位置、<code>uPatch.y</code>はその画像1枚が表す海の幅（m）で、<code>vFrom</code>は光が入った水面の位置になります。
        <code>dFdx</code>と<code>dFdy</code>は、隣の画素との差を返す関数です。1画素の幅（<code>texel</code>）と比べると、「入ったときの面積 ÷ 届いた面積」（<code>gather</code>）が求まります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        できあがった模様は、1枚の画像に残します。海底や岩の色を決めるときは、その場所から太陽へ向かって水面までさかのぼり、画像の対応する位置を読みます。
        こうすると、砂の上でも、岩の側面でも、魚の背中でも、同じ光が同じ向きから当たります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">光の筋：集まった光を、視線に沿って足す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        集まった光は、海底に着くまでの水も照らします。その光を水の中の粒が散らしたものが、光の筋です。
        海底の網目と光の筋は同じ光なので、「光の揺らぎ」を切ると両方が消えます。
      </p>
      <CodeBlock language="glsl" title="視線に沿って、明るい水を足す" code={excerpt(HARBOR.deep, "for (int i = 0; i < STEPS; i++) {", "sum += (sunAt(p, 1.0) - whole)") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        目（<code>uEye</code>）から物までを細かく区切って進み、1歩ごとに、その場所に届く光<code>sunAt</code>を、光の揺らぎの画像から読みます。<code>dt</code>が1歩の長さです。
        足すのは、平均の光<code>whole</code>との差だけです。平均の分は、前の節の水の色にもう入っています。光が薄い所では差が負になるので、明るい筋の間に暗い筋もできます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>noise</code>は、歩き始めの位置を画素ごとに少しずらす値です。ずらさずに全部の画素を同じ歩幅で進めると、筋が途切れてまだらになります。
        ずらすと今度は細かなざらつきが出るので、隣り合う画素で平均して消します。計算が重い処理なので、縦横とも半分の大きさの画像に描いてから、画面に重ねています。
      </p>

      <div className="mt-8">
        <Quiz
          question="海底の色を、光や影の計算はそのままに、深さに応じて少し暗くしたい。合う方法はどれでしょうか？"
          options={[
            { label: "ShaderMaterialで光と影の計算から書き直す" },
            { label: "MeshStandardMaterialのonBeforeCompileで、色の計算の後に一行足す", correct: true },
            { label: "頂点色を暗くした別の地形を重ねる" },
          ]}
          explanation="onBeforeCompileなら、標準の材質が持つ光・影の計算を残したまま、必要な処理だけを足せます。ただし差し込む部品の名前はバージョンによって変わることがあるので、上げたときに確かめます。"
        />
      </div>
    </PageLayout>
  );
}
