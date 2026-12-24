import { useState } from "react";
import { Link } from "wouter";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import CodePreview from "@/components/CodePreview";
import CodingChallenge from "@/components/CodingChallenge";
import Quiz from "@/components/Quiz";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import Demo, { Toggle } from "@/features/threejs/Demo";
import { excerpt } from "@/features/threejs/excerpt";
import { LIGHTHOUSE, SAMPLES, assembly, basicsDemo } from "@/features/threejs/lighthouse";

const LAMPS = basicsDemo("lamps");
const DAYLIGHT = basicsDemo("daylight");
const { studio } = LIGHTHOUSE;

/** デモ`lamps`の`KINDS`と同じ並び */
const KINDS = [
  { label: "平行光", code: "DirectionalLight", unit: "ルクス", shadow: "どれも同じ向き", use: "太陽・月" },
  { label: "点光源", code: "PointLight", unit: "カンデラ", shadow: "放射状に広がる", use: "電球・灯" },
  { label: "スポットライト", code: "SpotLight", unit: "カンデラ", shadow: "放射状。円の中だけ", use: "投光器・舞台の照明" },
  { label: "面の光", code: "RectAreaLight", unit: "ニト", shadow: "落とさない", use: "窓・四角い照明" },
  { label: "空と床からの光", code: "HemisphereLight", unit: "決まりなし", shadow: "落とさない", use: "屋外の、空からの光" },
  { label: "一様な光", code: "AmbientLight", unit: "決まりなし", shadow: "落とさない", use: "影の中を明るくする補助" },
];

/** 時間帯ごとの明るさ。ボタンを押すと、まとめて切り替わる */
const HOURS = [
  { label: "昼", key: 1.6, rim: 0.8, walls: 0.8, flame: 0 },
  { label: "夕方", key: 2.4, rim: 0.4, walls: 0.5, flame: 10 },
  { label: "夜", key: 0.15, rim: 0.2, walls: 0.2, flame: 50 },
];

