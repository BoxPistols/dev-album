import { Link } from "wouter";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import CodePreview from "@/components/CodePreview";
import CodingChallenge from "@/components/CodingChallenge";
import Quiz from "@/components/Quiz";
import CodeFold from "@/features/threejs/CodeFold";
import { excerpt } from "@/features/threejs/excerpt";
import Table from "@/features/threejs/modeling/Table";
import { BPY_VERSION, failedIn } from "@/features/threejs/modeling/models";
import BrokenCranes from "@/features/threejs/modeling/crane/BrokenCranes";
import FloatingPart from "@/features/threejs/modeling/crane/FloatingPart";
import LoadShip from "@/features/threejs/modeling/crane/LoadShip";
import { FAULTS, checksOf } from "@/features/threejs/modeling/crane/models";
import poseCode from "@/features/threejs/modeling/crane/pose.ts?raw";
import cargoCode from "@/features/threejs/modeling/crane/cargo.ts?raw";
import sceneCode from "@/features/threejs/modeling/crane/HarborScene.tsx?raw";
import spec from "../../../../../tutorials/blender/crane/SPEC.md?raw";
import buildCode from "../../../../../tutorials/blender/crane/build.py?raw";
import checkCode from "../../../../../tutorials/blender/crane/check.py?raw";
import trials from "../../../../../tutorials/blender/crane/trials/results.json";

const FILES_URL = "https://github.com/BoxPistols/dev-album/tree/main/tutorials/blender/crane";
const LINK = "text-primary underline underline-offset-2";
const TEXT = "text-muted-foreground mb-4 leading-relaxed";
const H2 = "text-2xl font-bold mt-10 mb-4";

/** Blenderで、動く模型を調べるときに使う操作。名前は、公式マニュアル5.3の日本語の表記 */
const OPERATIONS: [work: string, how: string, sees: string][] = [
  ["回してみる", "部品を選んでR。続けてX・Y・Zのキーで軸を決め、角度を打つ。右クリックで取りやめる", "回転の中心がどこにあるか"],
  ["親子にする", "子を選び、Shiftを押しながら親を最後に選んで、Ctrl＋P →「トランスフォーム維持」", "親を動かしたとき、子が付いてくるか"],
  ["3Dカーソルを軸の位置へ置く", "編集モードで軸のまわりの頂点を選び、Shift＋S →「カーソル → 選択物」", "軸にしたい点の座標"],
  ["原点を軸へ移す", "オブジェクトモードで「オブジェクト」→「原点を設定」→「原点を3Dカーソルへ移動」", "形はそのままで、原点の点だけが移る"],
];

const DECISIONS: [part: string, origin: string, parent: string, reason: string][] = [
  ["回る台（Turntable）", "台の上面の中心", "Crane", "旋回の軸が、台の真ん中を通る"],
  ["腕（Boom）", "根元のピン", "Turntable", "根元を軸に上下し、旋回にも付いていく"],
  ["腕の先（Tip）", "ロープの出口", "Boom", "腕と逆に回して、ロープを真下に保つ"],
  ["ロープ（Rope）", "上の端", "Tip", "拡大率を変えると、下へだけ伸びる"],
  ["フック（Hook）", "ロープの下の端", "Tip", "ロープの子にすると、拡大率まで受け継ぐ"],
];

const RUNS = trials.runs.map((run, at) => [
  `${at + 1}回目`, `${run.firstPassed} / ${trials.items}`, `${run.fixes}回`, `${run.seconds}秒`, run.triangles.toLocaleString("ja-JP"), at === 3 ? "取っ手などが浮いている" : "合格",
]);

const BROKEN = FAULTS.map(({ model, label }) => [label, failedIn(checksOf(model)) || "なし"]);

const RUN = `cd tutorials/blender
python3.13 -m venv .venv
.venv/bin/pip install bpy==${BPY_VERSION}
cd crane
../.venv/bin/python build.py
../.venv/bin/python check.py -- crane.glb`;

const RECORD = checksOf("crane").map((row) => `${row.ok ? "合格" : "不合格"}  ${row.name}: ${row.found}`).join("\n");
const FOUND = checksOf("floating").filter((row) => !row.ok).map((row) => `不合格  ${row.name}: ${row.found}`).join("\n");

