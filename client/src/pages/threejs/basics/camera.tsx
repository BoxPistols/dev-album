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
import Demo from "@/features/threejs/Demo";
import { excerpt } from "@/features/threejs/excerpt";
import { SAMPLES, assembly, basicsDemo } from "@/features/threejs/lighthouse";

const RANGE_DEMO = basicsDemo("frustum");
const FOCUS_DEMO = basicsDemo("focus");

/** 手前の限界と奥の限界の間に、いつも空けておく距離 */
const GAP = 0.5;

const FOUR_VALUES = [
  { name: "画角（fov）", text: "画面の下の端から上の端までが入る、縦の角度です。ほかの角度と違い、単位は度です。既定は50です。" },
  { name: "縦横比（aspect）", text: "描く枠の幅を、高さで割った数です。枠の形が変わったら、合わせて変えます。" },
  { name: "手前の限界（near）", text: "カメラからこの距離より手前の物は写りません。既定は0.1で、0より大きい数を渡します。" },
  { name: "奥の限界（far）", text: "カメラからこの距離より奥の物は写りません。既定は2000です。" },
];

/** 24ビットの奥行きで見分けられる、いちばん小さな差（far 1000のとき） */
const DEPTH_STEPS = [
  { near: "0.01", at10: "約0.0006", at100: "約0.06" },
  { near: "0.1", at10: "約0.00006", at100: "約0.006" },
  { near: "1", at10: "約0.000006", at100: "約0.0006" },
];

