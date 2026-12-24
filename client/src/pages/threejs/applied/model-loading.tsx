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

const DEMO = basicsDemo("house");

/** glTFの中身と、読み込んだ後に使う物 */
const CONTENTS = [
  { name: "部品の階層（ノード）", loaded: "Group・Mesh", here: "屋根・扉・窓などの名前と、位置・向き・親子の関係" },
  { name: "形", loaded: "BufferGeometry", here: "頂点の位置と、面の向き。三角形は約4万4千枚" },
  { name: "材質", loaded: "MeshStandardMaterial", here: "漆喰・石・木・瓦・ガラスなど" },
  { name: "画像", loaded: "Texture", here: "木目・石積み・漆喰の、色や凹凸" },
  { name: "動き", loaded: "AnimationClip", here: "風見の魚が向きを変える動きと、ランタンがゆれる動き" },
];

/** この家を1段ずつ軽くしたときの、ファイルの大きさ（1MBは1024×1024バイト）。書き出しの設定を変えて測った値 */
const SIZES = [
  { step: "手を加えずに書き出す", size: 5.4 },
  { step: "画像を貼らない部品から、貼る位置の数値（UV）を外す", size: 5.0 },
  { step: "位置も面の向きも同じ頂点を、1つにまとめる", size: 3.8 },
  { step: "面の向きと色を、4バイトの小数から1バイトの整数に変える", size: 3.4 },
  { step: "画像を、PNGからJPEGに変える（このページの家）", size: 1.4 },
  { step: "さらに、形をDracoで圧縮する", size: 0.6 },
];