export default function LightPage() {
  const [kind, setKind] = useState(0);
  const [hour, setHour] = useState(0);
  const [key, setKey] = useState(HOURS[0].key);
  const [rim, setRim] = useState(HOURS[0].rim);
  const [walls, setWalls] = useState(HOURS[0].walls);
  const [flame, setFlame] = useState(HOURS[0].flame);
  const pick = (i: number) => {
    setHour(i);
    setKey(HOURS[i].key);
    setRim(HOURS[i].rim);
    setWalls(HOURS[i].walls);
    setFlame(HOURS[i].flame);
  };

  return (
    <PageLayout>
      <h1 className="mb-6">ライト（光）</h1>

      <WhyNowBox tags={["DirectionalLight", "PointLight", "影の設定", "光の単位"]}>
        <p>
          光は、物の形を伝えます。明るい側と暗い側があれば丸みが分かり、影があれば、床に置かれていることが分かります。
        </p>
        <p>
          このページでは、光を1つずつ足した後、光の種類と単位、影の設定を順に調べます。最後に、同じ灯台を、昼から夜まで照らし分けます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">光を1つずつ足す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        最小の組み合わせは、空と床からの光（<code>HemisphereLight</code>）と、太陽の光（<code>DirectionalLight</code>。平行光）の2つです。空と床からの光は影の側の暗さを、太陽の光は明るい側と影の向きを決めます。
      </p>
      <CodePreview language="javascript" layout="vertical" title="光と影を、順に足す" code={SAMPLES.lights} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        空と床からの光の強さ<code>2</code>を<code>0</code>にすると、影の側が真っ黒になります。太陽の強さ<code>3</code>を<code>0</code>にすると、丸みと影が消え、平らな絵になります。
        <code>sun.position.set(-3, 5, 3)</code>の<code>5</code>を<code>2</code>にすると、太陽が低くなり、影が2.5倍の長さに伸びます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>MeshStandardMaterial</code>は、光も映り込む景色も無ければ、黒く描かれます。光が無くても見えるのは、<code>MeshBasicMaterial</code>のように光の計算をしない材質と、自分で光る色（<code>emissive</code>）を付けた所です。材質の違いは、「<Link href="/threejs/basics/material" className="text-primary underline underline-offset-2">マテリアル（質感）</Link>」で説明します。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">光の種類を見比べる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        同じ物に、種類の違う光を1つずつ当てました。「平行光」から「面の光」までは、光源をどれも同じ場所に置いています。手前に並べた細い柱の影を比べると、光の出方の違いが分かります。
      </p>
      <Demo
        title="光の種類を1つずつ当てる"
        code={LAMPS}
        height={460}
        params={{ kind }}
        controls={
          <div role="group" aria-label="光の種類" className="flex flex-wrap gap-2">
            {["並べて見る", ...KINDS.map(({ label }) => label)].map((label, i) => (
              <Toggle key={label} label={label} value={kind === i} onChange={() => setKind(i)} />
            ))}
          </div>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        平行光の影は、どれも同じ向きです。太陽のように遠い光を表すので、光源の位置から決まるのは向きだけで、明るさはどこでも同じです。点光源とスポットライトの影は放射状に広がり、光源から離れるほど長くなります。面の光は、面のいろいろな所から届くので、影の縁がやわらかくなります。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="光の種類と、単位・影の比較">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted">
            <tr>
              <th className="p-2 text-left">光の種類</th>
              <th className="p-2 text-left">コードの名前</th>
              <th className="p-2 text-left">強さの単位</th>
              <th className="p-2 text-left">影</th>
              <th className="p-2 text-left">向いている物</th>
            </tr>
          </thead>
          <tbody className="text-muted-foreground">
            {KINDS.map(({ label, code, unit, shadow, use }) => (
              <tr key={code} className="border-t border-border">
                <td className="p-2 whitespace-nowrap">{label}</td>
                <td className="p-2"><code>{code}</code></td>
                <td className="p-2 whitespace-nowrap">{unit}</td>
                <td className="p-2 whitespace-nowrap">{shadow}</td>
                <td className="p-2 whitespace-nowrap">{use}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        自分の場面で光源の位置を確かめたいときは、<code>THREE.PointLightHelper</code>や<code>THREE.DirectionalLightHelper</code>に光を渡して作り、場面に足します。位置と向きが、線で表示されます。
      </p>
      <InfoBox type="info" title="面の光（RectAreaLight）は、影を落とさない">
        <p>
          <code>RectAreaLight</code>は、使う前に<code>RectAreaLightUniformsLib</code>の<code>init()</code>を呼びます。効くのは<code>MeshStandardMaterial</code>と<code>MeshPhysicalMaterial</code>で、影は作れません。このデモの「面の光」は、影も見せるために、面の中で位置をずらした光を何枚も重ねて描いています。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">強さの単位は、光の種類で違う</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        平行光の単位はルクスで、面に届く光の量を表します。点光源とスポットライトの単位はカンデラで、光源が出す光の強さです。カンデラの光は、届く量が距離の2乗で弱まります。1m先で1なら、2m先で4分の1、3m先で9分の1です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        長さの単位は自由に決められますが、光の計算は1を1mとして進みます。20カンデラの灯は、2.6離れた面を約3ルクスで照らします（20÷2.6÷2.6）。短いコードの太陽が3なので、灯をそれと同じ明るさに見せたいときは、このくらいの値から始めます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        面の光の単位はニトで、1平方メートル当たりのカンデラです。同じ強さのまま面を広げると、出る光の量も増えます。空と床からの光と、一様な光には単位の決まりがありません。数字の効き方は、平行光と同じです。
      </p>
      <InfoBox type="warning" title="古い記事の強さのままだと、暗く描かれる">
        <p>
          仕様では、光の強さは上の単位で扱います。実測では、古い記事の値（一様な光0.4・平行光0.8など）のままだと、いまのThree.jsでは暗く描かれることがあります。理由は、r155より前の標準の設定が、強さに円周率（約3.14）を掛けてから計算していたためです。
        </p>
        <p className="mt-2">
          一様な光・空と床からの光・平行光は、値をおよそ3倍にすると、前と同じ明るさに戻ります。0.4なら1.3、0.8なら2.5です。点光源とスポットライトは、届く距離（<code>distance</code>）を決めなければ、前の標準では弱まりませんでした。3倍したうえで、照らす距離の2乗も掛けます。短いコードの、空と床からの光を0.4、太陽を0.8に書き換えると、灯台も床も暗くなります。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">影は、5つの設定で出る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        影は、最初は切れています。短いコードの3番のように、次の5つを決めると出ます。1から4のどれかが抜けると、エラーは出ずに、影だけが消えます。
        5には最初の値があるので、影が途切れたり、縁が粗かったりするときに直します。
      </p>
      <ol className="list-decimal list-inside mb-4 space-y-1 text-muted-foreground">
        <li>レンダラー: <code>renderer.shadowMap.enabled = true</code></li>
        <li>影を作る光: <code>sun.castShadow = true</code></li>
        <li>影を落とす物: <code>mesh.castShadow = true</code></li>
        <li>影を受ける物: <code>mesh.receiveShadow = true</code></li>
        <li>影を撮る範囲と解像度: <code>sun.shadow.camera</code>の左右上下と、<code>sun.shadow.mapSize</code></li>
      </ol>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        Three.jsは、先に、光から見た奥行きの画像（影の地図）を描きます。本番の絵では、光からの奥行きを地図と比べ、地図より奥にある所を影にします。平行光が最初に撮る範囲は、光の向く先を中心に上下左右5ずつです。範囲の外に置いた物の影は出ません。
      </p>
      <InfoBox type="info" title="解像度を上げても、影の縁が粗いことがある">
        <p>
          仕様では、影の地図は<code>mapSize</code>で決めた画素の数になります。実測では、画素の数を増やしても、影の縁が階段の形に見えることがあります。理由は、1画素が受け持つ広さが、撮る範囲で決まるためです。
        </p>
        <p className="mt-2">
          幅10を512画素で撮ると、1画素は約0.02です。幅を100に広げると、約0.2になります。短いコードの<code>range</code>を50にすると、影がぼけて、ほとんど見えなくなります。見せたい物が入るだけの範囲にしぼり、それでも足りなければ画素を増やします。影を撮る範囲は、<code>THREE.CameraHelper</code>に<code>sun.shadow.camera</code>を渡して作り、場面に足すと見えます。
        </p>
      </InfoBox>
      <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
        影を受ける面に、細かい縞が出ることがあります（シャドウアクネ）。地図の1画素は、奥行きを1つしか覚えません。面が光に対して傾いていると、同じ画素の中で手前と奥ができ、面が自分の影に入ったと判定されます。片面の材質では、Three.jsが裏側の面を地図に描くので、縞は出にくくなっています（影の種類が<code>VSMShadowMap</code>のときを除く）。両面を描く材質（<code>side: THREE.DoubleSide</code>）では出ます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>bias</code>で比べる奥行きをずらすか、<code>normalBias</code>で面の向きに少しずらすと、縞が消えます。ずらし過ぎると、影が足もとから離れ、物が浮いて見えます（ピーターパン現象）。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        短いコードの<code>bias</code>の<code>-0.0002</code>を<code>0</code>にすると、塔の足もとの日なたに、影がにじみます。<code>-0.002</code>にすると浮き玉の影が消え、<code>-0.005</code>にすると塔の影も根元から離れます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        小さな数で大きく変わるのは、平行光の<code>bias</code>が、影を撮る奥行きに対する割合だからです。奥行きは最初500あるので、<code>-0.001</code>で約0.5ずれます。縞が消える値のうち、0にいちばん近い値を選びます。
      </p>
      <CodeBlock language="js" title="撮影台の、影の設定" code={excerpt(studio, "light.castShadow = true;", "Object.assign(light.shadow.camera")} />

      <h2 className="text-2xl font-bold mt-10 mb-4">昼から夜へ、光だけを変える</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        形と材質はそのままで、光だけを変えます。時間帯を選ぶと、下の4つの明るさもまとめて切り替わります。主役の光は、昼と夕方は太陽、夜は月です。輪郭の光と部屋の光は、暗くなる側を補う光で、役割は次の節で説明します。倍の数字は、撮影台のふだんの明るさを1としています。灯の明かりのcdは、カンデラの記号です。
      </p>
      <Demo
        title="灯台を、昼・夕方・夜の光で照らす"
        code={DAYLIGHT}
        height={500}
        params={{ hour, key, rim, walls, flame }}
        controls={
          <>
            <div role="group" aria-label="時間帯" className="flex flex-wrap gap-2">
              {HOURS.map(({ label }, i) => <Toggle key={label} label={label} value={hour === i} onChange={() => pick(i)} />)}
            </div>
            <ParameterSlider label="主役の光" value={key} min={0} max={3} step={0.05} unit="倍" onChange={setKey} />
            <ParameterSlider label="輪郭の光" value={rim} min={0} max={3} step={0.05} unit="倍" onChange={setRim} />
            <ParameterSlider label="部屋の光" value={walls} min={0} max={2} step={0.05} unit="倍" onChange={setWalls} />
            <ParameterSlider label="灯の明かり" value={flame} min={0} max={100} step={1} unit="cd" onChange={setFlame} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        夕方は、太陽を低くして橙に寄せ、空からの光に見立てた部屋の光を、青くしています。影の中が青く見えるのは、太陽が届かず、おもに部屋の光が当たるためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        夜は、主役の光を、弱い月の光に替えます。代わりに、灯室の点光源が床を照らし、手すりの影を放射状に落とします。主役・輪郭・部屋の光を0にすると、灯の明かりだけが残ります。
      </p>
      <CodeBlock language="js" title="灯の明かり" code={excerpt(assembly("daylight"), "const glow = new THREE.PointLight", "lamp.castShadow = false;")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        点光源は、光る玉のすぐ上に置いています。玉と同じ高さでは、下へ向かう光を見晴らし台が遮り、床の明るい所が灯台から遠ざかります。下にある玉が影を落とす設定のままだと、見晴らし台が暗くなり、床に届く光も減ります。そこで、玉の<code>castShadow</code>を切ります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        玉が光って見えるのは材質の色（<code>emissive</code>）で、周りを照らすのは点光源です。片方だけでは足りないので、両方を一緒に強めます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        点光源の影の地図は、上下と前後左右の6方向に描きます。平行光の6倍の回数だけ場面を描くので、影を落とす点光源は、必要な所だけに置きます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">撮影台の光を、主役・輪郭・部屋に分ける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        このマニュアルの撮影台は、商品の撮影と同じように、役割の違う3つの光で物を照らします。主役の光は左の上から当て、形と影の向きを決めます。輪郭の光は右から当て、暗くなる側の縁を照らします。部屋の光は壁と天井からの光で、影の中の明るさを決めます。上のデモで1つずつ0や最大にすると、それぞれの役割が分かります。
      </p>
      <CodeBlock language="js" title="主役と輪郭の照明" code={excerpt(studio, "const LAMPS = [", "];")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        照明は、点ではなく、大きな四角い面です。つやのある屋根や真ちゅうの玉には、この四角が映ります。映った四角の曲がり方から、見る人は丸みや角を読み取ります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        映り込みの画像は、照明と同じ位置・大きさ・明るさの板を置いた小さな部屋を、1回撮って作ります。光の強さも、同じ板の面積と距離から求めます。1か所の値から両方を作るので、光の来る向きと、映る照明の位置が食い違いません。
      </p>
      <CodeBlock language="js" title="板の面積と距離から、光の強さを求める" code={excerpt(studio, "// 照明の面積と距離から", "lamp.light =")} />
      <CodeBlock language="js" title="部屋を撮って、映り込みの画像にする" code={excerpt(studio, "mirror = pmrem.fromScene(", "scene.environment =")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        大きな面の照明は、影をやわらかくします。影を落とす物が床から遠いほど、影の縁は広くぼけます。次の<code>size</code>は、照明の大きさを距離で割った値です。遮る物との間（<code>gap</code>）を掛けると、ぼかす幅になります。
      </p>
      <CodeBlock language="glsl" title="影をぼかす幅" code={excerpt(studio, "float gap =", "float wide =")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        さらに、照明の面の中で光の出る点をずらした絵を重ね、ぼけをなめらかにします。重ね方は、「<Link href="/threejs/basics/renderer" className="text-primary underline underline-offset-2">レンダラーの仕組み</Link>」で説明しています。
      </p>

      <CodingChallenge
        title="灯室の明かりで、手すりの影を落とす"
        description="灯室の明かりが床を照らしているのに、手すりと柱の影がありません。灯の明かりが影を落とすように、1行を書き換えてください。"
        preview
        edits={["lamp.castShadow = false;"]}
        initialCode={`// 準備：場面・カメラ・レンダラー
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x263644);
scene.fog = new THREE.Fog(0x263644, 7, 15);
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 100);
camera.position.set(1.7, 2.6, 4.6);
camera.lookAt(0, 0.45, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// 部品を1つ作って、場面に置く
function add(geometry, color, x, y, z) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
}
add(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), 0xb7c4c8, 0, 0, 0);

// 灯室：丸い台・柱・手すり・屋根
add(new THREE.CylinderGeometry(0.64, 0.68, 0.1, 96), 0x7d8688, 0, 0.05, 0);
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * 2 * Math.PI, x = 0.56 * Math.cos(a), z = 0.56 * Math.sin(a);
  add(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 16), 0x3a4347, x, 0.55, z);
}
add(new THREE.TorusGeometry(0.56, 0.02, 16, 96).rotateX(Math.PI / 2), 0x3a4347, 0, 0.36, 0);
add(new THREE.ConeGeometry(0.72, 0.5, 96), 0xb02a20, 0, 1.28, 0);

// 光：月の光（影は付けない）と、灯室の中の灯
scene.add(new THREE.HemisphereLight(0xb4cbe6, 0x3a4450, 0.8));
const moon = new THREE.DirectionalLight(0xc4d8f0, 1.4);
moon.position.set(-3, 5, 3);
scene.add(moon);
const globe = new THREE.Mesh(
  new THREE.SphereGeometry(0.14, 48, 32),
  new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.2, 2.2) })   // 1を超える、灯の色
);
const lamp = new THREE.PointLight(0xffb866, 12);
globe.position.y = lamp.position.y = 0.62;
lamp.shadow.mapSize.set(1024, 1024);
lamp.shadow.camera.near = 0.1;  // 灯の近くの柱と手すりも、影に入れる
lamp.shadow.radius = 3;
// 次の行を書き換える
lamp.castShadow = false;
scene.add(globe, lamp);

renderer.render(scene, camera);`}
        answer={`lamp.castShadow = true;`}
        keywords={["lamp.castShadow = true"]}
        hints={["レンダラー・手すり・柱・床の設定は済んでいます。残りは、影を作る光の設定です。lampのcastShadowをtrueにします"]}
      />

      <Quiz
        question="点光源から1m離れた壁が、ちょうどよい明るさでした。壁を2m離すと、壁に届く光はどうなりますか？"
        options={[
          { label: "変わらない" },
          { label: "2分の1になる" },
          { label: "4分の1になる", correct: true },
          { label: "8分の1になる" },
        ]}
        explanation="点光源の光は、距離の2乗で弱まります。距離が2倍なら、届く光は4分の1です。同じ明るさに戻すには、強さを4倍にします。"
      />

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li>空と床からの光で影の側の暗さを、太陽の光で明るい側と影の向きを決める</li>
          <li>平行光の影は同じ向き、点光源とスポットライトの影は放射状。面の光・空と床からの光・一様な光は影を落とさない</li>
          <li>平行光はルクス、点光源とスポットライトはカンデラ。カンデラの光は、距離の2乗で弱まる</li>
          <li>影は、レンダラー・光・落とす物・受ける物・撮る範囲の5つをそろえる。縞は<code>bias</code>と<code>normalBias</code>で消す</li>
          <li>主役・輪郭・部屋に分けて照らし、映り込みも同じ照明から作る</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
