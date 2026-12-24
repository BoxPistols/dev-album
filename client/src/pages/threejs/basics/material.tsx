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
import { SAMPLES, assembly, basicsDemo } from "@/features/threejs/lighthouse";

const SURFACES_DEMO = basicsDemo("surfaces");
const FINISHES_DEMO = basicsDemo("finishes");

/** 球の色。並びは、デモの`TINTS`と同じ */
const TINTS = ["真ちゅうの色", "赤い塗料の色", "白い漆喰の色"];

/** 材質の種類。`kind`は、`Mesh`と`Material`の間に入る名前 */
const MATERIALS = [
  {
    kind: "Basic",
    light: "計算しない。どんな照明でも、決めた色のまま",
    use: "空、名前のラベル、目印の線",
  },
  {
    kind: "Lambert",
    light: "照明の向きによる明暗だけ。つやは出ない",
    use: "布や土、遠くの景色",
  },
  {
    kind: "Phong",
    light: "明暗と、照明のつや。周りの景色は映り込まない",
    use: "古い作例を読むとき",
  },
  {
    kind: "Standard",
    light: "粗さと金属らしさから、照明と周りの映り込みを計算する",
    use: "ほとんどの物。迷ったらこれ",
  },
  {
    kind: "Physical",
    light: "標準の計算に、透明な塗膜や、光を通す計算を足せる",
    use: "塗装、ニスを塗った木、ガラス",
  },
];

