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
import { LIGHTHOUSE, SAMPLES, basicsDemo } from "@/features/threejs/lighthouse";

const OUTPUT = basicsDemo("output");
const LAYERING = basicsDemo("layering");
const { layers } = LIGHTHOUSE;

const RATIOS = [0.5, 1, 2];
/** デモ`output`の`LOOKS`と同じ並び */
const LOOKS = ["全体", "手すり", "灯室", "しま模様の縁"];
/** デモ`output`の`TONES`と同じ並び */
const TONES = [
  { label: "なし", code: "NoToneMapping" },
  { label: "Reinhard", code: "ReinhardToneMapping" },
  { label: "ACES", code: "ACESFilmicToneMapping" },
  { label: "AgX", code: "AgXToneMapping" },
];
/** 露出1で描いた灰色の面の、画面に出る値（0〜255）。並びは`TONES`と同じ */
const CURVES = [
  { light: 0.18, shown: [118, 109, 127, 128] },
  { light: 1, shown: [255, 188, 226, 202] },
  { light: 2, shown: [255, 213, 242, 224] },
  { light: 4, shown: [255, 231, 250, 239] },
  { light: 16, shown: [255, 248, 255, 254] },
];

/** 部品`layers.js`の`spread`と同じ式（照明の面の横と縦） */
const STEPS = [0.7548776662, 0.569840291];
const spread = (n: number, k: number) => (0.5 + (n + 1) * STEPS[k]) % 1;
/** 比べるための乱数。何度描いても同じ並びになる */
const random = (n: number, k: number) => {
  const x = Math.sin((n + 1) * (k ? 78.233 : 12.9898)) * 43758.5453;
  return x - Math.floor(x);
};

/** 48枚を重ねるときに、照明の面のどこから光を出すか */
function LightPoints({ name, at }: { name: string; at: (n: number, k: number) => number }) {
  return (
    <figure className="w-40">
      <svg viewBox="0 0 100 100" role="img" aria-label={`${name}で決めた48個の点の並び`} className="w-full rounded-md bg-card border border-border text-primary">
        {Array.from({ length: 48 }, (_, n) => (
          <circle key={n} cx={at(n, 0) * 96 + 2} cy={at(n, 1) * 96 + 2} r="1.7" fill="currentColor" />
        ))}
      </svg>
      <figcaption className="mt-1 text-center text-sm text-muted-foreground">{name}</figcaption>
    </figure>
  );
}