const STAGE = `import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// 光と地面。長さの単位はメートル
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc9d3da);
const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 300);
camera.position.set(36, 14, 24);
camera.lookAt(0, 9, 7);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.5;
document.body.appendChild(renderer.domElement);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
const sun = new THREE.DirectionalLight(0xfff0dc, 5);
sun.position.set(-20, 32, 24);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.05;
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, far: 100 });
scene.add(sun);
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0x8f9590, roughness: 1 })
);
ground.receiveShadow = true;
scene.add(ground);
`;

const MOVE = `${STAGE}
new GLTFLoader().load('/models/blender/crane/crane.glb', (gltf) => {
  const crane = gltf.scene;
  crane.traverse((part) => { part.castShadow = part.receiveShadow = true; });
  scene.add(crane);

  // 動かす部品を、仕様で決めた名前で取り出す
  const [turntable, boom, tip, rope, hook] =
    ['Turntable', 'Boom', 'Tip', 'Rope', 'Hook'].map((name) => crane.getObjectByName(name));

  renderer.setAnimationLoop((time) => {
    const wave = (1 - Math.cos(time / 2000)) / 2;   // 0〜1を往復する
    const lift = wave * Math.PI / 4;                // 腕を45度まで上げる
    const length = 4 + wave * 8;                    // ロープを4mから12mまで伸ばす
    turntable.rotation.y = wave * Math.PI / 2;
    boom.rotation.x = -lift;
    tip.rotation.x = lift;
    rope.scale.y = length / 4;                      // 書き出したときの長さは4m
    hook.position.y = -length;
    renderer.render(scene, camera);
  });
});`;

const TILTED = `${STAGE}
new GLTFLoader().load('/models/blender/crane/crane.glb', (gltf) => {
  const crane = gltf.scene;
  scene.add(crane);
  const boom = crane.getObjectByName('Boom');
  const tip = crane.getObjectByName('Tip');
  const lift = Math.PI / 4;     // 45度
  boom.rotation.x = -lift;
  tip.rotation.x = 0;
  renderer.render(scene, camera);
});
renderer.render(scene, camera);`;

const PLUMB = TILTED.replace("tip.rotation.x = 0;", "tip.rotation.x = lift;");