export default function MaterialPage() {
  const [tint, setTint] = useState(0);
  const [mirror, setMirror] = useState(true);
  const [angle, setAngle] = useState(0);

  return (
    <PageLayout>
      <h1 className="mb-6">マテリアル（質感）</h1>

      <WhyNowBox tags={["MeshStandardMaterial", "roughness", "metalness", "映り込み", "MeshPhysicalMaterial"]}>
        <p>
          材質（material）は、面に当たった光を、どの向きへ、どんな色で返すかを決めます。同じ形でも、材質を変えると、金属にも、塗料にも、ガラスにも見えます。
        </p>
        <p>
          標準の材質で決めるのは、色のほかに、粗さと金属らしさの2つです。このページでは、その2つが絵をどう変えるかを確かめてから、材質の種類を選びます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">金属は、周りを映して金属に見える</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        標準の材質（<code>MeshStandardMaterial</code>）は、<code>metalness</code>（金属らしさ）を1にすると金属になります。金属に見せるには、もう1つ、面に映り込む物が要ります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        次のコードは、照明のある部屋（<code>RoomEnvironment</code>）を1回だけ撮り、場面を囲む画像にしています。それを<code>scene.environment</code>に入れると、標準の材質を付けた物すべてに部屋が映り、部屋からの光も当たります。<code>PMREMGenerator</code>は、撮った画像から、粗さに合わせてぼかした画像を作る道具です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        準備のコードのうち、光と明るさの設定は、これまでのページと違います。空と床からの光は、部屋の画像に任せて省きました。照明の強い映り込みが白くつぶれないように、トーンマッピングを足して露出を下げ、その分だけ太陽を強くしています。
      </p>
      <CodePreview language="javascript" layout="vertical" title="真ちゅうの鐘" code={SAMPLES.metal} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>scene.environment = room.texture;</code>の行を消すと、鐘は黒くなり、太陽が映る所だけが光ります。金属は、当たった光を表面で映し返すだけで、プラスチックのように中で散らばって出てくる光がありません。映る物が無ければ、黒く見えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        行を戻して、<code>roughness</code>（粗さ）を<code>0.6</code>にすると、映り込みがぼけて、つや消しの真ちゅうになります。<code>metalness</code>を<code>0</code>にすると、同じ色の黄色いプラスチックに見えます。
      </p>
      <InfoBox type="info" title="RoomEnvironmentにrendererを渡す理由">
        <p>
          このサイトのプレビューで動いている0.160.1では、<code>new RoomEnvironment()</code>のように引数を省くと、部屋の照明が暗くなります。<code>renderer</code>を渡すと、いまの光の単位に合った明るさになります。新しいバージョン（r187で確認）では引数が無くなり、いつも明るいほうになりました。渡したままでも動きます。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">粗さと金属らしさを、並べて比べる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        階段の形の台に並べた球は、形も光も同じで、材質の2つの値だけが違います。右へ行くほど粗く、奥へ行くほど金属らしくなります。幅の狭い画面では、右と奥が入れ替わります。
      </p>
      <Demo
        title="粗さと金属らしさを変えた球"
        code={SURFACES_DEMO}
        height={440}
        params={{ tint, mirror }}
        controls={
          <>
            <div role="group" aria-label="球の色" className="flex flex-wrap gap-2">
              {TINTS.map((label, index) => (
                <Toggle key={label} label={label} value={tint === index} onChange={() => setTint(index)} />
              ))}
            </div>
            <Toggle label="周りの映り込み" value={mirror} onChange={setMirror} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        粗さが0に近い面はなめらかで、照明の形がそのまま映ります。粗い面では、細かなでこぼこが光をいろいろな向きへ返すので、映り込みが広くぼけます。このマニュアルの灯台では、磨いた真ちゅうを0.2くらい、塗った木や屋根を0.4〜0.5、石や漆喰を0.7〜0.9にしています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        金属らしさ0の球が正面で映し返すのは、当たった光の4％ほどです。残りは面の中で散らばり、色の付いた光として出てくるので、どこから見ても自分の色が見えます。金属らしさ1の球では、散らばる光が無くなり、<code>color</code>は映り込みに付く色に変わります。Three.js 0.160.1のシェーダーでは、次の2行がこの切り替えをしています。
      </p>
      <CodeBlock
        language="glsl"
        title="lights_physical_fragmentから"
        code={`// 散らばる光の色：金属なら0
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
// 映り込みの色：金属でなければ白く4％、金属ならcolorの色
material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );`}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        金属らしさ0.5の球は、金属ともプラスチックとも言えない見た目になります。実際の材料は、ほとんどが金属か、そうでないかのどちらかです。<code>metalness</code>は0か1で使い、間の値は、さびや汚れが金属の面と混ざる境目にだけ使います。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「周りの映り込み」を切ると、金属らしさ1の球は真っ黒になります。鐘では太陽の映る点が残りましたが、デモの撮影台は、照明の映り込みも周りの画像から描いているので、その点も消えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        本物の面では、指の跡や雨の筋のように、粗さが場所ごとに違います。場所ごとの粗さは、画像（<code>roughnessMap</code>）で渡します。1つの値で塗った面より本物らしく見えます。作り方は
        <Link href="/threejs/applied/textures" className="text-primary underline underline-offset-2">テクスチャ</Link>
        のページで扱います。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">材質の種類を選ぶ</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        材質の種類は、光をどこまで計算するかで分かれています。漁の網を浮かせる玉（浮き玉）を台座に載せ、材質だけを変えて並べました。照明を台のまわりに回して、何が変わるかを見てください。
      </p>
      <Demo
        title="同じ形を、違う材質で並べる"
        code={FINISHES_DEMO}
        height={440}
        params={{ angle }}
        controls={<ParameterSlider label="照明の向き" value={angle} min={-180} max={180} step={10} unit="度" onChange={setAngle} />}
      />
      <CodeBlock
        language="js"
        title="玉の材質を作る"
        code={excerpt(assembly("finishes"), "const color =", "];")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>MeshBasicMaterial</code>は光を計算しないので、照明を回しても変わりません。<code>MeshLambertMaterial</code>は、明暗だけが動きます。
        <code>MeshPhongMaterial</code>には照明のつやが付きます。つやの明るさは<code>specular</code>、鋭さは<code>shininess</code>（省くと30）で決めます。LambertとPhongには、<code>scene.environment</code>の景色は映り込みません。新しいバージョン（r187で確認）では、そこからの光が当たって明るくなりますが、映り込みが無いのは同じです。
        <code>MeshStandardMaterial</code>と<code>MeshPhysicalMaterial</code>には、照明も周りも、粗さに応じたぼけ方で映ります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>MeshPhysicalMaterial</code>は、標準の材質に計算を足せる種類です。<code>clearcoat</code>は、つやの無い面の上に、透明な塗膜を1枚重ねます。ニスを塗った木や、車の塗装がこれです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>transmission</code>を1にすると、光を通すガラスになります。光の曲がり方は、屈折率（<code>ior</code>。ガラスは1.5くらい）と、通り抜ける厚み（<code>thickness</code>）で決まります。ガラスの後ろに立てた赤い杭はまっすぐですが、玉を通した所だけ、曲がって見えます。ガラスの後ろに透けて見えるのは、不透明な物と背景です。<code>transparent: true</code>を付けた物は、ガラス越しには見えません。
      </p>
      <div
        className="overflow-x-auto mb-8 border border-border rounded-lg"
        tabIndex={0}
        role="region"
        aria-label="材質の種類と使い分けの表"
      >
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="text-left p-3 font-semibold">材質</th>
              <th scope="col" className="text-left p-3 font-semibold">計算する光</th>
              <th scope="col" className="text-left p-3 font-semibold">向いている物</th>
            </tr>
          </thead>
          <tbody>
            {MATERIALS.map(({ kind, light, use }) => (
              <tr key={kind} className="border-t border-border">
                <th scope="row" className="text-left p-3 font-medium"><code>Mesh<wbr />{kind}<wbr />Material</code></th>
                <td className="p-3 text-muted-foreground">{light}</td>
                <td className="p-3 text-muted-foreground">{use}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        迷ったら<code>MeshStandardMaterial</code>を選びます。<code>MeshPhysicalMaterial</code>は、塗膜やガラスの項目を使うたびに計算が増えるので、必要な物だけに付けます。このマニュアルの灯台では、屋根・赤い壁・木の台座と扉が塗膜つきで、てっぺんの玉・明かりの台・扉の取っ手が真ちゅうです。
      </p>

      <div className="space-y-4">
        <InfoBox type="warning" title="光って見える材質は、周りを照らさない">
          <p>
            <code>emissive</code>は、光が当たっていなくても見える色を足します。灯台の灯や、夜の窓に使います。明るく見えるのはその面だけで、周りの物は明るくなりません。周りも照らすには、同じ場所に光源を置きます。光源の種類は
            <Link href="/threejs/basics/light" className="text-primary underline underline-offset-2">ライト</Link>
            のページで扱います。
          </p>
        </InfoBox>
        <InfoBox type="info" title="同じ材質は使い回す">
          <p>
            色も粗さも同じ物には、1つの材質を渡します。Three.jsは、透けない物を材質ごとにまとめて描くので、種類が少ないほど切り替えが減ります。材質は共有されるため、色を変えると、それを使う物がすべて変わります。1つだけ変えるときは、<code>material.clone()</code>で写しを作ります。
          </p>
        </InfoBox>
      </div>

      <CodingChallenge
        title="船の丸窓を、真ちゅうにする"
        description="船の壁の丸窓が、黄色いプラスチックでできているように見えます。窓枠の材質を作る行に1つ書き足して、真ちゅうに見えるようにしてください。"
        preview
        edits={["const brass = new THREE.MeshStandardMaterial("]}
        initialCode={`// 準備：場面・カメラ・レンダラー
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
camera.position.set(1.2, 0.7, 5);
if (camera.aspect < 1) camera.position.divideScalar(camera.aspect);
camera.lookAt(0, 0, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.8;
document.body.appendChild(renderer.domElement);

// 映り込む部屋：壁の中に、明るい照明の板を3枚置いて撮る
const room = new THREE.Scene();
room.background = new THREE.Color(0x6b7a82);
function addLamp(width, height, power, x, y, z) {
  const color = new THREE.Color(power, power * 0.95, power * 0.88);
  const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  lamp.position.set(x, y, z);
  lamp.lookAt(0, 0, 0);
  room.add(lamp);
}
addLamp(5, 3, 7, -4, 6, 4);
addLamp(1.5, 7, 5, 7, 1, 4);
addLamp(2, 2, 4, -2.4, 0.5, 5);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(room, 0.02).texture;
const sun = new THREE.DirectionalLight(0xfff0dc, 3.5);
sun.position.set(-3, 4, 3);
sun.castShadow = true;
sun.shadow.radius = 6;
sun.shadow.blurSamples = 16;
sun.shadow.bias = -0.0002;
scene.add(sun);

// 材質：船の壁・水面近くの赤い塗料・窓のガラス・窓枠
const wall = new THREE.MeshStandardMaterial({ color: 0xe9e6dd, roughness: 0.6 });
const red = new THREE.MeshStandardMaterial({ color: 0xb02a20, roughness: 0.6 });
const pane = new THREE.MeshStandardMaterial({ color: 0x0c1a20, roughness: 0.05 });
// 次の行を書き換える
const brass = new THREE.MeshStandardMaterial({ color: 0xd8a648, roughness: 0.25 });

// 部品を1つ作って、壁の手前に置く
function add(geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
}
add(new THREE.PlaneGeometry(20, 20), wall, 0, 0, 0);
add(new THREE.PlaneGeometry(20, 6), red, 0, -4.7, 0.01);
add(new THREE.CircleGeometry(0.8, 96), pane, 0, 0, 0.06);
const edge = [[0.74, 0.04], [0.78, 0.2], [0.88, 0.22], [0.96, 0.1], [1.22, 0.08], [1.26, 0]];
const outline = new THREE.SplineCurve(edge.map(([r, z]) => new THREE.Vector2(r, z)));
const frame = new THREE.LatheGeometry(outline.getPoints(60).reverse(), 128);
add(frame.rotateX(Math.PI / 2), brass, 0, 0, 0);
for (let i = 0; i < 8; i++) {
  const a = ((i + 0.5) / 8) * 2 * Math.PI;
  const bolt = new THREE.SphereGeometry(0.075, 32, 16).scale(1, 1, 0.7);
  add(bolt, brass, Math.cos(a) * 1.09, Math.sin(a) * 1.09, 0.09);
}
renderer.render(scene, camera);`}
        answer={`const brass = new THREE.MeshStandardMaterial({ color: 0xd8a648, roughness: 0.25, metalness: 1 });`}
        keywords={["metalness: 1"]}
        hints={["色と粗さは、このままで合っています。金属かどうかを決める値が、省いたときの0のままです"]}
      />

      <Quiz
        question="metalnessを1にした物が、真っ黒に見えます。最初に確かめることは、どれですか？"
        options={[
          { label: "形の分割数が足りているか" },
          { label: "カメラの画角が広すぎないか" },
          { label: "周りに映り込む物（scene.environment）があるか", correct: true },
          { label: "emissiveに色が入っているか" },
        ]}
        explanation="金属は、周りを映し返すだけで、中で散らばって出てくる光がありません。映り込む画像が無いと、光源が直接映る点のほかは黒くなります。"
      />

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li>迷ったら<code>MeshStandardMaterial</code>。色・粗さ・金属らしさの3つで決める</li>
          <li>金属らしさは0か1。1にしたら、<code>scene.environment</code>で映り込む物を用意する</li>
          <li>粗さが小さいほど映り込みがはっきりし、大きいほど広くぼける</li>
          <li>塗膜やガラスは<code>MeshPhysicalMaterial</code>、光の要らない空やラベルは<code>MeshBasicMaterial</code></li>
          <li><code>emissive</code>は自分が光って見えるだけ。周りを照らすには光源を置く</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
