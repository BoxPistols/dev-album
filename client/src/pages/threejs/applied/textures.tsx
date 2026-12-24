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

const UV_DEMO = basicsDemo("uv");
const STEPS_DEMO = basicsDemo("textureSteps");

/** 課題の判定。縦の枚数は、5でも、ヒントのとおりの式（12 / 2.4）でも正解にする */
const isSquare = (code: string) => /paving\.repeat\.set\(1(\.0*)?,(5(\.0*)?|12\/2\.4)\)/.test(code.replace(/\s+/g, ""));

/** 貼る画像を1枚ずつ増やす段階。並び順が、デモの`step`の値になる */
const STEPS = ["画像なし", "色", "色と凹凸", "色と凹凸と粗さ"];

/** 材質に渡せる画像と、読み取られる色の成分 */
const MAPS = [
  { name: "色", key: "map", reads: "赤・緑・青", isColor: true },
  { name: "凹凸", key: "normalMap", reads: "赤が左右、緑が上下、青が手前の向き", isColor: false },
  { name: "粗さ", key: "roughnessMap", reads: "緑", isColor: false },
  { name: "金属らしさ", key: "metalnessMap", reads: "青", isColor: false },
  { name: "すき間の暗がり", key: "aoMap", reads: "赤", isColor: false },
  { name: "自分で光る所", key: "emissiveMap", reads: "赤・緑・青", isColor: true },
];