export default function BlenderCranePage() {
  return (
    <PageLayout>
      <h1 className="mb-6">AIと動くクレーンを作り、動かして検査する</h1>

      <WhyNowBox tags={["Blender", "原点", "親子", "GLB", "動かす検査"]}>
        <p>
          扉・車輪・ロボットの腕のように動く模型は、止まった姿が正しくても、動かすと外れることがあります。原因の多くは、形ではなく、原点と親子の決め方にあります。
        </p>
        <p>
          このページでは、港のクレーンを題材に、壊れた所を動かして見つけるところから始めます。回転の中心と親子を数で決めてAIに作らせ、64の姿勢で検査し、最後に荷物を船へ積む画面で使います。
        </p>
      </WhyNowBox>

      <h2 className={H2}>動かして、壊れた模型を見分ける</h2>
      <p className={TEXT}>
        6つのクレーンのうち、5つは1か所ずつ壊れています。旋回・腕・ロープのスライダーを動かして、どこが悪いかを選んでください。オレンジの人形は身長1.7mです。
      </p>
      <BrokenCranes />
      <p className={TEXT}>
        書き出したときの姿勢では、4つは正しい物と見分けがつきません。ひさしは見えていますが、腕に当たることは上げてみるまで分かりません。静止画を1枚見るだけでは、確かめたことになりません。
      </p>

      <h2 className={H2}>Blenderで、原点と親子を触る</h2>
      <p className={TEXT}>
        部品は、自分の原点を中心に回ります。ドアの形が合っていても、原点が真ん中にあれば、回転扉のように回ります。次の4つの操作を知っていれば、AIの作った模型の動きを自分で確かめて、直せます。
      </p>
      <Table label="原点と親子を調べる操作の表" head={["すること", "操作", "分かること"]} rows={OPERATIONS} />
      <p className={TEXT}>
        回転の中心は、画面の上にある「トランスフォームピボットポイント」（Transform Pivot Point）の設定でも変わります。原点を確かめるときは「それぞれの原点」にしておきます。
      </p>

      <h2 className={H2}>回転の中心と親子を、作る前に決める</h2>
      <p className={TEXT}>
        形の寸法より先に、どこを軸に回るかと、何に付いて動くかを決めます。後から原点を動かすと、仕様やスクリプトに書いた座標を、その部品にぶら下がる物まで書き直すことになります。
      </p>
      <Table label="部品ごとの原点と親の表" head={["部品", "原点", "親", "理由"]} rows={DECISIONS} />
      <p className={TEXT}>
        動く範囲と、重なってよい所も数で書きます。腕の根元やロープの出口は、重なっているのが正しい形です。先に場所を決めておくと、残りの重なりをすべて誤りとして扱えます。
      </p>
      <CodeBlock language="markdown" title="SPEC.md" code={spec} />

      <h2 className={H2}>CLIに作らせて、動かしながら検査する</h2>
      <p className={TEXT}>
        頼み方は、<Link href="/threejs/modeling/lighthouse" className={LINK}>灯台のページ</Link>と同じです。<code>SPEC.md</code>と<code>check.py</code>を渡し、合格するまで直させます。このページのクレーンは、5回目にAIが書いたスクリプトで作りました。
      </p>
      <CodeFold summary="build.py（5回目にAIが書いた物）" title="build.py" language="python" code={buildCode} />
      <CodeBlock language="bash" title="ターミナル（リポジトリのいちばん上のフォルダから始める。準備は最初の1回だけ）" code={RUN} />
      <CodeBlock language="text" title="check.pyの結果" code={RECORD} />
      <p className={TEXT}>
        「つながり」と「めり込み」は、書き出したGLBを読み直し、旋回8方向と、腕とロープの組み合わせ8通りを掛けた64の姿勢にして調べます。動かすときは、GLBに入っている親子と原点をそのまま使います。
        仕様の数から位置を計算し直すと、模型の側の誤りが隠れるためです。
      </p>
      <CodeBlock language="python" title="check.py（動かし方）" code={excerpt(checkCode, "def pose(parts", "bpy.context.view_layer.update()")} />
      <p className={TEXT}>壊した模型を検査すると、次の項目で落ちます。動かさない検査だけなら、ひさしの誤りは合格していました。</p>
      <Table label="壊した模型と、落ちた検査の表" head={["壊し方", "不合格になった項目"]} rows={BROKEN} />
      <InfoBox type="info" title="点が中にあるかは、多数決で決める">
        <p>
          めり込みは、相手の形の中に頂点が入っているかでも調べます。点から線を1本伸ばして面を何回横切るかを数えると、線が面の境目に当たったときに数え違えます。
          実際に、離れているロープとフックを「重なっている」と判定しました。<code>check.py</code>は、3つの向きに伸ばした線の多数決に変えてあります。
        </p>
      </InfoBox>
      <CodeFold summary="check.pyの全文" title="check.py" language="python" code={checkCode} />
      <p className={TEXT}>
        調べるのは64の姿勢だけなので、その間でだけぶつかる形は見つかりません。姿勢を増やすほど確かになり、検査の時間は延びます。
      </p>

      <h2 className={H2}>合格しても、見るまで分からない所</h2>
      <p className={TEXT}>
        同じ仕様と同じ文で、前の回を見せずに5回作らせました（{trials.date}、{trials.tool}）。検査まで進んだ最初の回で、5回とも全項目に合格しています。
      </p>
      <Table label="5回作らせた結果の表" head={["回", "最初の検査で合格した項目", "直した回数", "かかった時間", "三角形", "画像で見た結果"]} rows={RUNS} />
      <p className={TEXT}>
        4回目に直した3回は、AIが自分のスクリプトに入れた確認で止まった分です。見た目は、この教材を書いたAIが4方向の画像と計測で確かめました。
      </p>
      <p className={TEXT}>
        その4回目は、扉の取っ手が壁から約3cm離れて浮いています。近づいて、横から見てください。
      </p>
      <FloatingPart />
      <p className={TEXT}>
        このときの検査は、部品と部品のつながりだけを見ていて、1つの部品の中で浮いた形を調べていませんでした。仕様にも書いてありません。
        そこで、仕様に「浮いた形」の行を、検査に18個目の項目を足しました。同じ模型を検査し直すと、不合格になります。ほかの4回の模型は、足した後も全項目に合格します。
      </p>
      <CodeBlock language="text" title="4回目の模型を、項目を足した検査にかけた結果" code={FOUND} />
      <CodeBlock language="python" title="check.py（浮いた形を数える）" code={excerpt(checkCode, "def floating(", "return {name: count")} />

      <Quiz
        question="AIに車の模型を作らせ、タイヤを回したら、車体のまわりを大きく公転しました。止まった姿は正しく見えます。最初に確かめることはどれですか？"
        options={[
          { label: "タイヤの三角形の数" },
          { label: "車体の材質が片面表示か" },
          { label: "タイヤの原点が、車軸の位置にあるか", correct: true },
          { label: "GLBのファイルの大きさ" },
        ]}
        explanation="部品は原点を中心に回ります。タイヤの原点が車体の中心に残っていると、形が正しくても、車体のまわりを回ります。仕様に車軸の座標を書き、検査で原点を比べれば、動かす前に見つかります。"
      />

      <h2 className={H2}>Three.jsで動かす</h2>
      <p className={TEXT}>
        部品の名前と親子が決まっているので、動かすコードは、名前で取り出して回すだけです。GLBでは上がY軸になるので、BlenderのZ軸の回転は<code>rotation.y</code>に、ロープの長さは<code>scale.y</code>に当たります。
      </p>
      <CodePreview language="javascript" layout="vertical" title="AIの作ったクレーンを動かす" code={MOVE} />

      <CodingChallenge
        title="ロープを真下に垂らす"
        description="腕を45度上げたら、ロープも一緒に傾きました。ロープとフックは、腕の先のTipにぶら下がっています。Tipを腕と逆向きに同じ角度だけ回して、ロープを真下に向けてください。"
        preview
        edits={["tip.rotation.x = 0;"]}
        initialCode={TILTED}
        answer={PLUMB}
        keywords={[["tip.rotation.x = lift", "tip.rotation.x = -boom.rotation.x", "tip.rotation.x = Math.PI / 4"]]}
        hints={["腕はマイナスliftだけ回っています。子のTipは親の回転を受け継ぐので、プラスliftだけ回すと打ち消せます"]}
      />

      <h2 className={H2}>荷物を船に積む</h2>
      <p className={TEXT}>
        同じ模型を使った、荷役の画面です。フックを黄色い枠の荷物に触れるまで下ろして「つかむ」を押し、巻き上げて、船倉の黄色い枠まで運びます。白い輪は、フックの真下を示しています。
      </p>
      <LoadShip files={[{ name: "pose.ts", code: poseCode }, { name: "cargo.ts", code: cargoCode }, { name: "HarborScene.tsx", code: sceneCode }]} />
      <p className={TEXT}>
        フックの位置は、仕様の原点の数だけで計算できます。腕の長さは16m、根元は中心から1.5m前、高さ8mです。中心から13.5mの所へ届かせるには、腕を約41度まで上げます。
      </p>
      <CodeBlock language="typescript" title="pose.ts（フックの位置）" code={excerpt(poseCode, "export function hookAt", "return { x: reach")} />
      <p className={TEXT}>
        ぶつかるかどうかは、模型の三角形ではなく、軸に沿った箱で調べています。斜めに傾くクレーンの腕だけは、腕の下の面の位置を角度から計算して、荷物と比べます。スライダーを大きく動かしたときに船を通り抜けないよう、目標まで少しずつ進めて、当たる手前で止めます。
        荷物の揺れは扱っていません。
      </p>

      <h2 className={H2}>ファイルと、使うときの条件</h2>
      <p className={TEXT}>
        仕様・検査・撮影・ほかの4回のスクリプトは、<a href={FILES_URL} target="_blank" rel="noopener noreferrer" className={LINK}>リポジトリの<code>tutorials/blender/crane</code></a>にあります。Pythonのファイルのライセンスは、GPL 3.0以降です。
        BlenderのGPLは、作った模型にはかかりません。
      </p>

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li>動く模型は、原点・親子・軸・動く範囲を、形より先に決める</li>
          <li>止まった姿だけで合格にせず、動く範囲の端まで動かして検査する</li>
          <li>重なってよい所を先に書くと、残りの重なりを誤りとして扱える</li>
          <li>画像で見つけた誤りは、仕様と検査に1行ずつ足す。次の回からは機械が見つける</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
