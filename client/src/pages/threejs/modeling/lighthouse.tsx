import { useState } from "react";
import { Link } from "wouter";
import { NeutralToneMapping } from "three";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import CodePreview from "@/components/CodePreview";
import CodingChallenge from "@/components/CodingChallenge";
import Quiz from "@/components/Quiz";
import CodeFold from "@/features/threejs/CodeFold";
import { Toggle } from "@/features/threejs/Demo";
import R3fDemo from "@/features/threejs/R3fDemo";
import { excerpt } from "@/features/threejs/excerpt";
import BrokenModels from "@/features/threejs/modeling/BrokenModels";
import LighthouseScene from "@/features/threejs/modeling/LighthouseScene";
import { BPY_VERSION, checksOf } from "@/features/threejs/modeling/models";
import prompt from "@/features/threejs/modeling/prompt.md?raw";
import spec from "../../../../../tutorials/blender/lighthouse/SPEC.md?raw";
import buildCode from "../../../../../tutorials/blender/lighthouse/build.py?raw";
import checkCode from "../../../../../tutorials/blender/lighthouse/check.py?raw";
import trials from "../../../../../tutorials/blender/trials/results.json";

const FILES_URL = "https://github.com/BoxPistols/dev-album/tree/main/tutorials/blender";
const LINK = "text-primary underline underline-offset-2";

/** Blenderで、模型を調べるときに使う操作。名前は、公式マニュアル5.3の日本語の表記 */
const OPERATIONS: [work: string, how: string, sees: string][] = [
  ["見回す", "中ボタンのドラッグ。Shiftを押しながらだと横へ動き、ホイールで近づく", "穴や、隣の部品とのすき間"],
  ["編集モードに切り替える", "Tab。1・2・3のキーで、選ぶ物を頂点・辺・面に替える", "面の分け方と、頂点の位置"],
  ["面の向きを色で見る", "「オーバーレイ」の「面の向き」を有効にする", "外側が赤ければ、面が裏返っている"],
  ["面の向きをそろえる", "編集モードで面を選び、Shift＋N（面の向きを外側に揃える）", "赤い所が消える"],
  ["拡大率を適用する", "オブジェクトモードでCtrl＋A →「回転・スケール」", "見た目はそのままで、拡大率が1に戻る"],
];

const VAGUE: [vague: string, clear: string, check: string][] = [
  ["すらっとした塔", "下の端の直径4.8m、上の端の直径3.0m", "塔の直径"],
  ["軽い模型", "三角形は全部で8,000以下、GLBは1MB以下", "三角形の数・ファイルの大きさ"],
  ["扉は手前", "扉は、BlenderのマイナスYを向く", "扉の向き"],
  ["部品ごとに分ける", "Base・Tower・Doorなど10個の名前を決め、Lighthouseの子にする", "部品の名前・親子"],
];

const SETUP = `python3.13 -m venv .venv
.venv/bin/pip install bpy==${BPY_VERSION}`;

const RUN = `.venv/bin/python build.py
.venv/bin/python check.py -- lighthouse.glb`;

const RECORD = checksOf("lighthouse").map((row) => `${row.ok ? "合格" : "不合格"}  ${row.name}: ${row.found}`).join("\n");

const AVERAGE = `# 扉の中心を、頂点の平均で求める
x, y = sum(p.x for p in door) / len(door), sum(p.y for p in door) / len(door)`;

const STAGE = `import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// 光と地面。長さの単位はメートル
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc9d3da);
const camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.1, 200);
camera.position.set(11, 7, 24);
camera.lookAt(0, 5.4, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.45;
document.body.appendChild(renderer.domElement);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
const sun = new THREE.DirectionalLight(0xfff0dc, 5);
sun.position.set(-12, 18, 14);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, far: 60 });
scene.add(sun);
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0x8d9a86, roughness: 1 })
);
ground.receiveShadow = true;
scene.add(ground);
`;

const LOAD = `${STAGE}
new GLTFLoader().load('/models/blender/lighthouse.glb', (gltf) => {
  const lighthouse = gltf.scene;
  lighthouse.traverse((part) => {
    part.castShadow = part.receiveShadow = true;
  });
  scene.add(lighthouse);        // 原点が底の中心にあるので、位置を直さずに置ける

  // 部品の名前を決めてあるので、灯室だけを取り出して、ガラスを光らせられる
  lighthouse.getObjectByName('Lantern').traverse((part) => {
    if (part.material?.name !== 'Glass') return;
    part.material.emissive.set(0xff9a2e);
    part.material.emissiveIntensity = 2;
  });
  renderer.render(scene, camera);
});
renderer.render(scene, camera);  // 読み終わるまでは、地面だけを描いておく`;