export default function ModelLoadingPage() {
  const [speed, setSpeed] = useState(1);
  const [net, setNet] = useState(false);
  const [night, setNight] = useState(false);

  return (
    <PageLayout>
      <h1 className="mb-6">3D モデル読み込み</h1>

      <WhyNowBox tags={["GLTFLoader", "glTF / GLB", "AnimationMixer", "Box3", "Draco"]}>
        <p>
          家や道具のような込み入った形は、Blenderなどの3Dの編集ソフトで作り、ファイルにして読み込みます。形・材質・画像・動きが1つのファイルに入っているので、短いコードで場面に置けます。
        </p>
        <p>
          このページでは、灯台守の家の模型を読み込みます。影を付けて風見を動かし、中の部品を調べ、大きさを合わせ、ファイルを軽くするところまで順に進みます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">模型を読み込んで、動かす</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3Dの模型のファイルには、いろいろな形式があります。Three.jsの文書が勧めているのは、glTF（ジーエルティーエフ）です。Webで配るために作られた形式で、読み込みには、追加の部品（addons）の<code>GLTFLoader</code>を使います。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ファイルは通信で届くので、<code>loadAsync</code>の前に<code>await</code>を付けて、届くまで待ちます。待っている間は、床だけが写ります。
      </p>
      <CodePreview language="javascript" layout="vertical" title="灯台守の家を読み込む" code={SAMPLES.loadModel} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        届いた中身は、<code>gltf.scene</code>が部品をまとめた入れ物（Group）、<code>gltf.animations</code>が動きの一覧です。glTFのファイルには、影を落とすかどうかの設定が入っていません。そこで<code>traverse</code>で中の部品を1つずつたどり、形を持つ部品（<code>isMesh</code>）に影の設定を付けます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        動きを進めるのは<code>AnimationMixer</code>です。<code>play()</code>は「この動きを使う」と決めるだけで、時間は進みません。1枚描くたびに<code>mixer.update(delta)</code>を呼び、前の1枚から経過した秒数だけ進めます。<code>5 * delta</code>を渡すと、風見の魚と軒先のランタンが5倍の速さで動きます。<code>mixer.update</code>の行を消すと、読み込んだときの姿勢のまま止まります。
      </p>
      <div className="space-y-4">
        <InfoBox type="info" title="ファイルの置き場所と、読めないときに見る所">
          <p>
            ViteやNext.jsでは、<code>public</code>フォルダに置いたファイルを、<code>/</code>から始まるパスで読みます。<code>public/models/house.glb</code>に置いたら、コードには<code>/models/house.glb</code>と書きます。
          </p>
          <p className="mt-2">
            <code>404</code>は、その場所にファイルが無いという意味です。Chromeで<code>Unexpected token &apos;&lt;&apos;</code>と出たら、模型の代わりにHTMLのページが返っています。どちらも、まずパスの書き間違いを疑います。
          </p>
        </InfoBox>
        <InfoBox type="info" title="影と映り込みで、つまずきやすい所">
          <p>
            影を落とす設定（<code>castShadow</code>）と受ける設定（<code>receiveShadow</code>）は別の物です。ただし、上のコードで使っている影の種類（<code>VSMShadowMap</code>）では、受ける設定の物も影を落とします。ほかの種類に替えるときのために、両方を書いておきます。このページの課題では、2つの設定の違いが出る種類（<code>PCFSoftShadowMap</code>）を使います。
          </p>
          <p className="mt-2">
            風見の魚のような金属は、周りに映る物が無いと黒く見えます。上のコードの光は、<Link href="/threejs/basics/material" className="text-primary underline underline-offset-2">マテリアル（質感）</Link>の鐘と同じです。照明のある部屋の画像を<code>scene.environment</code>に入れ、金属に映しています。空と床からの光も、この画像が受け持ちます。
          </p>
        </InfoBox>
      </div>

      <h2 className="text-2xl font-bold mt-10 mb-4">glTFの中に入っている物</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        拡張子は2つあります。<code>.gltf</code>は、構成を文字（JSON）で書いたファイルで、形の数値と画像は別のファイルに分けるのが普通です。<code>.glb</code>は、その全部を1つにまとめたファイルです。1回の通信で届き、画像のパスの書き間違いも起きないので、Webで配るときはGLBが扱いやすくなります。
      </p>
      <div
        className="overflow-x-auto mb-8 border border-border rounded-lg"
        tabIndex={0}
        role="region"
        aria-label="glTFの中身と、Three.jsでの名前の表"
      >
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="text-left p-3 font-semibold">中身と、Three.jsでの名前</th>
              <th scope="col" className="text-left p-3 font-semibold">灯台守の家では</th>
            </tr>
          </thead>
          <tbody>
            {CONTENTS.map(({ name, loaded, here }) => (
              <tr key={name} className="border-t border-border">
                <th scope="row" className="text-left p-3 font-medium">
                  {name}
                  <code className="mt-1 block text-xs font-normal text-muted-foreground">{loaded}</code>
                </th>
                <td className="p-3 text-muted-foreground">{here}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        glTFの基本に無い機能は、拡張として足されています。名前が<code>KHR_</code>で始まる物は、仕様を決めている団体（Khronos）の拡張です。この家は、透明な塗膜（<code>KHR_materials_clearcoat</code>）と、1を超える明かりの強さ（<code className="break-words">KHR_materials_emissive_strength</code>）を使っています。塗膜を持つ材質は、<code>MeshPhysicalMaterial</code>として読み込まれます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">中を開けて見る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        次の枠の一覧は、ファイルに入っている部品の階層を、そのまま並べた物です。右の数字は、三角形の数です。名前を押すと、その部品に色が付き、囲む箱と大きさが出ます。三角の印がある行は、中の部品も開きます。
      </p>
      <Demo
        title="灯台守の家。部品の一覧・動き・夜の明かり"
        code={DEMO}
        height={520}
        params={{ speed, net, night }}
        controls={
          <>
            <ParameterSlider label="動きの速さ" value={speed} min={0} max={5} step={0.5} unit="倍" onChange={setSpeed} />
            <div role="group" aria-label="表示の切り替え" className="flex flex-wrap gap-2">
              <Toggle label="三角形の網" value={net} onChange={setNet} />
              <Toggle label="夜にして、明かりをつける" value={night} onChange={setNight} />
            </div>
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        夜にすると、窓が全部いっしょに光ります。窓ガラスが、どれも<code>pane</code>という1つの材質を使っているためです。読み込んだ後の材質も、自分で作った材質と同じように書き換えられます。
      </p>
      <CodeBlock
        language="js"
        title="窓の材質を、夜だけ光らせる"
        code={excerpt(assembly("house"), "materials.pane.emissive.set", "materials.pane.emissiveIntensity")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        壁を照らしている光は、ファイルには入っていません。名前で部品を探す<code>getObjectByName</code>でランタン（<code>Lantern</code>）を取り出し、点光源（<code>PointLight</code>）を子として付けました。親がゆれると子も動くので、壁に落ちる明かりも一緒にゆれます。
      </p>
      <CodeBlock
        language="js"
        title="ランタンに、光を付ける"
        code={excerpt(assembly("house"), "getObjectByName('Lantern')")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        コードから動かす部品には、編集ソフトの中で名前を付けておきます。同じ名前が2つあると、<code>GLTFLoader</code>が2つ目に<code>_1</code>のような番号を足します。一覧の<code>Attic_1</code>が、その例です。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">大きさと位置を合わせる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        仕様では、glTFの長さの1は1mです。実測では、思った大きさにならないことがあります。理由は、編集ソフトの単位の設定や、作る人の決めた単位が違うためです。この家は、<Link href="/threejs/basics/scene" className="text-primary underline underline-offset-2">灯台の模型</Link>と同じく、1を10cmと決めて作りました。扉（<code>Door</code>）の高さは0.81なので、1を1mと読むと、大人の腰より低い扉になります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        そこで、読み込んだ模型を囲む箱（<code>Box3</code>）で測り、倍率と位置を計算して合わせます。
      </p>
      <CodeBlock
        language="js"
        title="いちばん長い辺を2にして、床の真ん中に置く"
        code={`const box = new THREE.Box3().setFromObject(house);      // 全部の点を囲む箱
const size = box.getSize(new THREE.Vector3());          // 幅・高さ・奥行き
const center = box.getCenter(new THREE.Vector3());
const scale = 2 / Math.max(size.x, size.y, size.z);     // 長さ2に合わせる倍率
house.scale.setScalar(scale);
house.position.set(-center.x, -box.min.y, -center.z);   // 真ん中を原点に、底を高さ0に
house.position.multiplyScalar(scale);`}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この家では倍率が約0.6になり、幅2.00・高さ1.62・奥行き1.64に収まります。読み込みに成功したのに何も見えないときも、まず<code>size</code>を見ます。大きすぎればカメラが模型の中に入り、小さすぎれば点にしか見えません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        向きは、glTFの仕様で、上が+Y、正面が+Zと決まっています。Three.jsも上が+Yなので、模型はそのまま立ちます。横を向いているときは、<code>house.rotation.y</code>で回します。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">ファイルを軽くする</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        模型の重さは、2つに分けて考えます。届くまでの時間を決めるのはファイルの大きさ、描く負荷を決めるのは三角形・部品・画素の数です。下の表は、この家を1段ずつ軽くしたときの、ファイルの大きさです。どの段も、描く三角形の数はほとんど変わりません。
      </p>
      <div
        className="overflow-x-auto mb-6 border border-border rounded-lg"
        tabIndex={0}
        role="region"
        aria-label="軽くする手順と、ファイルの大きさの表"
      >
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="text-left p-3 font-semibold min-w-40">したこと（上から順に足す）</th>
              <th scope="col" className="text-left p-3 font-semibold w-1/2 min-w-36">ファイルの大きさ</th>
            </tr>
          </thead>
          <tbody>
            {SIZES.map(({ step, size }) => (
              <tr key={step} className="border-t border-border">
                <th scope="row" className="text-left p-3 font-medium">{step}</th>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <span className="w-14 shrink-0 text-right font-mono">{size.toFixed(1)}MB</span>
                    <span aria-hidden="true" className="flex-1">
                      <span
                        className="block h-3 rounded-sm bg-primary/10 border border-primary"
                        style={{ width: `${(size / SIZES[0].size) * 100}%` }}
                      />
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この家では、画像の形式を変えた段でいちばん減りました。ただし、GPUの中では、JPEGでもPNGでも、1画素4バイトに広がります。512×512画素の画像なら、縮小画像を含めて約1.3MBです。GPUのメモリを減らすには、画素の数を減らします。計算のしかたは、<Link href="/threejs/applied/textures" className="text-primary underline underline-offset-2">テクスチャのページ</Link>にあります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        数値を1バイトにした模型を開くには、道具が<code>KHR_mesh_quantization</code>という拡張に対応している必要があります。<code>GLTFLoader</code>は対応しています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        描く負荷を下げるには、三角形を減らします。上のデモの一覧で、三角形の数が多い部品から見直します。この家では、屋根の瓦（<code>Tiles</code>）が全体の2割を超えています。編集ソフトのBlenderなら「デシメート」、コマンドなら<code>gltf-transform</code>の<code>simplify</code>が使えます。
      </p>
      <CodeBlock
        language="bash"
        title="gltf-transformで、調べて軽くする"
        code={`# 三角形・材質・画像の内訳を表示する
npx @gltf-transform/cli inspect house.glb

# 三角形を減らす。errorは、部品の半径に対して許すずれ（0.01なら1%）
npx @gltf-transform/cli simplify house.glb fewer.glb --error 0.01

# 画像をWebPに変える
npx @gltf-transform/cli webp house.glb webp.glb

# 形をDracoで圧縮する
npx @gltf-transform/cli draco house.glb draco.glb`}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この家に<code>--error 0.01</code>の<code>simplify</code>をかけると、三角形は約4万4千枚から約1万5千枚になりました。輪郭が崩れていないかは、使う大きさで描いて確かめます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        全部の処理をまとめて行う<code>optimize</code>もあります。初期設定では、部品も材質も1つにまとめるので、<code>Door</code>や<code>pane</code>という名前が無くなります。名前で探すコードがあるなら、<code>--flatten false --join false --palette false</code>を付けます。
      </p>
      <InfoBox type="warning" title="DracoとMeshoptは、元に戻す道具も渡す">
        <p>
          DracoとMeshoptは、形の数値を圧縮する方式です。読む側には、元に戻す（復号する）道具が要ります。渡していないと、<code>No DRACOLoader instance provided</code>のような文が出て、読み込みが止まります。
        </p>
        <p className="mt-2">
          Dracoは、復号に使うファイルを<code>public</code>へ写し、その場所を伝えます。Three.jsのr185からは、場所を伝えないと、<code>three</code>の中にあるファイルを使います。Meshoptは、importした道具を渡すだけです。
        </p>
      </InfoBox>
      <CodeBlock
        language="js"
        title="圧縮した模型を読む準備"
        code={`// 先に、復号用のファイルを写しておく
// cp -r node_modules/three/examples/jsm/libs/draco public/draco
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const draco = new DRACOLoader();
draco.setDecoderPath('/draco/');             // 最後の / も書く

const loader = new GLTFLoader();
loader.setDRACOLoader(draco);                // Dracoで圧縮した模型を読めるようにする
loader.setMeshoptDecoder(MeshoptDecoder);    // Meshoptで圧縮した模型を読めるようにする`}
      />

      <h2 className="text-2xl font-bold mt-10 mb-4">利用条件と、後片付け</h2>
      <InfoBox type="warning" title="配布されている模型は、利用条件を確かめる">
        <p>
          無料で配られている模型にも、利用条件（ライセンス）があります。作者名の表示が要る物、仕事での利用を認めない物、作り変えを認めない物があります。配布ページの条件を読み、作者名・入手先・条件を、模型と一緒に控えておきます。
        </p>
      </InfoBox>
      <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
        模型を場面から外しても、形・材質・画像はGPUに残ります。<code>traverse</code>で部品をたどり、<code>geometry</code>・<code>material</code>・貼ってある画像の<code>dispose()</code>をそれぞれ呼びます。片付け忘れの見つけ方は、データ可視化編の<Link href="/threejs/dataviz/performance" className="text-primary underline underline-offset-2">測って軽くする</Link>で扱います。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        Reactで書くときは、React Three Fiber（Three.jsの場面をReactの部品として書くライブラリ）と、その部品集のdreiを使います。dreiの<code>useGLTF</code>で、同じファイルを読めます。使い方は、実践編の<Link href="/threejs/practical/r3f-drei" className="text-primary underline underline-offset-2">dreiのページ</Link>で扱います。
      </p>

      <CodingChallenge
        title="浮いて見える家に、影を付ける"
        description="家は床に置いてあるのに、影が無いので浮いて見えます。影を落とす設定を直して、床に置いてあるように見せてください。"
        preview
        edits={["part.castShadow = false;"]}
        initialCode={`import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// 準備：場面・カメラ・光・床
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, 9, 24);
const aspect = innerWidth / innerHeight;
const fov = Math.max(32, 28 / aspect);   // 縦長の枠ほど、広い範囲を写す
const camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 100);
camera.position.set(4.2, 3.7, 9.3);
camera.lookAt(0.45, 0.85, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.45;
document.body.appendChild(renderer.domElement);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
const sun = new THREE.DirectionalLight(0xfff0dc, 5);
sun.position.set(-4.5, 4.5, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.02;
scene.add(sun);
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0xb7c4c8, roughness: 1 })
);
floor.receiveShadow = true;
scene.add(floor);

// 模型を読み込み、部品を1つずつたどって、影の設定を付ける
new GLTFLoader().load('/models/keeper-house.glb', (gltf) => {
  const house = gltf.scene;
  house.traverse((part) => {
    if (!part.isMesh) return;
    part.receiveShadow = true; // ほかの物の影を受ける
    // 次の行を書き換える
    part.castShadow = false;
  });
  scene.add(house);
  renderer.render(scene, camera);
});
renderer.render(scene, camera);  // 読み終わるまでは、床だけを描いておく`}
        answer={`part.castShadow = true;`}
        keywords={["part.castShadow = true"]}
        hints={["影を受ける設定（receiveShadow）は、すぐ上の行で付いています。影を落とす設定（castShadow）は、いまfalseです"]}
      />

      <Quiz
        question="模型を読み込み、mixer.clipAction(clip).play()も呼びました。模型は見えていますが、風見が動きません。足りないのはどれですか？"
        options={[
          { label: "traverseで、すべての部品のcastShadowをtrueにする" },
          { label: "1枚描くたびに、mixer.update(delta)を呼ぶ", correct: true },
          { label: "動きだけが入ったファイルを、もう1つ読み込む" },
          { label: "renderer.renderを、1枚につき2回呼ぶ" },
        ]}
        explanation="play()は、使う動きを決めるだけです。時間を進めるのはmixer.update(delta)で、1枚描くたびに、前の1枚から経過した秒数を渡します。"
      />

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li><code>GLTFLoader</code>で読み、<code>gltf.scene</code>を場面に入れる。読めない理由は画面に出す</li>
          <li>影は<code>traverse</code>で部品ごとに付け、動きは<code>mixer.update(delta)</code>で進める</li>
          <li>部品は名前で探せる。材質も、読み込んだ後に書き換えられる</li>
          <li>大きさは<code>Box3</code>で測り、倍率と位置を計算して合わせる</li>
          <li>ファイルの大きさと、描く三角形の数は、別々に減らす。圧縮した模型には、復号の道具を渡す</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
