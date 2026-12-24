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

const FORMS_DEMO = basicsDemo("forms");
const EXPLODED_DEMO = basicsDemo("exploded");

/** デモが形を作る式。`n`は周りの分割数 */
const MAKERS = [...assembly("forms").matchAll(/make: \(n\) => (new THREE\.\w+\(.+\)) \}/g)].map(([, maker]) => maker);
/** 上の式の、かっこの中の数の意味 */
const MAKER_NOTES = [
  "半径・横の分割・縦の分割",
  "輪と管の半径・断面の分割・輪の分割",
  "上と下の半径・高さ・周りの分割",
  "断面の線・周りの分割",
];
/** 形を作る式に、いまの分割数を入れて並べる */
const formsCode = (segments: number) =>
  MAKERS.map((maker, i) => {
    const call = maker.replace("n / 2", `${segments / 2}`).replace(/\bn\b/, `${segments}`);
    return `${call};`.padEnd(48) + `// ${MAKER_NOTES[i]}`;
  }).join("\n");

/** 角を丸めた円柱の、形を作る所まで。部品の中では省いている`THREE.`を、単独でも読めるように補う */
const DRUM_CODE = `${excerpt(LIGHTHOUSE.kit, "// wideとtallは", "const shape = new THREE.LatheGeometry").replace(/new Vector2/g, "new THREE.Vector2")}
  // このあと、模様の画像を貼る位置（uv）を決めて、shapeを返す
}`;

/** 塔を積む部分。1行が長いので、置く位置の前で折り返して載せる */
const TOWER_CODE = `${excerpt(LIGHTHOUSE.model, "const FOOT = 0.5", "STEP * (i + 0.5), 0);")}\n}`.replace(
  "paint.white, 0,",
  "paint.white,\n    0,"
);

/** 用意された形。引数の順と、分割数を省いたときの値（three r160） */
const SHAPES = [
  { name: "箱", code: "BoxGeometry(幅, 高さ, 奥行き)", fallback: "分割なし（1面が三角形2枚）" },
  { name: "平らな板", code: "PlaneGeometry(幅, 高さ)", fallback: "分割なし（三角形2枚）" },
  { name: "球", code: "SphereGeometry(半径, 横の分割, 縦の分割)", fallback: "横32・縦16" },
  { name: "円柱", code: "CylinderGeometry(上の半径, 下の半径, 高さ, 周りの分割)", fallback: "32" },
  { name: "円錐", code: "ConeGeometry(底の半径, 高さ, 周りの分割)", fallback: "32" },
  { name: "輪", code: "TorusGeometry(輪の半径, 管の半径, 管の断面の分割, 輪の分割)", fallback: "断面12・輪48" },
  { name: "回転体", code: "LatheGeometry(断面の線, 周りの分割)", fallback: "12" },
];

/** 分割数nのときの、三角形の数。デモのラベルに出る数と同じになる */
const countTriangles = (n: number) => ({ ball: n * (n - 2), ring: n * n, cylinder: 4 * n, rounded: 22 * n });