export default function CameraPage() {
  const [fov, setFov] = useState(45);
  const [distance, setDistance] = useState(6.5);
  const [near, setNear] = useState(2);
  const [far, setFar] = useState(10);
  const [focus, setFocus] = useState(9);
  const [open, setOpen] = useState(0.3);

  // 手前の限界が奥の限界を追い越さないように、もう片方も動かす
  const changeNear = (value: number) => {
    setNear(value);
    setFar((current) => Math.max(current, value + GAP));
  };
  const changeFar = (value: number) => {
    setFar(value);
    setNear((current) => Math.min(current, value - GAP));
  };

  return (
    <PageLayout>
      <h1 className="mb-6">カメラを理解する</h1>

      <WhyNowBox tags={["画角（fov）", "near・far", "lookAt", "ピントとぼけ"]}>
        <p>
          同じ場面でも、カメラの置き方で、物は迫って見えたり、遠くに並んで見えたりします。商品の見本でも、ゲームでも、見せたい印象はカメラで決まります。
        </p>
        <p>
          このページでは、画角と距離の関係から始めて、写る範囲を決める4つの値、縦長の画面で横が切れる理由、遠くの面がちらつく理由を順に確かめます。最後に、写真のようなレンズのぼけを作ります。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">画角と距離で、奥行きの見え方が変わる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        画角は、カメラが一度に見渡す角度です。広い画角で近づいて撮る絵と、狭い画角で離れて撮る絵は、主役の大きさが同じでも、奥行きの見え方が違います。桟橋の杭で比べます。杭はどれも同じ大きさで、手前から奥へ等しい間隔で並んでいます。
      </p>
      <CodePreview language="javascript" layout="vertical" title="画角を変えて撮る" code={SAMPLES.lens} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        2行目の<code>fov</code>を<code>20</code>に書き換えてください。手前の赤い杭はほぼ同じ大きさのままで、奥の灯台が約3倍の大きさに写ります。杭と杭の間も詰まって見えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        赤い杭の大きさがほとんど変わらないのは、3行目の式で、画角を狭めた分だけカメラを離しているためです。写したい高さの半分（ここでは1.7）を<code>tan(画角 / 2)</code>で割ると、離す距離が出ます。画角75度では約2.2、20度では約9.6です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        物の写る大きさは、カメラからの距離に反比例します。灯台は、赤い杭より16だけ奥にあります。カメラが杭から2.2の所にあれば、灯台までの距離は杭の約8倍ですが、9.6まで離れると約2.7倍に縮まります。遠近の強さを決めているのは距離で、画角は、そこから切り取る広さを決めています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        灯台のデモの多くは、20〜35度の画角で、離れて撮っています。手前と奥の大きさの差が小さくなり、模型の形が素直に伝わるためです。部屋や街の中に立っているように見せたいときは、50〜75度に広げて、近づいて撮ります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">4つの値で、写る範囲が決まる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>new THREE.PerspectiveCamera(fov, aspect, near, far)</code>の4つの値が、カメラに写る範囲を決めます。
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {FOUR_VALUES.map(({ name, text }) => (
          <div key={name} className="bg-card border border-border rounded-lg p-4">
            <h3 className="text-base font-semibold text-foreground mb-2">{name}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{text}</p>
          </div>
        ))}
      </div>
      <Demo
        title="カメラに写る範囲を、外から見る"
        code={RANGE_DEMO}
        height={460}
        params={{ fov, distance, near, far }}
        controls={
          <>
            <ParameterSlider label="画角" value={fov} min={15} max={75} step={1} unit="度" onChange={setFov} />
            <ParameterSlider label="灯台までの距離" value={distance} min={5} max={7.5} step={0.1} onChange={setDistance} />
            <ParameterSlider label="手前の限界" value={near} min={0.1} max={8} step={0.1} onChange={changeNear} />
            <ParameterSlider label="奥の限界" value={far} min={4} max={14} step={0.1} onChange={changeFar} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        橙色の枠が手前の限界、青緑の枠が奥の限界です。どちらも、カメラの向きに沿って測った距離にある、平らな面です。写るのは、2つの面にはさまれた範囲の中だけです。先を切り落とした四角すいの形をしているので、この範囲を視錐台（frustum）と呼びます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        灯台までの距離が6.5のとき、手前の限界を6.4まで上げると、灯台の前半分が切れます。奥の限界を7まで下げると、台座の後ろと、その先の床が消えます。近づいたら物が欠けた、遠くの物が急に消えた、というときは、この2つの値を見直します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        切り口は、手前の限界の枠と同じ橙色で塗りました。ふつうの物は表の面だけを描くので、何もしないと、切れた所から向こうが透けて見えます。
      </p>
      <CodeBlock
        language="js"
        title="カメラの値を変え、位置と向きを決める"
        code={excerpt(assembly("frustum"), "shot.fov = p.fov", "shot.lookAt(0, LOOK, 0)")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        4つの値を後から変えたら、<code>updateProjectionMatrix()</code>を呼びます。カメラは、4つの値から作った計算の表（投影行列）を覚えていて、呼ばれるまで作り直しません。位置と向きは描くたびに読み直されるので、呼ぶ必要はありません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>EYE</code>はカメラの高さ（3）、<code>LOOK</code>は見る点の高さ（1.8）です。
        <code>lookAt</code>は、呼んだときの位置から、向きを1回だけ計算します。位置を決めてから呼び、カメラを動かした後は、もう一度呼びます。
      </p>

      <InfoBox type="info" title="遠近の無いカメラ">
        <p>
          <code>OrthographicCamera</code>は、近くの物も遠くの物も同じ大きさで写します。画角の代わりに、写す範囲の左・右・上・下を長さで渡します。図面、2Dの画面、見下ろし型のゲームのように、大きさや位置をそろえて見せたいときに使います。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">縦長の画面では、横が切れる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        画角は縦の角度なので、縦に写る広さは、画面の形が変わっても同じです。横に写る広さは、縦の広さに縦横比を掛けた値になります。縦の画角が35度のとき、横の画角は、16:9の横長の画面では約59度、9:16の縦長の画面では約20度です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        横長の画面で左右に余裕のあった絵も、縦長の画面では両端から切れます。縦横比が1より小さいときは、カメラを離すか、画角を広げます。画面の形から距離を決める書き方は、<Link href="/threejs/applied/responsive" className="text-primary underline underline-offset-2">レスポンシブ対応</Link>で扱います。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">nearを小さくしすぎると、遠くの面がちらつく</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        何も切れないように、<code>near</code>を0.01のような小さい数にしておく、という決め方は避けます。遠くで重なっている2つの面の、前後が分からなくなるためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        描くときは、画素ごとに奥行きの値を記録し、手前の面だけを残します。この値の目盛りは、カメラの近くで細かく、遠くで粗くなっています。目盛りのほぼ半分は、<code>near</code>からその2倍の距離までに使われます。<code>near</code>が0.01なら、0.01から0.02までの間です。残りの半分で、その先の全部を見分けます。次の表は、奥行きを24ビットの細かさで記録したときに、見分けられる差です。
      </p>
      <div className="overflow-x-auto mb-4 rounded-lg border border-border" tabIndex={0} role="region" aria-label="nearの値ごとの、見分けられる奥行きの差">
        <table className="w-full text-sm">
          <caption className="p-3 text-left text-muted-foreground">
            24ビットの奥行きで見分けられる、いちばん小さな差（<code>far</code>は1000）
          </caption>
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="p-3 text-left text-foreground whitespace-nowrap">near</th>
              <th scope="col" className="p-3 text-left text-foreground whitespace-nowrap">距離10の所</th>
              <th scope="col" className="p-3 text-left text-foreground whitespace-nowrap">距離100の所</th>
            </tr>
          </thead>
          <tbody>
            {DEPTH_STEPS.map(({ near: value, at10, at100 }) => (
              <tr key={value} className="border-t border-border">
                <th scope="row" className="p-3 text-left font-mono text-foreground whitespace-nowrap">{value}</th>
                <td className="p-3 text-muted-foreground whitespace-nowrap">{at10}</td>
                <td className="p-3 text-muted-foreground whitespace-nowrap">{at100}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        距離100の所に、2枚の板を0.02だけ離して重ね、斜めに向けて描くと、<code>near</code>が0.01では、後ろの板の色が、縞になったり、一面に出たりします。0.1と1では、前の板の色だけが見えます。カメラを少し動かすだけで出方が変わるので、動いている間はちらついて見えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>near</code>は、主役が切れない範囲で、できるだけ大きくします。<code>far</code>も、いちばん奥の物が入る距離までにします。
      </p>
      <InfoBox type="info" title="奥行きの細かさは、端末で違うことがある">
        <p>
          仕様では、奥行きの記録は16ビット以上とだけ決まっています。実測では、24ビットになることがあります。理由は、使う細かさを、端末とブラウザが選ぶためです。上の表は24ビットの計算です。16ビットなら、<code>near</code>が1でも、距離100で見分けられる差は約0.15まで粗くなります。
        </p>
        <p className="mt-2">
          細かさは、<code>gl.getParameter(gl.DEPTH_BITS)</code>で調べられます。<code>gl</code>は<code>renderer.getContext()</code>で取り出します。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">レンズのぼけを作る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        Three.jsのカメラは、大きさの無い1つの点から場面を見ています。そのため、どの距離の物も同じようにはっきり写り、ぼけは出ません。
        <code>PerspectiveCamera</code>には<code>focus</code>という値もありますが、左右の目に別々の絵を見せる立体視で使う物です。変えても、ふつうの絵は変わりません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        写真のレンズには、大きさがあります。レンズの左の端から見た場面と、右の端から見た場面は、少しずれています。ずれた絵が全部重なって、1枚の写真になります。ピントの合った距離の物は同じ位置に重なり、それより手前と奥の物は、ずれた分だけぼけます。
      </p>
      <Demo
        title="ピントの合う距離と、レンズの大きさを変える"
        code={FOCUS_DEMO}
        height={460}
        params={{ focus, open }}
        controls={
          <>
            <ParameterSlider label="ピントの合う距離" value={focus} min={6} max={16} step={0.1} onChange={setFocus} />
            <ParameterSlider label="レンズの直径" value={open} min={0} max={0.4} step={0.02} onChange={setOpen} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ラベルの数字は、カメラからの奥行きと、ぼけの直径です。ピントの合う距離を約6.3にすると手前の浮きが、約15.5にすると奥の浮きがはっきりします。レンズの直径を0にすると、Three.jsのカメラのままの、全部がはっきりした絵に戻ります。
      </p>
      <CodeBlock
        language="js"
        title="カメラをレンズの中でずらし、絵を戻す"
        code={excerpt(assembly("focus"), "const lens = {", "camera.setViewOffset(") + "\n};"}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        カメラの位置を、レンズと同じ大きさの円の中で少しずつずらします。ずらしただけでは、近い物ほど大きくずれて、全部がぼけます。そこで、ピントの合う距離の物がずれた分だけ、絵を戻してから重ねます。その距離の物は、どの絵でも同じ位置に重なるので、はっきりします。絵を重ねて平均する仕組みは、<Link href="/threejs/basics/renderer" className="text-primary underline underline-offset-2">レンダラーの仕組み</Link>で説明します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>onLayer</code>に足した処理は、1枚描く前に呼ばれます。<code>n</code>は何枚目かを0から数えた番号、<code>STILL</code>は重ねる枚数の上限です。ずらす先は、約137.5度（<code>2.39996</code>ラジアン）ずつ回しながら、中心から外へ並べた点です。この角度で回すと、点が列にならず、円の中に偏りなく散らばります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        絵を戻すのは、<code>setViewOffset</code>です。絵を切り取る位置を、画素の数でずらします。<code>rate</code>は、ピントの合う距離にある長さ1の物が、何画素に写るかを表します。
        <code>scene.onBeforeRender</code>に入れた関数は、場面を描く直前に、Three.jsが呼びます。いまの切り取り方（<code>camera.view</code>）には、輪郭をなめらかにするための小さなずれが入っているので、消さずに足します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この方法は、重ねる枚数だけ場面を描き直すので、止まった絵を仕上げるのに向いています。動き続ける場面では、1枚だけ描いて、奥行きの値からぼかす幅を決める<Link href="/threejs/applied/post-processing" className="text-primary underline underline-offset-2">後処理</Link>を使います。
      </p>

      <CodingChallenge
        title="灯台の全体を、枠に収める"
        description="カメラが灯台の足もとを見ているので、てっぺんが枠の外に出ています。見る点の高さを、灯台の真ん中の1.6に直して、全体を枠に収めてください。"
        preview
        edits={["camera.lookAt(0, 0, 0);"]}
        initialCode={`// 準備：場面・レンダラー・光・床
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, 9, 22);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xeaf2f6, 0x9aa5a6, 2));
const sun = new THREE.DirectionalLight(0xfff0dc, 3);
sun.position.set(-3, 5, 3);
sun.castShadow = true;
sun.shadow.radius = 6;
sun.shadow.blurSamples = 16;
sun.shadow.bias = -0.0002;
scene.add(sun);

// カメラ：位置を決めてから、見る点を決める
const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 100);
camera.position.set(2.8, 2.4, 6.8);
camera.lookAt(0, 0, 0); // ここを書き換える

// 部品を1つ作って、場面に置く
function add(geometry, color, x, y, z) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
}
add(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), 0xb7c4c8, 0, 0, 0);
const rock = new THREE.IcosahedronGeometry(1.1, 1).scale(1, 0.3, 0.9);
rock.computeVertexNormals(); // 面ごとに明るさを変えて、角ばった岩にする
add(rock, 0x8d8578, 0, 0.1, 0);

// 灯台：足もとから、てっぺんの飾りまでの高さは3.2
add(new THREE.CylinderGeometry(0.36, 0.52, 1.9, 64), 0xf1ece2, 0, 1.25, 0);
add(new THREE.CylinderGeometry(0.42, 0.46, 0.5, 64), 0xb02a20, 0, 1.3, 0);
add(new THREE.BoxGeometry(0.26, 0.42, 0.1), 0x6b4a30, 0.12, 0.62, 0.46);
add(new THREE.CylinderGeometry(0.5, 0.46, 0.1, 64), 0xf1ece2, 0, 2.25, 0);
add(new THREE.CylinderGeometry(0.24, 0.24, 0.4, 64), 0xffd27a, 0, 2.5, 0);
add(new THREE.ConeGeometry(0.4, 0.4, 64), 0xb02a20, 0, 2.9, 0);
add(new THREE.SphereGeometry(0.07, 32, 16), 0xd8a648, 0, 3.13, 0);

renderer.render(scene, camera);`}
        answer={`camera.lookAt(0, 1.6, 0);`}
        keywords={["0, 1.6, 0"]}
        hints={["lookAtに渡す3つの数は、見る点のx・y・zです。高さはyなので、2番目の数を1.6にします"]}
      />

      <Quiz
        question="横長の画面では左右に余裕のあった絵が、縦長のスマホでは左右が切れました。カメラの設定は、縦横比のほかは同じです。なぜですか？"
        options={[
          { label: "スマホでは、fovの値が自動で小さくなるから" },
          { label: "fovは縦の角度なので、画面が縦長になると、横に写る広さだけが狭くなるから", correct: true },
          { label: "nearが大きくなり、両端の物が切り取られるから" },
          { label: "縦長の画面では、カメラが物に近づくから" },
        ]}
        explanation="縦に写る広さは、fovと距離だけで決まります。横に写る広さは、それに縦横比を掛けた値なので、縦長の画面ほど狭くなります。"
      />

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li>遠近の強さは距離で、切り取る広さは画角で決まる</li>
          <li><code>fov</code>・<code>aspect</code>・<code>near</code>・<code>far</code>の4つで、写る範囲が決まる。変えたら<code>updateProjectionMatrix()</code>を呼ぶ</li>
          <li><code>lookAt</code>は、位置を決めた後に呼ぶ</li>
          <li><code>fov</code>は縦の角度。縦長の画面では、横に写る広さが狭くなる</li>
          <li><code>near</code>は、主役が切れない範囲で大きくする</li>
          <li>レンズのぼけは、カメラを少しずつずらした絵を重ねて作る</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