export default function TexturesPage() {
  const [u, setU] = useState(0.5);
  const [v, setV] = useState(0.23);
  const [step, setStep] = useState(3);
  const [repeat, setRepeat] = useState(1);
  const [relief, setRelief] = useState(1);

  return (
    <PageLayout>
      <h1 className="mb-6">テクスチャ</h1>

      <WhyNowBox tags={["CanvasTexture", "UV", "colorSpace", "normalMap", "TextureLoader"]}>
        <p>
          木目、石の目地、塗り壁のざらつき。面の上の細かい模様は、形を細かく作り込む代わりに、画像を貼って付けます。
        </p>
        <p>
          このページでは、まず1枚の絵を箱に貼ります。次に、色・凹凸・粗さの画像を重ねて、灯台の足もとを石と木に見せます。画像ファイルの読み込み方と、画像の大きさの決め方も扱います。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">描いた絵を、面に貼る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        面に貼る画像を、Three.jsではテクスチャ（texture）と呼びます。画像ファイルのほかに、<code>canvas</code>に2Dで描いた絵も使えます。絵を<code>CanvasTexture</code>に渡し、材質の<code>map</code>に入れると、面に出ます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        次のコードの、場面・カメラ・レンダラー・光の準備は、基礎編と同じです。その後の1から3の番号が、絵を描いて貼るまでの順番です。
      </p>
      <CodePreview language="javascript" layout="vertical" title="れんがの絵を、箱に貼る" code={SAMPLES.bricks} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>bricks.repeat.set(2, 2);</code>を<code>(4, 4)</code>にすると、れんがの一辺が半分になり、数が4倍に増えます。変わるのは1つの面に並べる枚数で、元の絵は同じです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        並べて繰り返すには、<code>wrapS</code>（横）と<code>wrapT</code>（縦）を<code>RepeatWrapping</code>にします。この2行が無いと、絵は隅に1枚だけ出て、残りの面には、端の色が引き伸ばされて出ます。絵の右端と左端は、並べたときにつながるように描いておきます。このコードでは、端で切れるれんがの両側を同じ色で塗っています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>anisotropy</code>は、斜めから見た面のぼやけを抑える数で、既定は1です。使える上限は端末ごとに違い、それより大きい数を入れると、上限の数が使われます。
      </p>
      <InfoBox type="info" title="色の画像には、colorSpaceを付ける">
        <p>
          画像に入っている色の値は、<Link href="/threejs/basics/renderer" className="text-primary underline underline-offset-2">レンダラーのページ</Link>で見た、画面用の値（sRGB）です。光の計算には、計算用の値を使います。0から1で表して0.5の灰色は、計算用の値では約0.21です。<code>colorSpace = THREE.SRGBColorSpace</code>は、「この画像は、計算用の値に直してから使う」とThree.jsに伝える1行です。
        </p>
        <p className="mt-2">
          この行が無いと、画面用の値のまま計算するので、模様が白っぽくなります。上のコードでこの行を消すと、違いを確かめられます。
        </p>
        <p className="mt-2">
          Three.jsのバージョンは、r160のように、rと番号で呼びます（npmでは0.160）。r151までは、<code>colorSpace</code>の代わりに<code>encoding</code>という名前を使いました。古い記事の<code>sRGBEncoding</code>は、<code>SRGBColorSpace</code>に読み替えます。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">画像の点と、面の点を結ぶUV</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        画像のどの点が、面のどこに来るかは、形の頂点が持っている2つの数で決まります。横をu、縦をvと呼び、合わせてUVと言います。画像の左下が(0, 0)、右上が(1, 1)で、画素の数が違っても、この範囲は変わりません。
      </p>
      <Demo
        title="画像の上の点と、塔の上の点を見比べる"
        code={UV_DEMO}
        height={460}
        params={{ u, v }}
        controls={
          <>
            <ParameterSlider label="横の位置（u）" value={u} min={0} max={1} step={0.01} onChange={setU} />
            <ParameterSlider label="縦の位置（v）" value={v} min={0} max={1} step={0.01} onChange={setV} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        平らな絵は、塔の外側を1枚に開いた画像です。「横の位置（u）」を0から1まで動かすと、塔の印は1周して元の場所に戻ります。画像の左端と右端は、塔の上では隣り合うからです。印が裏へ隠れないように、灯台も一緒に回しています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「縦の位置（v）」は、0が塔の下、1が上です。塔は上ほど細いので、同じ幅で描いた窓でも、上の窓は少し細く貼られます。
      </p>
      <CodeBlock
        language="js"
        title="(u, v)から、塔の面の上の位置を求める"
        code={excerpt(assembly("uv"), "const angle = p.u * 2 * Math.PI;", "pin.position.set(")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>BOTTOM</code>と<code>TOP</code>は塔の下と上の半径、<code>FOOT</code>は下の端の高さ、<code>HEIGHT</code>は塔の高さです。この計算は、印を置くための物です。画像を巻くだけなら要りません。<code>CylinderGeometry</code>が、最初からUVを持っているためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        UVは、<code>geometry.attributes.uv</code>に、頂点の数だけ並んでいます。箱は、6つの面がそれぞれ0から1を持つので、1枚の絵が6回貼られます。<code>repeat</code>は、このuとvに掛ける数です。uに2を掛けると0から2まで進み、絵が横に2回並びます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">色・凹凸・粗さの画像を重ねる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        色だけを貼った石は、石の写真を印刷した紙のように見えます。面が平らなままで、光の当たり方が変わらないからです。材質には、凹凸と粗さの画像も渡せます。枠の隅に並べた3枚が、石に貼っている画像です。
      </p>
      <Demo
        title="灯台の足もとに、画像を1枚ずつ足す"
        code={STEPS_DEMO}
        height={460}
        params={{ step, repeat, relief }}
        controls={
          <>
            <div role="group" aria-label="貼る画像" className="flex flex-wrap gap-2">
              {STEPS.map((label, i) => (
                <Toggle key={label} label={label} value={step === i} onChange={() => setStep(i)} />
              ))}
            </div>
            <ParameterSlider label="石の画像を繰り返す数" value={repeat} min={1} max={4} step={1} unit="倍" onChange={setRepeat} />
            <ParameterSlider label="凹凸の強さ" value={relief} min={0} max={3} step={0.1} unit="倍" onChange={setRelief} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「色と凹凸」にすると、石の目地がへこんで見え、塔の白い壁にこての跡が出ます。凹凸の画像（<code>normalMap</code>）に入っているのは、色ではなく、画素ごとの面の向き（法線）です。形は変えずに、光の計算に使う向きだけを変えます。そのため、石の土台の輪郭は、なめらかな線のままです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「色と凹凸と粗さ」にすると、石の土台の上の面が、ところどころぬれたように光ります。粗さの画像（<code>roughnessMap</code>）では、明るい所がざらざらの面に、暗い所がつやのある面になります。
      </p>
      <CodeBlock
        language="js"
        title="段階に合わせて、画像を付け外しする"
        code={excerpt(assembly("textureSteps"), "material.map = p.step", "material.needsUpdate")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        色を計算する手順は、シェーダーというGPUのプログラムに書かれています。画像を付けたり外したりすると、この手順が変わります。プログラムを作り直すように知らせるのが、<code>needsUpdate = true</code>です。繰り返しの数や凹凸の強さ（<code>normalScale</code>）のように、数だけを変えるときは要りません。このデモでは、どの操作でも同じ関数を通るので、まとめて付けています。<code>relief</code>は、材質ごとに決めてある元の強さです。
      </p>
      <div
        className="overflow-x-auto mb-6 rounded-lg border border-border bg-card"
        tabIndex={0}
        role="region"
        aria-label="材質に渡せる画像の一覧"
      >
        <table className="w-full text-sm">
          <thead className="bg-muted text-foreground">
            <tr>
              <th scope="col" className="p-3 text-left font-semibold whitespace-nowrap">画像</th>
              <th scope="col" className="p-3 text-left font-semibold whitespace-nowrap">入れる所</th>
              <th scope="col" className="p-3 text-left font-semibold whitespace-nowrap">使う成分</th>
              <th scope="col" className="p-3 text-left font-semibold whitespace-nowrap">SRGBColorSpace</th>
            </tr>
          </thead>
          <tbody>
            {MAPS.map(({ name, key, reads, isColor }) => (
              <tr key={key} className="border-t border-border">
                <th scope="row" className="p-3 text-left font-medium text-foreground whitespace-nowrap">{name}</th>
                <td className="p-3 text-muted-foreground"><code>{key}</code></td>
                <td className="p-3 text-muted-foreground min-w-40">{reads}</td>
                <td className="p-3 text-muted-foreground whitespace-nowrap">{isColor ? "付ける" : "付けない"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="text-2xl font-bold mt-10 mb-4">高さの表から、面の向きの画像を作る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        灯台のデモは、画像ファイルを1枚も読み込んでいません。漆喰・石積み・木の画像は、<code>maps.js</code>というファイルのコードが、計算で描いています。もとになるのは、画素ごとの高さを並べた表です。石積みなら、目地が低く、石の面が高くなります。
      </p>
      <CodeBlock
        language="js"
        title="石積みの高さの表を作る（maps.js）"
        code={excerpt(LIGHTHOUSE.maps, "const face = ramp(", "stoneHeight[i] =")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>across</code>と<code>along</code>は、石の端までの距離です。乱れの<code>wobble</code>を足して端の線を少しゆがめ、<code>ramp</code>で、端に近い所を0、離れた所を1にします。石の高さは、石ごとの乱数<code>pick</code>で0.75から1の間に散らし、細かい乱れの<code>fine</code>と<code>speck</code>を足しています。この表から、面の向きを求めます。
      </p>
      <CodeBlock
        language="js"
        title="高さの差を、面の向きにする（maps.js）"
        code={excerpt(LIGHTHOUSE.maps, "const at = (px, py)", "return n.map(")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>at(x, y)</code>は、その画素の高さを返します。絵の端では反対の端の高さを使うので、並べたときも向きがつながります。<code>steep</code>は、高さの差に掛ける数で、大きいほど坂が急になります。左の画素より右の画素が高ければ、そこは左を向いた坂です。上下も同じように調べます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        高さの差が無い平らな所の向きは、(0, 0, 1)です。画像の色は0から1の数なので、-1から1の向きに0.5を掛け、0.5を足して書き込みます。平らな所は(0.5, 0.5, 1)になります。凹凸の画像が薄い青紫に見えるのは、平らな所がこの色になるためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この画像の数は、色ではなく向きです。<code>SRGBColorSpace</code>を付けると、色と同じように直されて0.5が約0.21に変わり、平らな所まで約39度傾いた面として扱われます。粗さの画像も、数をそのまま使う物なので付けません。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">画像ファイルを読み込む</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        写真など、画像ファイルを貼るときは<code>TextureLoader</code>を使います。設定する所は、<code>CanvasTexture</code>と同じです。
      </p>
      <CodeBlock
        language="js"
        title="色・凹凸・粗さの3枚を読み込む"
        code={`// 3枚とも読み終わったら、もう一度描く
const manager = new THREE.LoadingManager(() => renderer.render(scene, camera));
const loader = new THREE.TextureLoader(manager);
const color = loader.load('/textures/stone-color.jpg');
const normal = loader.load('/textures/stone-normal.png');
const rough = loader.load('/textures/stone-roughness.jpg');

color.colorSpace = THREE.SRGBColorSpace;      // 色の画像だけに付ける
for (const map of [color, normal, rough]) {
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 4);                       // 3枚とも、同じ数にそろえる
}
const material = new THREE.MeshStandardMaterial({
  map: color, normalMap: normal, roughnessMap: rough,
});`}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>load</code>は、中身が空のままの画像（texture）をすぐに返し、ファイルは後から届きます。届くまで、<code>map</code>に入れた面は黒く出ます。<Link href="/threejs/basics/animation" className="text-primary underline underline-offset-2">描き直しを繰り返す</Link>場面なら、届いた後の1枚から模様が出ます。1回だけ描く場面では、<code>LoadingManager</code>に渡した関数が、全部を読み終わったときに呼ばれるので、そこで描き直します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        使い終わった画像は、<code>color.dispose()</code>のように1枚ずつ片付けます。材質を<code>dispose()</code>しても、貼った画像はGPUに残ります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">画像の大きさは、GPUのメモリで決める</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        GPUは、圧縮を解いた画像を、1画素ずつの値で持ちます。1画素は、赤・緑・青・不透明度の4バイトです。JPEGやPNGのファイルが数百KBでも、GPUの中では画素の数で大きさが決まります。
      </p>
      <CodeBlock
        language="text"
        title="一辺が1024の画像が使うメモリ"
        code={`1枚：1024 × 1024 × 4バイト = 4,194,304バイト（4MB）
縮小画像を含める：4MB × 4/3 = 約5.3MB
色・凹凸・粗さの3枚：約5.3MB × 3 = 約16MB
一辺を2048にする：約16MB × 4 = 約64MB`}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        縮小画像（mipmap）は、小さく写る面に使うために、一辺を半分ずつ縮めていった画像の組です。Three.jsが、最初に描くときに作ります。使うメモリは元の1/4、1/16、1/64…となり、全部足すと約3分の1です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        画像の細かさは、いちばん近づいて見たときに、画像1枚が画面で占める画素の数まであれば足ります。それより細かくしても、見え方はほとんど変わらず、使うメモリだけが増えます。灯台に貼った画像は、一辺が512です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        WebGLは、ブラウザからGPUを使って描く仕組みです。古いWebGL 1では、縮小画像を作る画像と、繰り返して貼る画像は、一辺を512や1024のような2の累乗にそろえる必要がありました。いまのWebGL 2では、どの大きさの画像でも、縮小画像を作り、繰り返して貼れます。Three.jsの<code>WebGLRenderer</code>は、r163からWebGL 2専用になりました。
      </p>

      <CodingChallenge
        title="石畳を、引き伸ばさずに並べる"
        description="灯台へ続く石畳が、奥へ引き伸ばされています。正方形の絵を1枚だけ、幅2.4・長さ12の面いっぱいに貼っているためです。横は1枚のまま、縦に並べる枚数を直して、石を絵のとおりの縦横の比で並べてください。"
        preview
        edits={["paving.repeat.set(1, 1);"]}
        initialCode={`// 準備：場面・カメラ・光
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc9d9df);
scene.fog = new THREE.Fog(0xc9d9df, 8, 34);
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 100);
camera.position.set(1.5, 2.5, 5.4);
camera.lookAt(0, 0.7, -3);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xeaf4fa, 0x8fa3a6, 2));
const sun = new THREE.DirectionalLight(0xfff0dc, 3);
sun.position.set(-6, 7, 2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
scene.add(sun);

// 部品を1つ作って、場面に置く
function add(geometry, options, x, y, z) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.7, ...options });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
}

// 石畳の絵：正方形の石を、横4つ・縦4段。1段おきに半分ずらす
const paper = document.createElement('canvas');
paper.width = paper.height = 512;
const pen = paper.getContext('2d');
pen.fillStyle = '#6f6b64';
pen.fillRect(0, 0, 512, 512);
for (let row = 0; row < 4; row++) {
  for (let i = 0; i < 5; i++) {
    const light = 62 + ((row * 5 + (i % 4) * 7) % 11) * 1.6; // 石ごとに、明るさを変える
    pen.fillStyle = 'hsl(36, 9%, ' + light + '%)';
    pen.fillRect(i * 128 - (row % 2) * 64 + 5, row * 128 + 5, 118, 118);
  }
}
const paving = new THREE.CanvasTexture(paper);
paving.colorSpace = THREE.SRGBColorSpace;
paving.wrapS = paving.wrapT = THREE.RepeatWrapping;
paving.anisotropy = 8;
// 次の行を書き換える
paving.repeat.set(1, 1);

// 突堤：幅2.4・長さ12。上の面に石畳を貼る
add(new THREE.BoxGeometry(2.4, 1, 12), { color: 0x8f8b83 }, 0, -0.5, -2);
add(new THREE.PlaneGeometry(2.4, 12).rotateX(-Math.PI / 2), { map: paving }, 0, 0.002, -2);
for (const [x, z] of [[-1.02, -1], [1.02, -1], [-1.02, -4], [1.02, -4]]) {   // 船をつなぐ柱
  add(new THREE.CylinderGeometry(0.1, 0.12, 0.32, 32), { color: 0x2b3236 }, x, 0.16, z);
}
// 灯台と海
add(new THREE.CylinderGeometry(0.5, 0.68, 2, 64), { color: 0xf1ece2 }, 0, 1, -6.6);
add(new THREE.CylinderGeometry(0.574, 0.632, 0.65, 64), { color: 0xb02a20 }, 0, 1, -6.6);
add(new THREE.CylinderGeometry(0.62, 0.56, 0.1, 64), { color: 0xf1ece2 }, 0, 2.05, -6.6);
add(new THREE.CylinderGeometry(0.3, 0.3, 0.45, 64), { emissive: 0xffc45a }, 0, 2.3, -6.6);
add(new THREE.ConeGeometry(0.42, 0.42, 64), { color: 0xb02a20 }, 0, 2.73, -6.6);
const sea = new THREE.PlaneGeometry(90, 90, 160, 160).rotateX(-Math.PI / 2);
const point = sea.attributes.position;
for (let i = 0; i < point.count; i++) {
  const x = point.getX(i), z = point.getZ(i);
  point.setY(i, 0.05 * Math.sin(1.9 * x + z) + 0.04 * Math.sin(2.7 * z - 1.3 * x));
}
add(sea, { color: 0x2a7f8c, roughness: 0.4, flatShading: true }, 0, -0.45, 0);

renderer.render(scene, camera);`}
        answer={`paving.repeat.set(1, 5);`}
        keywords={["repeat.set(1, 5)"]}
        validator={isSquare}
        hints={["縦の枚数は、面の長さが幅の何倍かで決まります。12を2.4で割った数です"]}
      />

      <Quiz
        question="石の凹凸の画像（normalMap）に、colorSpace = THREE.SRGBColorSpaceを付けました。どう見えますか？"
        options={[
          { label: "石の色が鮮やかになる" },
          { label: "平らな所まで傾いた面として計算され、陰影が崩れる", correct: true },
          { label: "画像が繰り返されなくなる" },
          { label: "何も変わらない" },
        ]}
        explanation="凹凸の画像の数は、色ではなく面の向きです。色と同じように直されると、平らを表す0.5が約0.21に変わり、傾いた面として扱われます。"
      />

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li>絵や画像は、材質の<code>map</code>に入れて貼る。色の画像には<code>SRGBColorSpace</code>を付ける</li>
          <li>繰り返すときは<code>RepeatWrapping</code>と<code>repeat</code>。画像を重ねるなら、数をそろえる</li>
          <li>UVは、画像の左下を(0, 0)、右上を(1, 1)として、面との対応を表す</li>
          <li>凹凸の画像は面の向き、粗さの画像はつやの具合。どちらも<code>colorSpace</code>は付けない</li>
          <li>画像が使うGPUのメモリは、幅×高さ×4バイト。縮小画像を含めると、約1.33倍になる</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