export default function GeometryPage() {
  const [segments, setSegments] = useState(12);
  const [net, setNet] = useState(true);
  const [pins, setPins] = useState(false);
  const [smooth, setSmooth] = useState(true);
  const [apart, setApart] = useState(100);
  const [byShape, setByShape] = useState(false);
  const count = countTriangles(segments);

  return (
    <PageLayout>
      <h1 className="mb-6">ジオメトリ（形）</h1>

      <WhyNowBox tags={["BoxGeometry", "三角形と法線", "分割数", "LatheGeometry", "InstancedMesh"]}>
        <p>
          3Dの物は、丸く見えても、平らな三角形の集まりです。形（geometry）は、その三角形の角がどこにあり、面がどちらを向いているかを持つデータです。
        </p>
        <p>
          このページでは、用意された形を並べるところから始めて、三角形の細かさの決め方と、本物らしく見える角の作り方を確かめます。最後に灯台を部品までばらし、どの形でできているかを見ます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">用意された形を並べる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        箱や球のような基本の形は、Three.jsに用意されています。大きさと細かさを数で渡すと形ができ、材質（material）と組み合わせると、場面に置ける1つの物（<code>Mesh</code>）になります。
      </p>
      <CodePreview language="javascript" layout="vertical" title="5つの形を並べる" code={SAMPLES.shapes} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        輪の行の<code>72</code>を<code>6</code>にすると、輪が六角形になります。<code>72</code>に戻し、同じ行の<code>24</code>を<code>3</code>にすると、輪の1周は丸いまま、管の断面が三角形になって、管が細く見えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        箱・球・円柱・円錐・輪は、原点（0, 0, 0）を真ん中にして作られます。床の上に置くには、高さの半分だけ持ち上げます。高さ1.3の円柱なら、<code>y</code>は0.65です。
      </p>
      <div
        className="overflow-x-auto mb-8 border border-border rounded-lg"
        tabIndex={0}
        role="region"
        aria-label="用意された形と引数の表"
      >
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="text-left p-3 font-semibold whitespace-nowrap">形</th>
              <th scope="col" className="text-left p-3 font-semibold">書き方（引数の順）</th>
              <th scope="col" className="text-left p-3 font-semibold">分割数を省いたとき</th>
            </tr>
          </thead>
          <tbody>
            {SHAPES.map(({ name, code, fallback }) => (
              <tr key={name} className="border-t border-border">
                <th scope="row" className="text-left p-3 font-medium whitespace-nowrap">{name}</th>
                <td className="p-3 text-muted-foreground"><code>{code}</code></td>
                <td className="p-3 text-muted-foreground">{fallback}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <InfoBox type="info" title="輪の分割数は、名前が似ている">
        <p>
          <code>TorusGeometry</code>の3番目は<code>radialSegments</code>、4番目は<code>tubularSegments</code>です。3番目が管の断面を、4番目が輪の1周を分けます。細い輪なら、断面は少なめ、輪は多めにします。灯台の手すりは、断面を12、輪を128に分けています。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">形は、三角形の集まり</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        形が持っているのは、点（頂点）の位置の一覧と、どの3点を結んで三角形にするかの番号です。頂点は、面がどちらを向いているかも一緒に持ちます。この向きを法線（normal）と呼びます。光がどれだけ当たるかは、法線と照明の向きから決まります。
      </p>
      <Demo
        title="分割数と、面の向きを変えて見る"
        code={FORMS_DEMO}
        height={400}
        params={{ segments, net, pins, smooth }}
        controls={
          <>
            <ParameterSlider label="周りの分割数" value={segments} min={6} max={64} step={2} onChange={setSegments} />
            <div role="group" aria-label="表示の切り替え" className="flex flex-wrap gap-2">
              <Toggle label="三角形の網" value={net} onChange={setNet} />
              <Toggle label="面の向き（法線）" value={pins} onChange={setPins} />
              <Toggle label="面をなめらかにつなぐ" value={smooth} onChange={setSmooth} />
            </div>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              三角形の数: 球{count.ball.toLocaleString()}枚、輪{count.ring.toLocaleString()}枚、円柱{count.cylinder.toLocaleString()}枚、角を丸めた円柱{count.rounded.toLocaleString()}枚
            </p>
          </>
        }
      />
      <CodeBlock
        language="js"
        title="いまの分割数で形を作るコード"
        code={formsCode(segments)}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        分割数を6まで下げ、三角形の網を消してみてください。球も輪も、面の中は丸く見えるのに、輪郭は角ばっています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「面をなめらかにつなぐ」が入っていると、隣り合う三角形が、角で同じ法線を使います。三角形の中では向きが少しずつ変わり、平らな面でも丸く見えます。変わるのは明るさだけで、三角形の位置は動きません。輪郭を丸くするには、分割数を増やします。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        自分のコードで三角形を見たいときは、材質に<code>wireframe: true</code>を付けます。面が消え、三角形の辺だけが残ります。角ばった面のまま見せたいときは、<code>flatShading: true</code>を付けます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">分割数は、画面に写る大きさで決める</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        分割数を<code>n</code>にした円は、正n角形です。本当の円とのすき間は、いちばん広い所で「半径×(1 - cos(π / n))」になります。画面に半径100pxで写る円なら、12分割で3.4px、24分割で0.9px、48分割で0.2pxです。すき間が1pxより小さくなる分割数を選べば、角はほとんど見えません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        多ければよいわけでもありません。球と輪は、分割数を2倍にすると、三角形がおよそ4倍になります。GPUは、頂点の位置と三角形の範囲をすべて計算し、影を落とす物なら、影を写すときにも同じ計算をします。小さく写る物や遠くの物は、少ない分割数で足ります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">角を丸めると、縁に光の線が出る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        本物らしく見えるかどうかは、物の角の作り方で変わります。<code>CylinderGeometry</code>の縁では、横を向いた面と上を向いた面が直角に出会い、間の向きの面がありません。照明の光を目へはね返す向きの面も無いので、縁は光らず、紙を切り抜いたように見えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        本物の物の角は、わずかに丸くなっています。丸い角には、真横から真上までのすべての向きが並ぶので、そのどこかが照明を目へはね返します。これが、縁に沿った細い光の線になります。上のデモで「面の向き（法線）」を表示すると、違いが分かります。円柱の縁に立つ針は、横向きと上向きの2本だけです。角を丸めた円柱では、針が扇のように開きます。
      </p>
      <CodeBlock
        language="js"
        title="角を丸めた円柱（drum）の形を作る"
        code={DRUM_CODE}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>LatheGeometry</code>（回転体）は、断面の線を軸のまわりに1周させて形を作ります。ろくろで作る器と同じ仕組みです。
        <code>drum</code>は、底の中心から始めて、下の丸い角、上の丸い角、上の面の中心の順に点を並べます。角の1つは、半径<code>round</code>の円の4分の1を、4つに分けた線です。同じ分割数で比べると、三角形は円柱の5.5倍になります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        箱の角を丸めるには、<code>three/addons/<wbr />geometries/<wbr />RoundedBoxGeometry.js</code>の<code>RoundedBoxGeometry(幅, 高さ, 奥行き, 角の分割, 角の半径)</code>が使えます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">灯台を、部品までばらす</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        このマニュアルで使う灯台は、回転体・円柱・輪・球・箱の形だけでできています。ばらす量を0％まで下げると、部品が元の位置へ戻ります。
      </p>
      <Demo
        title="灯台の部品と、その形"
        code={EXPLODED_DEMO}
        height={460}
        params={{ apart, byShape }}
        controls={
          <>
            <ParameterSlider label="ばらす量" value={apart} min={0} max={100} step={5} unit="％" onChange={setApart} />
            <Toggle label="形の種類で色を分ける" value={byShape} onChange={setByShape} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        台座・土台・塔・見晴らし台・屋根は、どれも角を丸めた円柱（<code>drum</code>）です。屋根は、上の半径をごく小さくしたものです。塔は、だんだん細くなる段を積んでいます。
      </p>
      <CodeBlock
        language="js"
        title="赤と白の段を積んで、塔にする"
        code={TOWER_CODE}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>slim(i)</code>は、<code>i</code>段目の下の半径です。上の半径には次の段の下の半径を使うので、継ぎ目に段差ができません。
        <code>put</code>は、形と材質から物を作り、親（ここでは灯台）の中の決まった位置に置く関数です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        手すりには、同じ柱が20本並びます。1本ずつ<code>Mesh</code>にすると、描く命令も20回になります。<code>InstancedMesh</code>なら、1つの形と材質を、置く場所だけ変えて何本でも、1回の命令で描けます。
      </p>
      <CodeBlock
        language="js"
        title="同じ柱を、輪の上に等間隔で並べる"
        code={excerpt(LIGHTHOUSE.kit, "function ring(", "parent.add(posts);") + "\n}"}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        壁の起伏、石の目地、木目は、形では作っていません。色と凹凸を描いた画像を、面に貼っています。作り方は
        <Link href="/threejs/applied/textures" className="text-primary underline underline-offset-2">テクスチャ</Link>
        のページで扱います。凹凸の画像が変えるのは光の当たり方だけで、輪郭は動きません。窓台や手すりのように、横から見て出っ張る物は形で作ります。
      </p>

      <InfoBox type="warning" title="作った後に、形を変えるとき">
        <p>
          <code>geometry.parameters</code>には作ったときの引数が残りますが、書き換えても形は変わりません。大きさだけを変えるなら、<code>mesh.scale</code>を使います。分割数や半径の比を変えるなら、新しい形を作って<code>mesh.geometry</code>に入れ、古い形は<code>dispose()</code>で片付けます。
        </p>
        <p className="mt-2">
          同じ形を何度も使うなら、1つだけ作り、いくつもの<code>Mesh</code>に渡します。頂点のデータは、GPUに1回送るだけで済みます。
        </p>
      </InfoBox>

      <CodingChallenge
        title="灯台の塔を、細くなめらかにする"
        description="塔が、上から下まで同じ太さの8角柱に見えます。形を作る行で、上の半径を0.32、周りの分割数を64に書き換えて、上が細い、なめらかな塔にしてください。"
        preview
        edits={["const tower = new THREE.CylinderGeometry(0.5, 0.5, 2.2, 8);"]}
        initialCode={`// 準備：場面・カメラ・光・床
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, 9, 22);
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
camera.position.set(2.4, 3.4, 7);
camera.lookAt(0, 1.7, 0);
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

// 部品を1つ作って、場面に置く
function add(geometry, options, y) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.5, ...options });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = y;
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
}
add(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), { color: 0xb7c4c8 }, 0);
add(new THREE.CylinderGeometry(0.95, 1, 0.24, 64), { color: 0x8d8a82 }, 0.12);

// 塔：赤と白の横じまを描いた画像を巻く
const pen = document.createElement('canvas').getContext('2d');
pen.canvas.width = pen.canvas.height = 320;
for (let i = 0; i < 5; i++) {
  pen.fillStyle = i % 2 ? '#b02a20' : '#f1ece2';
  pen.fillRect(0, i * 64, 320, 64);
}
const map = new THREE.CanvasTexture(pen.canvas);
map.colorSpace = THREE.SRGBColorSpace;
// 次の行を書き換える
const tower = new THREE.CylinderGeometry(0.5, 0.5, 2.2, 8);
add(tower, { map }, 1.34);

// 見晴らし台・灯室・屋根・てっぺんの玉
add(new THREE.CylinderGeometry(0.52, 0.51, 0.08, 64), { color: 0xf1ece2 }, 2.48);
add(new THREE.CylinderGeometry(0.24, 0.24, 0.4, 64), { color: 0xffe2a0, emissive: 0xc88a2c }, 2.72);
add(new THREE.ConeGeometry(0.36, 0.36, 64), { color: 0xb02a20 }, 3.1);
add(new THREE.SphereGeometry(0.06, 32, 16), { color: 0xc9963c }, 3.3);
renderer.render(scene, camera);`}
        answer={`const tower = new THREE.CylinderGeometry(0.32, 0.5, 2.2, 64);`}
        keywords={["CylinderGeometry(0.32, 0.5", "2.2, 64"]}
        hints={[
          "かっこの中は、上の半径・下の半径・高さ・周りの分割の順です。変えるのは、いちばん左の数です",
          "周りの分割は、いちばん右の数です。大きくすると、縁の角が無くなって丸くなります",
        ]}
      />

      <Quiz
        question="分割数が少ない球で、面をなめらかにつなぎました。角ばったまま残るのは、どこですか？"
        options={[
          { label: "光が当たっている所" },
          { label: "輪郭", correct: true },
          { label: "影の側の面" },
          { label: "角ばった所は残らない" },
        ]}
        explanation="なめらかにつなぐと、面の中の明るさは丸い球のように変わります。三角形の位置は変わらないので、背景との境目には角が残ります。"
      />

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li>形は、頂点の位置と、それを結んだ三角形と、面の向き（法線）でできている</li>
          <li>分割数は、画面に写る大きさから決める。すき間が1pxより小さければ足りる</li>
          <li>角を少し丸めると、縁に光の線が出る。円柱は<code>LatheGeometry</code>、箱は<code>RoundedBoxGeometry</code></li>
          <li>同じ物をたくさん並べるなら、<code>InstancedMesh</code>でまとめて描く</li>
          <li>細かな起伏は、形ではなく画像で付ける</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