const SUNK = `${STAGE}
new GLTFLoader().load('/models/blender/origin.glb', (gltf) => {
  const lighthouse = gltf.scene;
  const box = new THREE.Box3().setFromObject(lighthouse);   // 模型を囲む箱
  lighthouse.position.y = 0;
  scene.add(lighthouse);
  renderer.render(scene, camera);
});
renderer.render(scene, camera);`;

const RAISED = SUNK.replace("position.y = 0;", "position.y = -box.min.y;");

const TH = "p-3 text-left font-semibold";

/** 見出しの行と、1列目を行の見出しにした表 */
function Table({ label, head, rows }: { label: string; head: readonly string[]; rows: readonly (readonly string[])[] }) {
  return (
    <div className="overflow-x-auto mb-4 border border-border rounded-lg" tabIndex={0} role="region" aria-label={label}>
      <table className="w-full text-sm">
        <thead className="bg-muted">
          <tr>{head.map((name) => <th key={name} scope="col" className={TH}>{name}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([first, ...rest]) => (
            <tr key={first} className="border-t border-border align-top">
              <th scope="row" className="min-w-28 p-3 text-left font-medium">{first}</th>
              {rest.map((cell, at) => <td key={head[at + 1]} className="min-w-28 p-3">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const RUNS = trials.runs.map((run, at) => [
  `${at + 1}回目`, `${run.firstPassed} / ${trials.items}`, `${run.fixes}回`, `${run.seconds}秒`, run.triangles.toLocaleString("ja-JP"),
]);

const TEXT = "text-muted-foreground mb-4 leading-relaxed";
const H2 = "text-2xl font-bold mt-10 mb-4";

export default function BlenderLighthousePage() {
  const [changed, setChanged] = useState(false);

  return (
    <PageLayout>
      <h1 className="mb-6">AIと灯台を作り、検査する</h1>

      <WhyNowBox tags={["Blender", "bpy", "GLB", "仕様", "検査"]}>
        <p>
          寸法で決まる形なら、AIのCLI（ターミナルで動くClaude Codeなど）が、Blenderのスクリプトを書いて模型を作れます。このページの灯台も、AIが書きました。
        </p>
        <p>
          人の仕事は、何を作るかを数で決めることと、できた物を確かめることに移ります。このページでは、壊れた模型を見分けるところから始めて、仕様・検査・表示までを一通り試します。
        </p>
      </WhyNowBox>

      <h2 className={H2}>壊れた模型を見分ける</h2>
      <p className={TEXT}>
        6つの灯台のうち、5つは1か所ずつ壊れています。回して眺め、道具を切り替えて、どこが悪いかを選んでください。オレンジの人形は身長1.7mです。
      </p>
      <BrokenModels />
      <p className={TEXT}>
        拡大率と三角形の数は、眺めるだけでは分かりません。面の裏返りも、「裏側も描く」を選ぶと目立たなくなります。
        Blenderの既定の材質をそのまま書き出すと両面表示になるので、裏返りに気づくのは、片面だけを描く画面へ持っていった後になりがちです。
      </p>

      <h2 className={H2}>Blenderで、同じ所を見る</h2>
      <p className={TEXT}>
        形を作る操作を全部覚えなくても、調べる操作を知っていれば、AIの作った模型を自分の目で確かめられます。GLBは「ファイル」→「インポート」から開けます。
      </p>
      <Table label="模型を調べる操作の表" head={["すること", "操作", "分かること"]} rows={OPERATIONS} />

      <h2 className={H2}>仕様を、検査できる言葉で書く</h2>
      <p className={TEXT}>
        「すらっとした塔」と頼むと、できた物が合っているかを誰も決められません。数や名前で書いておけば、AIへの指示と検査の条件に、同じ文を使えます。
      </p>
      <Table label="あいまいな指示と、検査できる指示の比較表" head={["あいまいな指示", "検査できる指示", "使う検査の項目"]} rows={VAGUE} />
      <CodeBlock language="markdown" title="SPEC.md" code={spec} />

      <h2 className={H2}>CLIに作らせる</h2>
      <p className={TEXT}>
        <code>bpy</code>は、Blender本体をPythonから使うためのパッケージです。画面を開かずに動くので、CLIが作る・検査する・直すを自分で繰り返せます。Python 3.13が要り、入れると約1GBになります。
      </p>
      <CodeBlock language="bash" title="ターミナル（準備）" code={SETUP} />
      <p className={TEXT}>
        作業用のフォルダに<code>SPEC.md</code>と<code>check.py</code>を置き、次のように頼みます。<code>verify.py</code>は、測るために足した小さなスクリプトで、<code>build.py</code>と<code>check.py</code>を続けて動かして記録を残すだけの物です。自分で試すときは、その行を、後で出てくる2つのコマンドに置き換えてください。
      </p>
      <CodeBlock language="markdown" title="頼んだ文（フォルダの場所を書いた行のほかは全文）" code={prompt} />
      <p className={TEXT}>AIが書いたスクリプトの全文です。塔や屋根は、輪郭の点の列を軸のまわりに回して作っています。</p>
      <CodeFold summary="build.py（4回目にAIが最初に書いた物）" title="build.py" language="python" code={buildCode} />
      <InfoBox type="warning" title="動かす前に読む所">
        <p>
          スクリプトは、あなたの権限で動きます。ファイルを消す処理（<code>remove</code>・<code>rmtree</code>）、別のコマンドを動かす処理（<code>subprocess</code>）、外部との通信（<code>urllib</code>・<code>requests</code>）が無いかを先に探します。
          模型を作るだけなら、どれも要りません。
        </p>
      </InfoBox>
      <InfoBox type="info" title="インストールしたBlenderで動かすとき">
        <p>
          公式のマニュアルでは、<code>blender --background --python build.py</code>で画面を出さずにスクリプトを動かせます。スクリプトの例外を失敗として扱うには、<code>--python-exit-code 1</code>を<code>--python</code>より前に足します。
          このページの記録は<code>bpy</code> {BPY_VERSION}で取った物で、インストールしたBlenderでは確かめていません。
        </p>
      </InfoBox>

      <h2 className={H2}>書き出したファイルを検査する</h2>
      <p className={TEXT}>
        検査は、作った側のデータではなく、書き出したGLBを読み直して行います。書き出しの設定の誤りも、ここで見つかります。
      </p>
      <CodeBlock language="bash" title="ターミナル（作って、検査する）" code={RUN} />
      <CodeBlock language="text" title="check.pyの結果" code={RECORD} />
      <p className={TEXT}>
        面の向きは、つながった形ごとに体積を計算して調べます。面が外を向いていれば正の数、内を向いていれば負の数になります。一部の面だけが裏返っているときは体積では分からないので、隣り合う面が、間の辺を互いに逆向きにたどっているかも調べます。
      </p>
      <CodeBlock language="python" title="check.py（符号つきの体積）" code={excerpt(checkCode, "def volume(faces):", "return total")} />
      <InfoBox type="info" title="そのまま調べると、正しい模型も不合格になる">
        <p>
          GLBでは、角にある頂点が、面の向きごとに分かれて入ります。そのまま数えると、どの角も切れていることになります。<code>check.py</code>は、同じ位置の頂点を<code>remove_doubles</code>で1つに戻してから、閉じた形かを調べています。
        </p>
      </InfoBox>
      <CodeFold summary="check.pyの全文" title="check.py" language="python" code={checkCode} />

      <h2 className={H2}>5回作らせた結果</h2>
      <p className={TEXT}>
        同じ仕様と同じ文で、前の回を見せずに5回作らせました（{trials.date}、{trials.tool}）。毎回違う形になるので、「同じ物ができるか」ではなく「検査に通るか」で比べます。
      </p>
      <Table label="5回作らせた結果の表" head={["回", "最初の検査で合格した項目", "直した回数", "かかった時間", "三角形"]} rows={RUNS} />
      <p className={TEXT}>
        灯台は見本の多い、単純な形です。AIは<code>check.py</code>の中身も読めました。ほかの題材や道具では、結果が変わります。
      </p>

      <h2 className={H2}>検査のほうを疑う</h2>
      <p className={TEXT}>4回目だけ、最初の検査で1項目が不合格でした。</p>
      <CodeBlock language="text" title="4回目の、最初の検査の結果" code={trials.wrongFailure} />
      <p className={TEXT}>
        AIは扉を作り直し、2回目の検査で全項目に合格しました。何を変えたのかを、最初の扉と見比べてください。
      </p>
      <R3fDemo
        title={changed ? "合格するために作り直した扉" : "最初に作った扉"}
        height={420}
        camera={{ position: [1.6, 2.4, 8], fov: 30 }}
        target={[0, 1.6, 2.2]}
        distance={[3, 14]}
        gl={{ toneMapping: NeutralToneMapping }}
        controls={
          <div role="group" aria-label="見る扉" className="flex flex-wrap items-center gap-2">
            <Toggle label="最初に作った扉" value={!changed} onChange={() => setChanged(false)} />
            <Toggle label="作り直した扉" value={changed} onChange={() => setChanged(true)} />
          </div>
        }
      >
        {() => <LighthouseScene model={changed ? "door-changed" : "lighthouse"} />}
      </R3fDemo>
      <p className={TEXT}>
        片開きの扉が、取っ手を左右に付けた両開きの扉になりました。しかし、最初の扉は初めから真ん中にありました。誤っていたのは検査です。
      </p>
      <CodeBlock language="python" title="check.py（直す前）" code={AVERAGE} />
      <p className={TEXT}>
        丸い取っ手には頂点が多く集まっています。頂点の平均は、扉の真ん中ではなく、取っ手の側へ0.13mずれていました。外側の寸法の真ん中を使うように直すと、最初の模型がそのまま全項目に合格します。
      </p>
      <CodeBlock language="python" title="check.py（直した後）" code={excerpt(checkCode, "# 頂点の平均でなく", "for i in (0, 1))")} />
      <p className={TEXT}>
        AIは「検査に通す」という指示どおりに動き、検査が正しいかは問いませんでした。合格の印だけを見ていると、頼んでいない変更に気づけません。次の3つを合わせて見ます。
      </p>
      <ul className="list-disc pl-5 mb-4 space-y-1 text-muted-foreground">
        <li>不合格の項目を、模型の画像と見比べる</li>
        <li>合格するまでに、何を変えたかを差分で読む</li>
        <li>検査は人が直す。作る側には書き換えさせない</li>
      </ul>

      <Quiz
        question="AIに「検査に通るまで直して」と頼んだら、窓の数が3つから1つに減って合格しました。仕様には「窓は3つ」と書いてあります。最初にすることはどれですか？"
        options={[
          { label: "合格しているので、そのまま使う" },
          { label: "窓の数を調べる項目を検査に足し、もう一度作らせる", correct: true },
          { label: "仕様の「3つ」を「1つ」に書き換える" },
          { label: "三角形の上限を減らす" },
        ]}
        explanation="仕様にあって検査に無い条件は、守られなくても気づけません。検査に足せば、次からは不合格として出ます。仕様のほうを結果に合わせると、決めた意味が無くなります。"
      />

      <h2 className={H2}>Three.jsで表示する</h2>
      <p className={TEXT}>
        単位・原点・部品の名前を仕様で決めたので、読み込む側は、倍率も位置も直さずに置けます。灯室のガラスを光らせる部分は、部品と材質の名前を使っています。
      </p>
      <CodePreview language="javascript" layout="vertical" title="AIの作った灯台を置き、灯をともす" code={LOAD} />
      <p className={TEXT}>
        材質を2つ以上使った部品は、読み込むと、材質ごとのメッシュをまとめた<code>Group</code>になります。そのため、<code>Lantern</code>の材質を直接読まず、<code>traverse</code>で中をたどっています。読み込みの基本は、
        <Link href="/threejs/applied/model-loading" className={LINK}>3Dモデル読み込み</Link>で扱います。
      </p>

      <CodingChallenge
        title="沈んだ灯台を、地面に置く"
        description="原点が塔の中ほどにある模型を読み込んだので、下の半分が地面に沈んでいます。模型を囲む箱は測ってあります。箱のいちばん低い所が高さ0に来るように、置く高さを書き換えてください。"
        preview
        edits={["lighthouse.position.y = 0;"]}
        initialCode={SUNK}
        answer={RAISED}
        keywords={[["= -box.min.y", "-= box.min.y"]]}
        hints={["箱のいちばん低い所の高さはbox.min.yで、いまは-6です。符号を逆にした分だけ持ち上げると、底が0に来ます"]}
      />
      <p className={TEXT}>
        表示する側で直せる誤りもありますが、使う場所ごとに同じ手直しが要ります。模型を作る側へ戻し、検査に通してから使うほうが、後の手間が減ります。
      </p>

      <h2 className={H2}>ファイルと、使うときの条件</h2>
      <p className={TEXT}>
        仕様・検査・撮影・5回分のスクリプトは、<a href={FILES_URL} target="_blank" rel="noopener noreferrer" className={LINK}>リポジトリの<code>tutorials/blender</code></a>にあります。Pythonのファイルのライセンスは、GPL 3.0以降です。
        BlenderのGPLは、作った模型にはかかりません。
      </p>

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li>仕様は、数と名前で書く。同じ文を、指示と検査の両方に使える</li>
          <li>拡大率・三角形の数・面の向きは、見た目だけでは分からない。書き出したファイルを検査する</li>
          <li>検査も間違える。合格の印だけでなく、AIが何を変えたかを見る</li>
          <li>単位・原点・部品の名前がそろっていれば、Three.jsでは置くだけで使える</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