export default function RendererPage() {
  const [look, setLook] = useState(0);
  const [ratio, setRatio] = useState(1);
  const [smooth, setSmooth] = useState(false);
  const [shadow, setShadow] = useState(false);
  const [tone, setTone] = useState(0);
  const [exposure, setExposure] = useState(1);
  const [near, setNear] = useState(false);
  const [eye, setEye] = useState(true);
  const [light, setLight] = useState(true);

  return (
    <PageLayout>
      <h1 className="mb-6">レンダラーの仕組み</h1>

      <WhyNowBox tags={["WebGLRenderer", "devicePixelRatio", "トーンマッピング", "重ね描き"]}>
        <p>
          場面（scene）とカメラを用意しただけでは、画面には何も出ません。レンダラーが、カメラから見える物の色を1画素ずつ計算して1枚の絵にし、HTMLの<code>canvas</code>要素に描きます。
        </p>
        <p>
          同じ場面でも、レンダラーの設定によって、輪郭のなめらかさ・影・明るい所の見え方が変わります。このページでは、設定を1つずつ見比べた後、何枚も重ねて描くと輪郭と影がなめらかになる仕組みを調べます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">設定を1行ずつ書く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        レンダラーの設定は、描く前に1回だけ書きます。<code>renderer.render(scene, camera)</code>を呼ぶたびに、その設定で1枚の絵ができます。行の右のコメントは、その行を消したときの見え方です。画面の幅が狭いときは、コードを横に送ると読めます。
      </p>
      <CodePreview language="javascript" layout="vertical" title="設定をそろえたレンダラーで、浮き輪を描く" code={SAMPLES.setup} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>antialias: true</code>を<code>antialias: false</code>にすると、赤い輪と細い綱の縁が、階段の形になります。<code>antialias</code>は、輪郭の段をなめらかにする処理です。このページでは、輪郭の処理と呼びます。確かめたら元に戻し、ほかの行も1つずつ消してみてください。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>renderer.domElement</code>は、レンダラーが作った<code>canvas</code>要素です。ページに置いてある<code>canvas</code>へ描くときは、<code>{"new THREE.WebGLRenderer({ canvas, antialias: true })"}</code>のように、作るときに渡します。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">画素の比は、幅と高さの両方に効く</h2>
      <InfoBox type="info" title="devicePixelRatioは、端末ごとの固定の値ではない">
        <p>
          仕様では、<code>devicePixelRatio</code>は、CSSの1画素を画面の何画素で表すかの比です。このページでは、画素の比と呼びます。実測では、同じ端末でも値が変わることがあります。理由は、ブラウザでページを拡大すると、CSSの1画素が大きくなるためです。画素の細かさが違う画面へ、ウィンドウを動かしたときにも変わります。
        </p>
      </InfoBox>
      <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
        画素の比は、幅と高さの両方に掛かります。800×400の枠なら、比が1のとき32万画素、2なら4倍の128万画素、3なら9倍の288万画素です。
        1画素ごとに色を計算するので、手間も同じ割合で増えます。携帯の画面には、比が3のものもあります。
        <code>Math.min(2, devicePixelRatio)</code>と書けば、2を上限にできます。このマニュアルのプレビューも、2を上限にしています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        枠の大きさが変わったときは、レンダラーの大きさと、カメラの縦横比を直します。手順は「<Link href="/threejs/applied/responsive" className="text-primary underline underline-offset-2">レスポンシブ対応</Link>」で説明します。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">設定を変えて、見比べる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        線の左は、基準の設定で描いた絵です（輪郭の処理と影は有り、トーンマッピングはACES、露出0.5）。右は、操作で選んだ設定で描きます。右は、何も設定しないレンダラーから始まります。設定を1つずつ足して、左の絵に近づけてください。下の隅は、四角で囲んだ所を拡大した絵です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        トーンマッピングは、計算した明るさを画面の範囲に収める式です。Reinhard・ACES・AgXは、式の名前です。露出は、式に渡す前の明るさに掛ける倍率です。収める理由と、式ごとの違いは、次の節で説明します。
      </p>
      <Demo
        title="同じ灯台を、2つの設定で描く"
        code={OUTPUT}
        height={460}
        params={{ look, ratio, smooth, shadow, tone, exposure }}
        controls={
          <>
            <div role="group" aria-label="見る所" className="flex flex-wrap gap-2">
              {LOOKS.map((label, i) => <Toggle key={label} label={label} value={look === i} onChange={() => setLook(i)} />)}
            </div>
            <div role="group" aria-label="画素の比" className="flex flex-wrap gap-2">
              {RATIOS.map((value) => <Toggle key={value} label={`画素の比${value}`} value={ratio === value} onChange={() => setRatio(value)} />)}
            </div>
            <div role="group" aria-label="輪郭と影" className="flex flex-wrap gap-2">
              <Toggle label="輪郭の処理" value={smooth} onChange={setSmooth} />
              <Toggle label="影" value={shadow} onChange={setShadow} />
            </div>
            <div role="group" aria-label="トーンマッピング" className="flex flex-wrap gap-2">
              {TONES.map(({ label }, i) => <Toggle key={label} label={i ? label : "トーンマッピングなし"} value={tone === i} onChange={() => setTone(i)} />)}
            </div>
            <ParameterSlider label="露出" value={exposure} min={0.1} max={2} step={0.1} onChange={setExposure} />
          </>
        }
      />
      <CodeBlock
        language="js"
        title="右の絵の設定"
        code={`const renderer = new THREE.WebGLRenderer({ antialias: ${smooth} });
renderer.setPixelRatio(${ratio});
renderer.shadowMap.enabled = ${shadow};
renderer.toneMapping = THREE.${TONES[tone].code};
renderer.toneMappingExposure = ${exposure.toFixed(1)};`}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        最初の右の絵では、日の当たる白い壁が白く飛び、丸みが分かりにくくなっています。ACESを選び、露出を0.5まで下げると、左と同じ明るさになります。「しま模様の縁」を選んで輪郭の処理を入れると、塔の縁の段が、色の混ざった画素に置き換わります。
      </p>
      <InfoBox type="info" title="設定を足すと、増える計算">
        <ul className="list-disc list-inside space-y-1">
          <li>画素の比: 色を計算する画素の数が増える</li>
          <li>輪郭の処理: 1画素の中の数か所で、形に当たるかを調べる。形の縁だけに効き、影の縁や、画像の細かい模様の段は残る</li>
          <li>影: 光の位置から見た場面を、もう1回描く。影を落とす光の数だけ増える</li>
          <li>トーンマッピング: 1画素につき、式が1つ増える</li>
        </ul>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">1を超える明るさを、画面の範囲に収める</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        画面に出せる明るさは、0から1までです。光の計算の答えは、1を超えることがあります。そのまま出すと、1を超えた所はどれも同じ白になり、模様も丸みも消えます。トーンマッピングを使うと、どんな明るさも0から1の間に収まります。次の表は、露出を1にして、灰色の面の明るさを変えて描き、画面に出た値（0〜255）を読み取ったものです。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="トーンマッピングごとの、画面に出る値">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted">
            <tr>
              <th className="p-2 text-left">計算した明るさ</th>
              {TONES.map(({ label }) => <th key={label} className="p-2 text-left">{label}</th>)}
            </tr>
          </thead>
          <tbody className="text-muted-foreground">
            {CURVES.map(({ light: value, shown }) => (
              <tr key={value} className="border-t border-border">
                <td className="p-2">{value}</td>
                {shown.map((level, i) => <td key={TONES[i].label} className="p-2">{level}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「なし」は、1から先がすべて255です。ほかの3つは、2と4の間にも差が残ります。
        ACESは明暗の差がはっきり出て、強い光の当たった赤は橙に寄ります。AgXは差が穏やかで、強い光の当たった色は淡くなります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        露出（<code>toneMappingExposure</code>）は、暗い場面なら上げ、明るい場面なら下げます。「なし」のときは使われず、変えても絵は同じです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        最後に、計算用の値を画面用の値（sRGB）に変えます。明るさ0.18の灰色は、変えれば118、変えなければ46で、暗く沈みます。
        <code>outputColorSpace</code>は最初からsRGBなので、書かなくても変換されます。光のにじみや色の調整を足す手順は、「<Link href="/threejs/ocean/hdr" className="text-primary underline underline-offset-2">HDRと後処理</Link>」で説明します。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">何枚も重ねて、輪郭と影をなめらかにする</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        基礎編のデモは、少しずつ条件を変えて何枚も描き、平均した絵を画面に出しています。次の3つの絵は、左から、1枚だけ、4枚の平均、もっと多くの枚数の平均です。1枚の絵の影は縁が硬く、4枚では、ずれた影が重なって見えます。
      </p>
      <Demo
        title="重ねる枚数を変えて、影と輪郭を比べる"
        code={LAYERING}
        height={440}
        params={{ near, eye, light }}
        controls={
          <>
            <div role="group" aria-label="見る所" className="flex flex-wrap gap-2">
              <Toggle label="影を見る" value={!near} onChange={() => setNear(false)} />
              <Toggle label="手すりに寄る" value={near} onChange={() => setNear(true)} />
            </div>
            <div role="group" aria-label="1枚ごとにずらす物" className="flex flex-wrap gap-2">
              <Toggle label="見る位置をずらす" value={eye} onChange={setEye} />
              <Toggle label="照明をずらす" value={light} onChange={setLight} />
            </div>
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        輪郭がなめらかになるのは、1枚ごとに、見る位置を1画素の中でずらすためです。赤と白の境目にある画素は、ある1枚では赤、別の1枚では白になります。
        4枚の平均なら、混ざり方は5段階です。枚数を増やすほど段が細かくなります。
      </p>
      <CodeBlock language="js" title="見る位置を、1画素の中でずらす" code={excerpt(layers, "// 1画素の中でも、見る位置をずらす", "eye.setViewOffset(")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        影の縁がぼけるのは、照明に大きさがあるためです。1枚ごとに、照明の面の中で、光の出る点をずらします。どの点からも光が届く所は明るく、どの点からも届かない所は暗くなり、その間がぼけになります。物の足もとに近いほど、ぼけの幅は狭くなります。
      </p>
      <CodeBlock language="js" title="光の出る点をずらす" code={excerpt(layers, "function aim(n, eye) {", "dome.light.position.set(") + "\n  // …\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>dome</code>は、天井と壁からの光です。頭の上の半球の、いろいろな向きから当てます。物の足もとやすき間は、光の届く向きが少ないので、暗くなります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>spread(n, k)</code>は、n枚目に使う0から1の数です。kは、ずらす物の番号です。0と1が照明の面の横と縦、2と3が天井と壁の光の向き、4と5が画素の中の横と縦に当たります。
      </p>
      <CodeBlock language="js" title="かたよらずに散らばる数の列" code={excerpt(layers, "// n番目の点が、それまでの点のすき間に入る列", "const spread =")} />
      <div className="flex flex-wrap gap-6 mb-4">
        <LightPoints name="乱数" at={random} />
        <LightPoints name="spread" at={spread} />
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        図は、48枚を重ねるときに、照明の面のどこから光を出すかを並べたものです。乱数は、近くに固まる所と、空く所ができます。
        <code>spread</code>は、決まった数を足して1を超えた分を捨てるだけの式ですが、新しい点が、それまでの点のすき間に入ります。横の1方向について、影の縁の明るさを48枚で計算すると、正しい値とのずれの最大は、<code>spread</code>で0.03、乱数で平均0.12でした。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        1枚重ねるたびに、場面を1回と、影を照明の数だけ描きます。動いている間に何十枚も重ねると、計算もその枚数倍になります。そこで、動いている間は少ない枚数にとどめ、止まっている間に続きを足します。上限まで重なったら、描くのを休みます。次の<code>LAYERS</code>が1回に重ねる枚数、<code>STILL</code>が上限です。<code>SLOW</code>は、指で操作する端末や、GPU（絵を描く計算を受け持つ装置）の無い環境で<code>true</code>になります。
      </p>
      <CodeBlock language="js" title="重ねる枚数" code={excerpt(layers, "let LAYERS = SLOW", "const STILL =")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        平均するのは、画面の値ではなく、計算した明るさです。画面ではなく画像へ描く間は、Three.jsは、明るさを収める計算と、画面用の値への変換を行いません。この2つは、平均した後に1回だけ行います。半分の枚数だけ明るさ4の光が届く所は、平均すると明るさ2になり、ACESでは242と出ます。1枚ずつ変換してから平均すると125になり、影のぼけが暗く沈みます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        次のコードは、GPUが1画素ごとに動かすプログラム（シェーダー）です。
        <code>map</code>は足し合わせた画像、<code>count</code>は重ねた枚数、<code>soft</code>は<code>map</code>をぼかした画像です。ぼかした画像を少し混ぜると、明るい所の周りに、光のにじみが付きます。最後の2行が、明るさを収める計算と、画面用の値への変換です。
      </p>
      <CodeBlock language="glsl" title="平均して、にじみを足し、画面の色に変える" code={excerpt(layers, "vec3 light = mix(", "#include <colorspace_fragment>")} />

      <CodingChallenge
        title="夕日で白く飛んだ、しま模様を取り戻す"
        description="夕方の強い光で、日の当たる側の壁が真っ白に飛び、水色のしま模様が影の側にしか見えません。トーンマッピングをACESに変えて、しま模様を取り戻してください。"
        preview
        edits={["renderer.toneMapping = THREE.NoToneMapping;"]}
        initialCode={`// 準備：場面・カメラ・レンダラー
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe4bf97);
scene.fog = new THREE.Fog(0xe4bf97, 7, 18);
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 100);
camera.position.set(2.2, 3.3, 5.8);
camera.lookAt(0, 1.38, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// 明るさを画面の範囲に収める計算と、その前に掛ける倍率
// 次の行を書き換える
renderer.toneMapping = THREE.NoToneMapping;
renderer.toneMappingExposure = 0.2;

// 夕方の光。日の当たる壁の明るさは、1を大きく超える
scene.add(new THREE.HemisphereLight(0xcfdcf0, 0x9a8a80, 4.5));
const sun = new THREE.DirectionalLight(0xffd9b0, 36);
sun.position.set(-3, 2.4, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 2;
scene.add(sun);

// 部品を1つ作って、場面に置く
function add(geometry, color, y) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = y;
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
}
add(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), 0xb7c4c8, 0);

// 灯台：白と水色の円柱を、交互に積む
for (let i = 0; i < 6; i++) {
  const r = 0.6 - 0.05 * i;                     // 上へ行くほど細くする
  const color = i % 2 ? 0x5b92b8 : 0xf1ece2;
  add(new THREE.CylinderGeometry(r - 0.05, r, 0.36, 96), color, 0.36 * i + 0.18);
}
add(new THREE.CylinderGeometry(0.44, 0.4, 0.08, 96), 0xf1ece2, 2.18);
add(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 96), 0x3a4347, 2.36);
add(new THREE.ConeGeometry(0.32, 0.34, 96), 0xb02a20, 2.66);

renderer.render(scene, camera);`}
        answer={`renderer.toneMapping = THREE.ACESFilmicToneMapping;`}
        keywords={["ACESFilmicToneMapping"]}
        hints={["NoToneMappingは、1を超えた明るさを、どれも同じ白にします。ACESの式の名前は、THREE.ACESFilmicToneMappingです"]}
      />

      <Quiz
        question="幅400・高さ300の枠を、画素の比1で描いていました。比を3にすると、色を計算する画素の数はどうなりますか？"
        options={[
          { label: "変わらない" },
          { label: "3倍になる" },
          { label: "6倍になる" },
          { label: "9倍になる", correct: true },
        ]}
        explanation="比は、幅と高さの両方に掛かります。400×300の12万画素が、1200×900の108万画素になるので、3×3で9倍です。"
      />

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li>レンダラーは、場面とカメラから1枚の絵を作り、<code>canvas</code>に描く</li>
          <li>画素の比は、幅と高さの両方に効く。2なら4倍、3なら9倍の画素を計算する</li>
          <li>輪郭の処理・影・トーンマッピングは、最初は切れている。必要な物を1行ずつ足す</li>
          <li>トーンマッピングは、1を超える明るさを画面の範囲に収める。露出は、その前に掛ける倍率</li>
          <li>見る位置と照明を少しずつずらして平均すると、輪郭と影がなめらかになる</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
