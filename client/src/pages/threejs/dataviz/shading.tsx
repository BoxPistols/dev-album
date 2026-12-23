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

const LIGHT = harborDemo("light");
const SHADOW = harborDemo("shadow");

/** 光を足す段階。並びの番号（1から）がデモのstageになる */
const STAGES: { name: string; readable: string; decidedBy: string }[] = [
  { name: "色だけ", readable: "深い所と浅い所。砂の波と港の壁は、まだ見えない", decidedBy: "水深の色だけ" },
  { name: "陰影", readable: "砂の波と、岩礁の斜面の向き", decidedBy: "面の向きと、光の来る向きの角度" },
  { name: "影", readable: "港の壁の高さと、岩礁がまわりより高いこと", decidedBy: "太陽との間に、さえぎる物があるか" },
  { name: "くぼみの暗さ", readable: "港の底の隅と、岩礁の裾が奥まっていること", decidedBy: "まわりの高い所に、空がどれだけ隠れるか" },
];

/** 影の画像の一辺（画素）。2のべき乗から選ぶ */
const SIZES = [128, 256, 512, 1024, 2048, 4096];

export default function DatavizShadingPage() {
  const [stage, setStage] = useState(STAGES.length);
  const [height, setHeight] = useState(30);
  const [env, setEnv] = useState(0.6);
  const [colored, setColored] = useState(true);
  const [hollowOnly, setHollowOnly] = useState(false);
  const [ground, setGround] = useState(true);
  const [cast, setCast] = useState(true);
  const [helper, setHelper] = useState(false);
  const [size, setSize] = useState(2048);
  const [bias, setBias] = useState(-12);

  return (
    <PageLayout>
      <h1 className="mb-6">陰影と影で起伏を読ませる</h1>

      <WhyNowBox tags={["法線と光", "環境光", "シャドウマップ", "くぼみの暗さ"]}>
        <p>
          色だけで塗り分けた海底は、平らな絵に見えがちです。光の当たり方で明るさが変わると、人は形を読み取れます。
          陰影と影は飾りではなく、起伏を伝えるための情報です。
        </p>
        <p>
          このページでは、港の模型に光を1つずつ足し、それぞれで何が読めるようになるかを確かめます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">光を1つずつ足すと、読めるものが増える</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水を外して、海底だけを見せた模型です。段階を1から順に選ぶと、明るさの計算が1つずつ加わります。
      </p>
      <Demo
        title="光を1つずつ足して、読めるものを見比べる"
        code={LIGHT}
        height={460}
        params={{ stage, height, env, colored, hollowOnly, ground }}
        controls={
          <>
            <div role="group" aria-label="光を足す段階" className="flex flex-wrap gap-2">
              {STAGES.map(({ name }, i) => (
                <Toggle key={name} label={`${i + 1}：${name}`} value={stage === i + 1} onChange={() => setStage(i + 1)} />
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Toggle label="水深の色を付ける" value={colored} onChange={setColored} />
              <Toggle label="くぼみの画像を見る" value={hollowOnly} onChange={setHollowOnly} />
              <Toggle label="台の上の暗がり" value={ground} onChange={setGround} />
            </div>
            <ParameterSlider label="太陽の高さ" value={height} min={5} max={90} step={5} unit="度" onChange={setHeight} />
            <ParameterSlider label="環境光の強さ" value={env} min={0} max={2} step={0.1} onChange={setEnv} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「色だけ」から順に選ぶと、砂の波、港の壁、港の底の隅が、この順に見えてきます。
        「水深の色を付ける」を切ると、光だけで形がどこまで伝わるかを確かめられます。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted">
            <tr><th className="p-2 text-left">段階</th><th className="p-2 text-left">読めるようになるもの</th><th className="p-2 text-left">明るさを決めるもの</th></tr>
          </thead>
          <tbody>
            {STAGES.map(({ name, readable, decidedBy }, i) => (
              <tr key={name} className="border-t border-border">
                <td className="p-2 whitespace-nowrap">{i + 1}：{name}</td>
                <td className="p-2">{readable}</td>
                <td className="p-2">{decidedBy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「太陽の高さ」は、起伏の読みやすさを大きく変えます。15度まで下げると砂の波がはっきりし、90度（真上）にすると、起伏はほとんど見えなくなります。
        色を切って、沖の海底の明るさのばらつき（標準偏差。明るさは0〜255）を測ると、15度で約6.7、30度で約4.8、90度で約1.9でした。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        環境光は、空や壁ではね返って、あらゆる向きから届く光です。「環境光の強さ」を0にすると、太陽の当たらない面が真っ黒になります。2にすると、陸が真っ白に飛びます。
        最初の値の0.6は、影の中の形が見えて、明るい所も飛ばない強さを、絵を見て選んだものです。
      </p>
      <CodeBlock language="js" title="段階と操作を、材質と光の設定に反映する" code={excerpt(HARBOR.lightDemo, "terrain.material = hollowOnly", "contact.visible = ground;")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>flat</code>は、光を計算せず、色をそのまま出す材質（<code>MeshBasicMaterial</code>）です。<code>lit</code>は、光を計算する材質（<code>MeshStandardMaterial</code>）です。
        <code>layers</code>は切り口の材質で、環境光の強さを地形とそろえています。くぼみの画像を貼った<code>hollow</code>と、台の上の暗がりの<code>contact</code>は、あとの節で説明します。
      </p>
      <InfoBox type="info" title="地図の陰影は、左上から光を当てる">
        <p>
          北を上にした地図では、左上（北西）から光を当てて起伏の陰影を付けるのが慣習です。南から当てると、山と谷が逆に見える錯覚が起きることがあるためです。
          実際の日差しとは違う、読みやすさを優先した光です。3Dの模型は回せるので、このデモでは方角ではなく見え方に合わせ、最初の視点で左から差す向き（西南西）に太陽を置いています。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">明るさは、法線と光の向きの角度で決まる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        面が光の方を向いているほど明るく、横を向くほど暗くなります。計算は、法線の向き<code>n</code>と、面から光へ向かう向き<code>l</code>の内積です。
        法線は、面がどちらを向いているかを表すベクトルで、
        <Link href="/threejs/dataviz/grid-terrain" className="text-primary underline mx-1">格子データから地形を作る</Link>
        のページで頂点ごとに計算しました。
      </p>
      <CodeBlock language="glsl" title="拡散光の基本の式（ランバート反射）" code={`明るさ = 光の色 × 面の色 × max(0, dot(n, l))
// n：面の法線（長さ1）、l：面から光へ向かう向き（長さ1）
// 真上から当たるとdot = 1（最も明るい）、真横からだと0（光が当たらない）`} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        低い光ほど起伏が見える理由も、この式から分かります。傾き10度の斜面の明るさは、真上からの光では平らな所の98％で、ほとんど差がありません。
        高さ15度の光なら、光を向いた傾き10度の斜面は、平らな所の1.6倍になります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">太陽の光に、環境光を重ねる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        太陽のように一方向から当たる光（<code>DirectionalLight</code>）だけだと、当たらない面は真っ黒になります。
        実際の日陰で物が見えるのは、環境光も届いているためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この編の模型では、環境光を「架空の部屋を1回だけ撮った画像」から作ります。
        部屋（<code>room</code>）は、内側から見る大きな球です。上を空の青、水平を明るい灰、下を台の照り返しの茶で塗り、そこに白い窓を1枚置きました。
      </p>
      <CodeBlock language="js" title="部屋に窓を置き、撮った画像を環境光にする" code={excerpt(HARBOR.studio, "const windowLight = new THREE.Mesh(", "scene.environment =")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>PMREMGenerator</code>の<code>fromScene</code>は、原点に置いたカメラで部屋を6方向に撮り、360度の画像にします。さらに、ぼかしの強さを変えた画像も用意します。
        つやの無い面は強くぼかした画像を、つやのある面はくっきりした画像を読みます。こうして、材質の<code>roughness</code>（表面の粗さ）に合った明るさと映り込みになります。
        <code>0.03</code>は、最初にかけるぼかしの幅（ラジアン）です。できた画像を<code>scene.environment</code>に入れると、シーンの中の<code>MeshStandardMaterial</code>がすべて照らされます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        窓の色の<code>7</code>は、画面の白（1）の7倍の明るさという意味です。窓は、太陽の当たらない側（北北東）に置きました。太陽の陰になった面にも向きのある光が届くので、影の側でも形が読めます。
        つやの無い灰色の球に環境光だけを当てて測ると、窓を向いた面の明るさは、反対を向いた面の2.4倍でした。
      </p>
      <InfoBox type="info" title="HemisphereLightとの違い">
        <p>
          <code>HemisphereLight</code>も、上の色と下の色の2つで全体を照らし、影の側を明るくします。
          ただし明るさは、面がどれだけ上を向いているかだけで決まるので、横を向いた面は、どの方角でも同じ明るさです。水や金属への映り込みも生まれません。
          計算は内積1回と色の混ぜ合わせだけなので、向きの差や映り込みが要らない場面では、こちらで足ります。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">くぼみの暗さは、先に1回だけ計算しておく</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        Three.jsの環境光は、まわりの地形にさえぎられるかどうかを調べません。そのままでは、港の底の隅も、開けた海底と同じ明るさです。
        実際には、高い壁のすぐそばでは空の半分近くが隠れるので、暗くなります。この編で「くぼみの暗さ」と書いているのがこれで、CGではアンビエントオクルージョン（AO）と呼びます。
      </p>
      <CodeBlock language="js" title="1つの点から8方向を見て、空がどれだけ隠れるかを測る" code={excerpt(HARBOR.terrain, "const i = iz * n + ix, y =", "data.fill(255 *")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>ix</code>と<code>iz</code>は調べる目の番号、<code>y</code>はその高さです。<code>pos</code>は頂点の位置を並べた配列、<code>n</code>は格子の一辺の目の数、<code>step</code>は目の間隔です。
        8方向それぞれへ、1目ずつ<code>far</code>まで進み、見上げる傾きがいちばん急な所を<code>top</code>に残します。模型の外に出た方向は、そこで終わりです。
        <code>far</code>は、一辺の目の数の12分の1です。この模型の起伏は低く、それより遠い所はほとんど空を隠さないので、調べません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        見上げる角度がhのとき、地平線からその角度までの空は、半球全体の<code>sin(h)</code>倍の広さです。8方向の平均<code>hidden</code>が、隠れた空の割合になります。
        <code>1.3</code>は、くぼみを見分けやすくするために強めた値で、物理から決まる数ではありません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        地形は動かないので、計算は最初の1回で済みます。結果は、格子の目1つを1画素にした画像に残し、材質の<code>aoMap</code>に渡します。
        デモで「くぼみの画像を見る」をオンにすると、この画像だけを地形に貼って確かめられます。港の底の隅、岩礁の裾、砂の波の谷が灰色になります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>aoMap</code>が弱めるのは環境光だけです。太陽の光が届くかどうかは影が決めるので、二重には弱めません。
        デモの「環境光の強さ」を0にすると、「影」と「くぼみの暗さ」の絵が同じになることで確かめられます。
      </p>
      <InfoBox type="warning" title="文書では「2組目のUVが要る」、r160では1組目で動く">
        <p>
          UVは、頂点が画像のどこに当たるかを表す値です。Three.jsの文書には、<code>aoMap</code>には2組目のUVが要ると書かれています。r160で試すと、1組目の<code>uv</code>だけで動きます。
          どの組を使うかは画像の<code>channel</code>で選ぶ作りになっていて、初期値の0が1組目を指すためです。古い記事にある「uvをuv2という名前で写す」手順は要りません。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">影：シャドウマップ</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        陰影は「面の向き」だけで決まるので、別の物にさえぎられて暗くなる「影」は出ません。
        影を出すには、まず、光の位置から見た奥行きを撮って、画像に残します。この画像をシャドウマップと呼びます。ここから先は「影の画像」と書きます。
        海底や船を描くときは、「この点は、光から見て何かの奥にあるか」を、影の画像と比べて決めます。
      </p>
      <CodeBlock language="js" title="影を出すために必要な4か所" code={`renderer.shadowMap.enabled = true;   // 1. レンダラーで影を有効にする
sun.castShadow = true;               // 2. 光が影を作る
boat.castShadow = true;              // 3. 影を落とす物
seabed.receiveShadow = true;         // 4. 影を受ける物（地形は、落とす側にも入れる）`} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        太陽の光は平行なので、影の画像は、遠近の無いカメラ（<code>OrthographicCamera</code>）で撮ります。写るのは、光の向きに沿った直方体の中だけです。
        既定の範囲は上下左右とも±5なので、見せる物に合わせて決め直します。
      </p>
      <CodeBlock language="js" title="影を撮る範囲を、模型と影が収まる大きさにする" code={excerpt(HARBOR.shadowDemo, "const eye = sun.shadow.camera;", "eye.updateProjectionMatrix();")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3Dの1単位は100mなので、この範囲は、幅1,340m・高さ880m・奥行き1,280mです。2048×2048の画像に撮ると、1画素は、光から見て0.65m×0.43mの広さになります。
        範囲の数値を変えたら、<code>updateProjectionMatrix()</code>を呼んで、カメラの計算に反映します。
      </p>
      <Demo
        title="影の解像度とbiasを変えて、縁・縞・ずれを見比べる"
        code={SHADOW}
        height={460}
        params={{ cast, helper, size, bias }}
        controls={
          <>
            <div className="flex flex-wrap gap-2">
              <Toggle label="影を出す" value={cast} onChange={setCast} />
              <Toggle label="影を撮る範囲を表示" value={helper} onChange={setHelper} />
            </div>
            <div role="group" aria-label="影の画像の解像度" className="flex flex-wrap items-center gap-2">
              <span className="min-w-[120px] text-sm text-muted-foreground">解像度（一辺の画素）</span>
              {SIZES.map((value) => (
                <Toggle key={value} label={`${value}`} value={size === value} onChange={() => setSize(value)} />
              ))}
            </div>
            <ParameterSlider label="bias（×0.0001）" value={bias} min={-100} max={10} step={2} onChange={setBias} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        港の入口を見下ろしています。水を外してあるので、船の影は海底に落ちます。<code>bias</code>は、影かどうかを判定する奥行きをずらす量です。
        値を変えると、次のように見え方が変わります。
      </p>
      <ul className="list-disc pl-6 text-muted-foreground space-y-1 mb-4">
        <li>biasを0にする：海底の全体に、細かい縞が出る。10まで上げると、全体が影に入ったように暗くなる</li>
        <li>解像度を512にする：太い縞が出る。biasを-40まで下げると消える</li>
        <li>解像度を128にする：影の画像の1画素が約10mになり、長さ20mの漁船の影が、ぼやけて見分けられなくなる</li>
        <li>解像度を2048に戻し、biasを-100にする：防波堤の足元に光が漏れ、消波ブロックの影が消える</li>
        <li>影を切る：船や防波堤と、海底との位置の関係が読み取りにくくなる</li>
      </ul>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「影を撮る範囲を表示」をオンにすると、視点が引いて、オレンジの枠が現れます。枠の中だけが影の画像に写ります。太陽の側の面に貼ってあるのが、撮れた画像です。太陽に近い所ほど明るくしてあります。
      </p>

      <h3 className="text-xl font-bold mt-8 mb-3">縞が出る理由と、biasの決め方</h3>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        縞が出るのは、影の画像の1画素が、ある広さの海底を、1つの奥行きで代表するためです。光は斜めに当たるので、同じ1画素の中にも、太陽に近い側と遠い側があります。
        遠い側は「手前に何かある」と判定されて、暗くなります。<code>bias</code>を負の値にすると、判定する点を太陽の側へ寄せるので、この誤りが消えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        1画素が受け持つ幅が2倍になると、画素の中の奥行きの差も2倍になり、必要なbiasも2倍になります。
        このデモの港の底で、縞が消える値を測ると、4096で-4、2048で-8、1024で-16、512で-32でした。太陽に背を向けた斜面では画素の中の差が増えるので、最初の値は、少し余裕を持たせた-12にしています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>bias</code>の単位は、範囲の奥行きを0〜1とした割合です。この範囲では、-0.0012が1.5m、-0.01が約13mにあたります。影は、物からその分だけ離れた所で始まります。これが、影のずれです。
        縞が消える値のうち、0にいちばん近いものを選ぶのは、ずれを小さくするためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        縞を見やすくするため、このデモでは設定を2つ変えています。
        1つ目は、<code>normalBias</code>を0にしたことです。影を調べる位置を面の向きへ持ち上げる調整で、光が面をかすめるように当たる所ほど、効き目が大きくなります。模型のほかのデモでは0.02にして、biasと一緒に使っています。
        2つ目は、影の画像に、海底の表の面も描いたことです（<code>shadowSide: THREE.DoubleSide</code>）。標準では、光から見て裏を向いた面だけを描くので、この海底では縞が出ません。
      </p>
      <CodeBlock language="js" title="解像度を変えたら、前の影の画像を捨てる" code={excerpt(HARBOR.shadowDemo, "if (sun.shadow.mapSize.x !== size) {", "sun.shadow.map = null;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>mapSize</code>の値を変えるだけでは、一度作られた影の画像の大きさは変わりません。前の画像を捨てると、次に影を撮るときに、新しい大きさで作り直されます。
        縁のぼけの幅も、解像度で決まります。まわりの画素を読んで縁をやわらげる方式（<code>PCFSoftShadowMap</code>）では、<code>shadow.radius</code>を変えてもぼけは変わりません。
      </p>
      <div className="space-y-4">
        <InfoBox type="warning" title="仕様では「影が出る」、実測では縞やずれが出ることがある">
          <p>
            仕様では、光から見た奥行きを比べるだけで、影かどうかが決まります。実測では、面に縞模様（シャドウアクネ）が出たり、影が物から離れて見えたりすることがあります。奥行きを、画素ごとに1つの値でしか持てないためです。
            直す順番は、範囲を狭める、解像度を上げる、残った縞をbiasで消す、です。先の2つは、1画素が受け持つ幅を狭くするので、必要なbiasも小さくなります。
          </p>
        </InfoBox>
        <InfoBox type="info" title="範囲を確かめるだけなら、1行で足りる">
          <p>
            影が途中で切れる、出ない、というときは、<code>scene.add(new THREE.CameraHelper(sun.shadow.camera))</code>で範囲の線を出し、見せたい物が収まっているかを先に確かめます。
            このデモの枠は、撮れた画像も貼って見せるために、自分で描いたものです。
          </p>
        </InfoBox>
      </div>

      <h2 className="text-2xl font-bold mt-10 mb-4">台の上に、にじんだ暗がりを敷く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        太陽の影は、太陽と反対の側にだけ落ちます。机に置いた実物の模型では、影と反対の側にも、縁に沿って薄い暗がりができます。模型が、環境光をさえぎるためです。
        上のデモの段階を「陰影」にして、「台の上の暗がり」を切ると、模型が台から浮いて見えます。
      </p>
      <CodeBlock language="js" title="影を受ける透明な床と、にじんだ暗がり" code={excerpt(HARBOR.studio, "const floor = new THREE.Mesh(", "scene.add(contact);")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>floor</code>の<code>ShadowMaterial</code>は、影の当たった所だけを描く、透明な材質です。床の色を背景とそろえる手間が要りません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>contact</code>は、模型が光をさえぎる量を計算したものではなく、ぼかした四角の画像を1枚敷いただけです。模型の形が四角く、動かないので、これで足ります。
        ぼかしには、Canvasの<code>shadowBlur</code>（図形に付ける影のぼけ）を使います。四角そのものは要らないので、枠の左へ1,000画素ずらして描き、影だけを右へ1,000画素ずらして、枠の中に落としています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        画像には色を付けず、濃さだけを白黒で描いて<code>alphaMap</code>に渡します。色の付いた半透明の画像を貼ると、暗がりの縁に色の輪が出ます。Canvasは、色に透明度を掛けた値を8bitで持つので、薄い所ほど色の段が粗くなるためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>depthWrite: false</code>は、この板が奥行きを記録して、すぐ下の床を隠すのを防ぐ設定です。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">影は、変わったときだけ撮り直す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        影を出すと、光の側からもう1回描くので、描く量がほぼ倍になります。上の影のデモで1フレームの三角形を数えると、影を撮らないときは約22万枚、撮るときは約44万枚でした。
        この模型は動かないので、影の画像を1回撮れば、使い回せます。
      </p>
      <CodeBlock language="js" title="影の撮影を、自動から手動に変える" code={excerpt(HARBOR.studio, "renderer.shadowMap.enabled = true;", "renderer.shadowMap.needsUpdate = true;")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>autoUpdate</code>を切ると、毎フレームの撮影が止まります。<code>needsUpdate</code>を<code>true</code>にすると、次の描画で1回だけ撮り、終わると<code>false</code>に戻ります。
        太陽や船を動かしたら、その場で<code>needsUpdate</code>を<code>true</code>にします。忘れると、影だけが前の場所に残ります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        動く物が多くて毎フレーム撮る場合は、画質を選べるようにして、性能の低い端末では影を切る、という作りがよく使われます。負荷の測り方は、
        <Link href="/threejs/dataviz/performance" className="text-primary underline mx-1">測って軽くする</Link>
        のページで扱います。
      </p>
      <InfoBox type="warning" title="仕様では描いた数が分かる、実測では影の分が入らない">
        <p>
          仕様では、<code>renderer.info.render.triangles</code>で、描いた三角形の数が分かります。影を撮るフレームで実際に読むと、影の分が入っていませんでした。このデモで使っているr160は、影を撮り終えた所で数を0に戻すためです。新しい0.187は、影を撮る前に戻すので、影の分も入ります。
          r160で影も含めて数えるときは、<code>renderer.info.autoReset = false</code>にして、描く前に自分で<code>renderer.info.reset()</code>を呼びます。上の44万枚は、この方法で数えた値です。
        </p>
      </InfoBox>

      <div className="mt-8">
        <CodingChallenge
          title="箱の影を床に落とす"
          description="影が無いと、箱が床に載っているのか、浮いているのかを見分けられません。レンダラー・床・箱・光の4か所の設定を埋めて、箱の影を床に落としてください。"
          preview
          initialCode={`const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe2e8ea);
const aspect = window.innerWidth / window.innerHeight;
const camera = new THREE.PerspectiveCamera(24 / Math.min(1, aspect), aspect, 0.1, 100);
camera.position.set(4, 4.4, 6); camera.lookAt(0.45, 0.55, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.enabled = ___;
document.body.appendChild(renderer.domElement);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2),
  new THREE.MeshLambertMaterial({ color: 0xd3dadc })
);
floor.receiveShadow = ___;
scene.add(floor);
const box = new THREE.Mesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshStandardMaterial({ color: 0x2f8fa8, roughness: 0.6 })
);
box.position.y = 1;
box.castShadow = ___;
scene.add(box);

scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa4a6, 1.4));
const sun = new THREE.DirectionalLight(0xfff0da, 2.2);
sun.position.set(-3, 5, 2);
sun.castShadow = ___;
scene.add(sun);
renderer.render(scene, camera);`}
          answer={`renderer.shadowMap.enabled = true;
floor.receiveShadow = true;
box.castShadow = true;
sun.castShadow = true;`}
          keywords={["shadowMap.enabled = true", "receiveShadow = true", "castShadow = true"]}
          hints={[
            "レンダラー全体で影の計算を有効にします",
            "影を受ける側（床）に設定します",
            "影を作る側は、光と箱の2か所です",
          ]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="地形の上に細かい縞模様が出ました。縞が消える操作はどれでしょうか？"
          options={[
            { label: "shadow.biasを少し負の値にする", correct: true },
            { label: "光の強さを上げる" },
            { label: "影を撮る範囲を広げる" },
          ]}
          explanation="縞はシャドウアクネで、面が自分自身の影の判定に引っかかるために出ます。biasで判定を少しずらすと消えます。範囲を広げると、影の画像の1画素が受け持つ幅が広がるので、縞はかえって強くなります。先に範囲を狭めておくと、小さいbiasで済みます。"
        />
      </div>
    </PageLayout>
  );
}
