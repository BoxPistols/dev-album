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
import { LIGHTHOUSE, SAMPLES, assembly, basicsDemo } from "@/features/threejs/lighthouse";

const DEMO = basicsDemo("family");

/** デモの土台の、レンダラー・場面・カメラを作る所。短いコードと同じ書き方にそろえ、`window.`は省く */
const STAGE_START = excerpt(LIGHTHOUSE.stage, "const renderer =", "const camera =").replace(/window\./g, "");

/** 灯室が塔に載っているときの高さ。模型の`RAIL`と同じ値 */
const SEATED = 2.94;

const THREE_THINGS = [
  { name: "場面（scene）", role: "描く物を入れる入れ物です。" },
  { name: "カメラ（camera）", role: "どこから、どの向きに、どれだけの広さを見るかを決めます。" },
  { name: "レンダラー（renderer）", role: "場面とカメラから1枚の絵を作り、ページに置いたcanvasへ描きます。" },
];

export default function ScenePage() {
  const [turn, setTurn] = useState(0);
  const [height, setHeight] = useState(3.5);

  return (
    <PageLayout>
      <h1 className="mb-6">シーンを作ろう</h1>

      <WhyNowBox tags={["場面・カメラ・レンダラー", "座標の軸", "親と子（Group）", "ラジアン"]}>
        <p>
          Three.jsは、3Dの場面を組み立てて、ブラウザの中に描くJavaScriptのライブラリです。商品の見本、データの表示、ゲームなどに使われています。
        </p>
        <p>
          このページでは、短いコードで1枚の絵を描き、それを立体に見える絵へ変えます。続けて、基礎編と応用編を通して使う灯台の模型を回し、たくさんの部品をまとめて動かす仕組みを確かめます。
        </p>
        <p>
          基礎編と応用編のコードは、このサイトのプレビューに合わせて、Three.js 0.160.1で動きます。本文に出てくるr160やr183は、Three.jsのバージョンの番号です。r160は0.160と同じ物を指します。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">最小のコードで、1枚描く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">3Dの絵を描くのに必要な物は、次の3つです。</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        {THREE_THINGS.map(({ name, role }) => (
          <div key={name} className="bg-card border border-border rounded-lg p-4">
            <h3 className="text-base font-semibold text-foreground mb-2">{name}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{role}</p>
          </div>
        ))}
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        場面に置く物は、形（geometry）と材質（material）を組み合わせて作ります。組み合わせた1つの物を、Three.jsではMeshと呼びます。
      </p>
      <CodePreview language="javascript" layout="vertical" title="立方体を1枚描く" code={SAMPLES.first} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        出てきたのは、平らな赤い四角です。立方体なのに奥行きが見えない理由は、2つあります。
      </p>
      <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground leading-relaxed">
        <li>カメラが真正面にあるので、手前の面だけが見えていて、ほかの面はその後ろに隠れています</li>
        <li><code>MeshBasicMaterial</code>は光を計算しない材質なので、どの面も同じ色で塗られます</li>
      </ul>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        カメラに渡した<code>35</code>は画角で、一度に見渡す角度を表します。残りの3つの値と合わせて、<Link href="/threejs/basics/camera" className="text-primary underline underline-offset-2">カメラを理解する</Link>で説明します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        コードは書き換えられます。<code>camera.position.set(0, 0, 5);</code>を<code>camera.position.set(0.8, 0.6, 5);</code>にすると、上と右の面も見える位置に変わります。それでも3つの面が同じ色なので、角の欠けた四角に見えます。四角が左下へ寄るのは、カメラを右上へ動かしても、向きは変わらないためです。
      </p>
      <InfoBox type="info" title="描かれるのは、renderを呼んだときの1枚だけ">
        <p>
          <code>renderer.render(scene, camera)</code>は、その時点の場面を1枚だけ描きます。最後の行の後ろに<code>cube.position.x = 1;</code>を足しても、絵は変わりません。値を変えてから、もう一度<code>render</code>を呼ぶと変わります。この繰り返しが、<Link href="/threejs/basics/animation" className="text-primary underline underline-offset-2">アニメーション</Link>です。
        </p>
      </InfoBox>
      <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
        <code>scene.add</code>で場面に足すのは、絵に写る物と、それを照らす光です。カメラは<code>render</code>に直接渡すので、足さなくても描けます。カメラも足すのは、画面に付いてくる計器のような物を、カメラに取り付けて描くときだけです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        自分のプロジェクトで動かすときは、<code>npm install three</code>でライブラリを入れ、コードの先頭に<code>{"import * as THREE from 'three';"}</code>を足します。上のプレビューは、この準備を済ませた状態で動いています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">軸の向きと、長さの単位</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        位置は、<code>(x, y, z)</code>の3つの数で表します。xは右、yは上、zは手前へ向かって増えます。CSSの<code>top</code>は下へ行くほど増えますが、Three.jsのyは上へ行くほど増えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        作ったばかりのカメラは、場面の原点<code>(0, 0, 0)</code>にあり、zが減る向き、つまり奥を見ています。立方体も原点にあるので、そのままではカメラが立方体の中に入り、何も写りません。短いコードでカメラのzを5にしたのは、手前へ下がって、外から見るためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        長さの単位は決まっていません。1を1mとするか1cmとするかは、作る人が決めます。この後に出てくる灯台の模型は、1を10cmと決めて作りました。高さは約4.2なので、机に載る42cmほどの模型です。先に単位を決めておくと、後から足す物の大きさに迷いません。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">カメラの向き・光・影で、立体に見せる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        平らな四角を、箱に見える絵へ変えます。足した物は3つです。コードの中の1〜3の番号が、下の説明と対応しています。
      </p>
      <CodePreview language="javascript" layout="vertical" title="立体に見せる" code={SAMPLES.lit} />
      <ol className="list-decimal pl-6 mb-4 space-y-3 text-muted-foreground leading-relaxed">
        <li>
          カメラの向き。カメラを右上の手前へ動かし、<code>lookAt</code>で立方体の方へ向けました。上・手前・右の3つの面が同時に見えます。カメラは、動かしても向きが変わりません。位置を変えたら、<code>lookAt</code>で向きも決めます。
        </li>
        <li>
          光。材質を、光を計算する<code>MeshStandardMaterial</code>に替え、太陽と、空と床からの光で照らしました。太陽は左上の手前から当たるので、上の面がいちばん明るく、手前、右の順に暗くなります。
          <code>scene.add(sun);</code>の行を消すと、手前と右の面が同じ明るさになり、間の角が見えなくなります。
        </li>
        <li>
          床と影。影は、物がどこに置かれているかを伝えます。<code>cube.castShadow = true;</code>の行を消すと、床に載っているのか、浮いているのかが分からなくなります。影は、最初はオフになっています。レンダラー・光・影を落とす物・影を受ける物のそれぞれで、オンにすると出ます。
        </li>
      </ol>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この場面・カメラ・レンダラー・光・床は、以後のページの短いコードでも使う準備です。画素の細かさは<Link href="/threejs/basics/renderer" className="text-primary underline underline-offset-2">レンダラーの仕組み</Link>、光の強さと影の設定は<Link href="/threejs/basics/light" className="text-primary underline underline-offset-2">ライト（光）</Link>で、1つずつ説明します。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">部品を親と子にして、まとめて動かす</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        灯台の模型は、円柱・輪・球・箱などの部品を、いくつも組み合わせて作ってあります。部品を1つずつ動かす代わりに、入れ物（Group）に入れて、入れ物ごと動かします。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        入れ物を親、中に入れた物を子と呼びます。子の位置と向きは、親の原点と軸から測ります。親を動かすと、測る基準が動くので、子も付いてきます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        下のデモでは、灯台を親、灯室（灯の入った、てっぺんの部屋）を子にしました。それぞれに、原点（丸い点）と3本の軸を付けてあります。長い軸が灯台、短い軸が灯室です。軸のうち、物に隠れている所は破線で描いています。ラベルの<code>position.y</code>は高さ、<code>rotation.y</code>はy軸のまわりの向きです。向きの単位は、この節の最後で説明します。
      </p>
      <Demo
        title="灯台を回し、灯室だけを持ち上げる"
        code={DEMO}
        height={460}
        params={{ turn, height }}
        controls={
          <>
            <ParameterSlider label="全体の向き" value={turn} min={-180} max={180} step={5} unit="度" onChange={setTurn} />
            <ParameterSlider label="灯室の高さ" value={height} min={SEATED} max={3.7} step={0.02} onChange={setHeight} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「全体の向き」を動かすと、塔も扉も灯室も、軸ごと一緒に回ります。変えているのは、親の<code>rotation.y</code>だけです。子は親の軸から見て動いていないので、子の<code>position.y</code>と<code>rotation.y</code>は、回しても変わりません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「灯室の高さ」を動かすと、今度は子の<code>position.y</code>だけが変わります。灯・窓枠・屋根は灯室の入れ物に入っているので、まとめて上がります。いちばん下げると、灯室が塔に載ります。
      </p>
      <CodeBlock
        language="js"
        title="灯室の入れ物を作り、灯台の子にする"
        code={excerpt(assembly("family"), "const lantern = ", "lantern.attach(part)")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>RAIL</code>は見晴らし台の床の高さ（2.94）、<code>upper</code>は灯室の部品を集めた配列です。もとは灯台の子だった部品を、灯室の子に付け替えています。
        <code>add</code>で付け替えると、<code>position</code>の値がそのままで測る基準だけが変わるため、部品が別の高さへ飛びます。<code>attach</code>は、見た目の位置が変わらないように、<code>position</code>のほうを計算し直します。
      </p>
      <CodeBlock
        language="js"
        title="操作の値を、親と子に渡す"
        code={excerpt(assembly("family"), "lighthouse.rotation.y = ", "lantern.position.y = p.height")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        向きは、度ではなくラジアンで渡します。180度がπ（約3.14）なので、30度は約0.52です。換算は<code>THREE.MathUtils.degToRad</code>に任せます。ラベルの<code>rotation.y</code>が、「全体の向き」の度の値と違うのは、このためです。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">デモの土台も、同じ3つから始まる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        基礎編と応用編のデモは、同じ土台の上で動いています。土台の最初の部分は、このページの短いコードと同じ、レンダラー・場面・カメラです。
      </p>
      <CodeBlock language="js" title="デモの土台の、最初の部分" code={STAGE_START} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        続きには、マウス・指・キーで視点を回す操作と、描き直しの繰り返しが入っています。灯台を照らす照明と、影を受ける床は、撮影台という部品にまとめました。デモの下の「このデモの全コード」には、使っている部品が、つなぐ順に並んでいます。別のページで説明する部品には、そのページの題名を添えました。
      </p>

      <CodingChallenge
        title="積み木の灯台に、灯室を載せる"
        description="灯室が、塔の中に埋まっています。灯室の入れ物（lantern）の高さを、塔の上の面と同じ2.2に直して、塔の上に載せてください。"
        preview
        edits={["lantern.position.y = 1.5;"]}
        initialCode={`// 準備：場面・カメラ・光・床
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, 9, 22);
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
camera.position.set(3.4, 3, 6.4);
camera.lookAt(0, 1.6, 0);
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
sun.shadow.bias = -0.0005;  // 部品どうしが接する所の、にじみを防ぐ値
scene.add(sun);

// 部品を1つ作って、親に付ける。高さ（y）は、親の原点から測る
function add(parent, geometry, color, y) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = y;
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
}
add(scene, new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), 0xb7c4c8, 0);

// 塔：高さ0.2の台の上に、高さ0.5の段を4つ積む
add(scene, new THREE.CylinderGeometry(1, 1, 0.2, 64), 0x8a5836, 0.1);
add(scene, new THREE.CylinderGeometry(0.6, 0.66, 0.5, 64), 0xf1ece2, 0.45);
add(scene, new THREE.CylinderGeometry(0.54, 0.6, 0.5, 64), 0xb02a20, 0.95);
add(scene, new THREE.CylinderGeometry(0.48, 0.54, 0.5, 64), 0xf1ece2, 1.45);
add(scene, new THREE.CylinderGeometry(0.42, 0.48, 0.5, 64), 0xb02a20, 1.95);

// 灯室：床・灯・屋根・飾りを、1つの入れ物にまとめる
const lantern = new THREE.Group();
// 次の行を書き換える
lantern.position.y = 1.5;
scene.add(lantern);
add(lantern, new THREE.CylinderGeometry(0.58, 0.52, 0.1, 64), 0xf1ece2, 0.05);
add(lantern, new THREE.CylinderGeometry(0.26, 0.26, 0.4, 64), 0xffd27a, 0.3);
add(lantern, new THREE.ConeGeometry(0.42, 0.4, 64), 0xb02a20, 0.7);
add(lantern, new THREE.SphereGeometry(0.07, 32, 16), 0xd8a648, 0.93);

renderer.render(scene, camera);`}
        answer={`lantern.position.y = 2.2;`}
        keywords={["lantern.position.y = 2.2"]}
        hints={["塔の上の面の高さは、台の0.2に、0.5の段を4つ足した2.2です。lantern.position.yをこの値にすると、床・灯・屋根・飾りがまとめて上がります"]}
      />

      <Quiz
        question="灯台（親）を90度回しました。このとき、灯室（子）のrotation.yを読むと、いくつですか？灯室には何もしていません。"
        options={[
          { label: "90" },
          { label: "π / 2（約1.57）" },
          { label: "0", correct: true },
          { label: "-π / 2（約-1.57）" },
        ]}
        explanation="子の値は、親から測った値です。親を回しても、子のrotationやpositionは変わりません。90度をラジアンで表したπ / 2は、親のrotation.yに入っています。"
      />

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li>場面・カメラ・レンダラーの3つで、1枚の絵を描く</li>
          <li>xは右、yは上、zは手前。長さの単位は、作る人が決める</li>
          <li>カメラの向き・光・影がそろうと、立体に見える</li>
          <li>部品は入れ物（Group）にまとめる。子の位置と向きは、親から測った値</li>
          <li>角度はラジアン。<code>THREE.MathUtils.degToRad</code>で度から直す</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
