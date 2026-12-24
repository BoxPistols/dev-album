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
import { SAMPLES, basicsDemo } from "@/features/threejs/lighthouse";

const DEMO = basicsDemo("orbitLab");

const MOVES = [
  { name: "中心のまわりを回る", mouse: "左ボタンでドラッグ", touch: "1本の指でドラッグ" },
  { name: "近づく・離れる", mouse: "ホイール", touch: "2本の指の間を、広げる・狭める" },
  { name: "中心ごと、平行に動く", mouse: "右ボタンでドラッグ", touch: "2本の指をそろえてドラッグ" },
];

/** ボタンを1回押したときに回す角度（度） */
const STEP = 30;

/** 回る中心の、床からの高さ。デモの`target`と同じ値 */
const CENTER = 1.75;

/** いまの範囲で、カメラがどこまで下がれるか */
function describeLowest(bottom: number, far: number): string {
  if (bottom <= 90) return "カメラは、回る中心の高さより下へは行きません。";
  const lowest = CENTER + far * Math.cos((bottom * Math.PI) / 180);
  return lowest < 0
    ? "カメラをいちばん遠くへ離して、低い位置までドラッグすると、床の下へもぐります。"
    : "カメラは、回る中心より低い所まで下がります。";
}

/** 課題の判定。90度の書き方は、Math.PI / 2・Math.PI * 0.5・degToRad(90)のどれでも正解にする */
const isLevel = (code: string) =>
  /maxPolarAngle=(Math\.PI\/2|Math\.PI\*0?\.5|THREE\.MathUtils\.degToRad\(90\))(?![\d.])/.test(code.replace(/\s+/g, ""));

export default function OrbitControlsPage() {
  const [damping, setDamping] = useState(true);
  const [auto, setAuto] = useState(false);
  const [speed, setSpeed] = useState(2);
  const [near, setNear] = useState(3.6);
  const [far, setFar] = useState(6.4);
  const [top, setTop] = useState(30);
  const [bottom, setBottom] = useState(90);
  const [turn, setTurn] = useState(0);

  // スライダーの値を、自分のコードに写せる形で見せる
  const settings = [
    [`controls.enableDamping = ${damping};`, "手を離した後も、少し動く"],
    [`controls.autoRotate = ${auto};`, "触れていない間、横に回り続ける"],
    [`controls.autoRotateSpeed = ${speed.toFixed(1)};`, "60をこの値で割ると、1周の秒数"],
    [`controls.minDistance = ${near.toFixed(1)};`, "いちばん近い距離"],
    [`controls.maxDistance = ${far.toFixed(1)};`, "いちばん遠い距離"],
    [`controls.minPolarAngle = THREE.MathUtils.degToRad(${top});`, "上の限界。真上が0度"],
    [`controls.maxPolarAngle = THREE.MathUtils.degToRad(${bottom});`, "下の限界。真横が90度"],
  ].map(([code, note]) => `${code.padEnd(58)}// ${note}`).join("\n");
  const lapSeconds = Math.round(600 / speed) / 10;

  return (
    <PageLayout>
      <h1 className="mb-6">OrbitControls</h1>

      <WhyNowBox tags={["OrbitControls", "enableDamping", "maxPolarAngle", "touch-action"]}>
        <p>
          商品を回して裏側を見る、模型に近づいて細部を見る。こうした視点の操作は、Three.jsに付いている<code>OrbitControls</code>を足すと使えます。カメラが、決めた1点を見たまま、そのまわりを回ります。
        </p>
        <p>
          足しただけの状態では、カメラは床の下まで回り、スマートフォンでは、ページを送る指の動きも3Dが受け取ります。このページでは、動ける範囲を決め、ページの中に置きやすい形に整えます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">カメラを、灯台のまわりで回す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>OrbitControls</code>は、Three.jsの本体とは別の、追加の部品（addons）です。<code>three/addons/</code>から読み込み、動かすカメラと、操作を受け取る要素（canvas）を渡します。
      </p>
      <CodePreview language="javascript" layout="vertical" title="灯台のまわりを回る視点" code={SAMPLES.orbit} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3Dの上を、左右にドラッグしてください。動いているのはカメラです。灯台も太陽も動かないので、影は、いつも扉の同じ側に落ちています。ホイールは、3Dを1回押した後から効きます。
      </p>
      <div
        className="overflow-x-auto mb-4 rounded-lg border border-border"
        tabIndex={0}
        role="region"
        aria-label="カメラの動きと、マウス・指の操作の表"
      >
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="p-3 text-left font-semibold">カメラの動き</th>
              <th scope="col" className="p-3 text-left font-semibold">マウス</th>
              <th scope="col" className="p-3 text-left font-semibold">指</th>
            </tr>
          </thead>
          <tbody>
            {MOVES.map(({ name, mouse, touch }) => (
              <tr key={name} className="border-t border-border">
                <th scope="row" className="p-3 text-left font-medium">{name}</th>
                <td className="p-3 text-muted-foreground">{mouse}</td>
                <td className="p-3 text-muted-foreground">{touch}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        回る中心は、<code>controls.target</code>で決めます。既定は原点で、この場面では床の上の1点です。灯台の真ん中の高さへ上げると、どこから見ても、灯台が画面の中央に写ります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>OrbitControls</code>を作ると、カメラは<code>target</code>を向きます。前の行で<code>camera.lookAt</code>を呼んでいても、その向きは残らないので、見せたい点は<code>target</code>で指定します。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">慣性は、update()を毎回呼んで進める</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>enableDamping</code>を<code>true</code>にすると、手を離した後も少し回り、だんだん遅くなって止まります。この動きを、慣性と呼びます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        仕様では、慣性を使うときは、1枚描くたびに<code>controls.update()</code>を呼びます。短いコードの<code>animate</code>から<code>controls.update();</code>の行を消すと、ドラッグした量の一部しか回らず、手を離した所でぴたりと止まります。残りの動きを進める処理が、呼ばれなくなるためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>dampingFactor</code>は、残った動きのうち、1回の<code>update()</code>で進める割合です。既定の0.05では、残りが半分になるまでに約14回、5%になるまでに約58回かかります。0.1にすると約7回と約28回になり、早く止まります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        仕様では、慣性は<code>update()</code>を呼んだ回数で弱まります。実測では、止まるまでの秒数が、画面によって変わることがあります。理由は、1秒に描く枚数が、画面によって違うためです。1秒に120枚描く画面では、60枚の画面の半分の時間で止まります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">動ける範囲を決める</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        範囲を決めないと、カメラは灯台の中にも、床の下にも入ります。次のデモで3Dの上をドラッグすると、カメラから見た絵と一緒に、外から見た絵の中でカメラの模型が動きます。カメラが回れるのは、灯台を包む、ガラスのような面の上です。橙色の輪は、横に回したときの通り道です。
      </p>
      <Demo
        title="カメラから見た絵と、外から見たカメラの動き"
        code={DEMO}
        height={460}
        params={{ damping, auto, speed, near, far, top, bottom, turn }}
        controls={
          <>
            <div role="group" aria-label="慣性と自動回転、押して回すボタン" className="flex flex-wrap gap-2">
              <Toggle label="慣性" value={damping} onChange={setDamping} />
              <Toggle label="自動回転" value={auto} onChange={setAuto} />
              {[-STEP, STEP].map((angle) => (
                <button
                  key={angle}
                  type="button"
                  onClick={() => setTurn((sum) => sum + angle)}
                  className="text-sm px-3 py-1.5 rounded-md border border-border text-muted-foreground hover:text-foreground transition-colors duration-150"
                >
                  カメラを{angle < 0 ? "左" : "右"}へ{STEP}度
                </button>
              ))}
            </div>
            <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              <ParameterSlider label="いちばん近い距離" value={near} min={2.6} max={4.6} step={0.1} onChange={setNear} />
              <ParameterSlider label="いちばん遠い距離" value={far} min={5} max={8} step={0.1} onChange={setFar} />
              <ParameterSlider label="上の限界" value={top} min={0} max={50} step={1} unit="度" onChange={setTop} />
              <ParameterSlider label="下の限界" value={bottom} min={60} max={130} step={1} unit="度" onChange={setBottom} />
              <ParameterSlider label="自動回転の速さ" value={speed} min={0.5} max={8} step={0.5} onChange={setSpeed} />
            </div>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {auto ? `自動回転は、1周${lapSeconds}秒です。` : `自動回転をオンにすると、1周${lapSeconds}秒で回ります。`}
              {describeLowest(bottom, far)}
            </p>
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ガラスの面の上の縁と下の縁が、縦の角度の限界です。角度は真上から測り、真上が0度、真横が90度、真下が180度です。何も決めないと、0度から180度まで動きます。下の限界を90度にしておくと、カメラは中心と同じ高さまでしか下がりません。中心が床より上にあれば、床の下へは回らなくなります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        カメラを通る棒が、距離の範囲です。カメラは、両端の丸い所で止まります。近い側の限界を、中心から物の端までの長さより大きくしておくと、カメラは物の外に留まります。遠い側の限界は、物が小さくなりすぎない所に置きます。
      </p>
      <CodeBlock language="js" title="いまの操作の値" code={settings} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        右ボタンでドラッグすると、回る中心も動きます。中心が床の下まで動けば、カメラも一緒に下がります。そこで、中心を動かせる長さを、<code>controls.maxTargetRadius</code>で決めます。このデモでは1.5です。長さは<code>controls.cursor</code>という点から測り、既定は原点なので、先に<code>target</code>と同じ点へ移しておきます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        平行に動かす必要が無ければ、長さを0にします。<code>controls.enablePan = false</code>でも止まりますが、このサイトのプレビューが使うThree.jsのr160では、後で足すキーの回転も一緒に止まります。r171からは、平行移動だけが止まります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        動かした後で最初の見え方に戻せると、見ている人が迷いません。<code>controls.saveState()</code>で位置と中心を覚えておき、<code>controls.reset()</code>で戻します。このデモでは、3Dを2回続けて押すと戻ります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">自動回転の速さを、どの画面でもそろえる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>autoRotate</code>を<code>true</code>にすると、手を触れていない間、カメラが横に回り続けます。仕様では、<code>autoRotateSpeed</code>の既定の2.0は、1周30秒の速さです。実測では、1秒に120枚描く画面で、1周が15秒になることがあります。理由は、引数の無い<code>update()</code>が、1秒に60回呼ばれる前提で、1回に進む角度を決めているためです。
      </p>
      <CodeBlock
        language="js"
        title="前の1枚から経過した秒数を渡す"
        code={`const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  controls.update(clock.getDelta());   // 秒数から、進む角度を決める
  renderer.render(scene, camera);
}`}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        秒数を渡すと、1秒に描く枚数に関係なく、同じ速さで回ります。1周にかかる秒数は、60を<code>autoRotateSpeed</code>で割った値です。秒数が効くのは自動回転だけで、慣性は、秒数を渡しても回数で弱まります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        自分から動き続ける絵には、止めるボタンを付けます。動きを減らす設定を調べて、止めた状態から始める書き方は、<Link href="/threejs/basics/animation" className="text-primary underline underline-offset-2">アニメーションのページ</Link>にあります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">ページを送る操作と、3Dの操作を分ける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>OrbitControls</code>を作ると、canvasのCSSに<code>touch-action: none</code>が付きます。指の動きを、すべて3Dの操作に使う設定です。canvasが画面の幅いっぱいに広がっていると、その上で指を縦に払っても、ページは動きません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>OrbitControls</code>を作った後で<code>pan-y</code>に変えると、縦に払う動きはページを送り、横のドラッグは3Dを回します。ページを送るのは、縦に動かし始めたときだけです。横から始めれば、途中で縦に動かしても、視点が上下に回ります。
      </p>
      <CodeBlock
        language="js"
        title="ページを送る操作を残す設定"
        code={excerpt(SAMPLES.orbit, "canvas.style.touchAction", "'pointerleave'")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ホイールも同じです。<code>enableZoom</code>が<code>true</code>の間、canvasの上のホイールは、近づく・離れる操作になり、ページは動きません。このコードでは、初めは<code>false</code>にしておき、canvasを1回押したら<code>true</code>に、マウスが外へ出たら<code>false</code>に戻します。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">キーとボタンでも動かせるようにする</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ドラッグのほかに、キーと、押すだけのボタンも用意します。Webのアクセシビリティの指針（WCAG 2.2）は、達成基準2.5.7（レベルAA）で、ドラッグで行う操作を、1点を押すだけでも行えるようにすることを求めています（ドラッグが欠かせない操作などは、除かれます）。デモの「カメラを右へ30度」のボタンは、そのために付けた物です。
      </p>
      <CodeBlock
        language="js"
        title="矢印キーと、押すと30度回るボタン"
        code={`canvas.tabIndex = 0;                  // Tabキーで選べるようにする
canvas.setAttribute('role', 'img');
canvas.setAttribute('aria-label', '灯台の3D。Shiftと矢印キーで回す');
controls.listenToKeyEvents(canvas);   // 選んでいる間だけ、キーを受け取る

button.addEventListener('click', () => {
  camera.position.sub(controls.target)                  // 中心から見た位置に直し、
    .applyAxisAngle(camera.up, Math.PI / 6)             // 縦の軸のまわりに30度回して、
    .add(controls.target);                              // 元に戻す
});`}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        矢印キーだけを押すと、既定では、回転ではなく平行移動になります。Shift・Ctrl・Commandのどれかと一緒に押すと回ります。1回で回る角度は、360度をcanvasの高さ（px）で割った値です。高さが360pxなら1度なので、押したままにして回します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ボタンの処理では、カメラの位置だけを変えます。向きは、次の<code>controls.update()</code>が中心に合わせ、限界を超えた分も範囲の中へ戻します。
      </p>

      <div className="space-y-4">
        <InfoBox type="info" title="使い終わったら、dispose()で片付ける">
          <p>
            3Dを画面から外すときは、<code>controls.dispose()</code>で、canvasに付けた操作の受け取りを外します。Reactなら、<code>useEffect</code>の後片付けの関数で呼びます。
          </p>
        </InfoBox>
        <InfoBox type="info" title="React Three Fiberなら、dreiの部品を使う">
          <p>
            dreiの<code>{"<OrbitControls>"}</code>は、慣性・距離・角度の設定を、同じ名前の属性で受け取ります。<code>update()</code>と<code>dispose()</code>は、部品の中で呼ばれます。使い方は、<Link href="/threejs/practical/r3f-drei" className="text-primary underline underline-offset-2">dreiのページ</Link>にあります。
          </p>
          <p className="mt-2">
            中身は、three-stdlibという別のライブラリの<code>OrbitControls</code>です。dreiのバージョン10では、<code>maxTargetRadius</code>と、キーで回す操作が入っていません。<code>update()</code>に秒数も渡らないので、自動回転の速さは、1秒に描く枚数で変わります。
          </p>
        </InfoBox>
        <InfoBox type="info" title="地図のように動かすなら、MapControls">
          <p>
            <code>MapControls</code>は、<code>OrbitControls</code>と同じ仕組みで、ボタンの割り当てを地図向きに変えた物です。左ボタンのドラッグで平行に動き、右ボタンのドラッグで回ります。上から見下ろす街や、広い庭の3Dに向いています。
          </p>
        </InfoBox>
      </div>

      <CodingChallenge
        title="床の下へもぐったカメラを、上へ戻す"
        description="カメラが床の下にあり、灯台を下から見上げています。縦の角度の下の限界を真横（90度）にして、カメラが床の下へ行かないようにしてください。"
        preview
        edits={["controls.maxPolarAngle = Math.PI;"]}
        initialCode={`import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// 準備：場面・カメラ・光・床
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, 7, 18);
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 100);
camera.position.set(1.2, -1.2, 3.4);            // 床より下に置いてある
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xeaf2f6, 0x9aa5a6, 2));
const sun = new THREE.DirectionalLight(0xfff0dc, 3);
sun.position.set(-3, 5, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
// 影を計算する範囲を、灯台のまわりに絞る。影の縁が細かくなる
Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 });
scene.add(sun);

// 床と、小さな灯台
function add(geometry, color, x, y, z) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
}
add(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), 0xb7c4c8, 0, 0, 0);
add(new THREE.CylinderGeometry(0.32, 0.5, 1.5, 64), 0xdcd6ca, 0, 0.75, 0);
add(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 64), 0xb02a20, 0, 1.54, 0);
add(new THREE.CylinderGeometry(0.2, 0.2, 0.28, 32), 0xf2c46a, 0, 1.72, 0);
add(new THREE.ConeGeometry(0.32, 0.3, 64), 0xb02a20, 0, 2.01, 0);
add(new THREE.BoxGeometry(0.26, 0.5, 0.1).rotateX(-0.12), 0x6a4a30, 0, 0.24, 0.45);

// 視点の操作
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1, 0);
controls.enableDamping = true;
// 次の行を書き換える
controls.maxPolarAngle = Math.PI;
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();`}
        answer={`controls.maxPolarAngle = Math.PI / 2;`}
        keywords={["maxPolarAngle = Math.PI / 2"]}
        validator={isLevel}
        hints={["角度はラジアンで渡します。180度がMath.PIなので、90度はその半分です"]}
      />

      <Quiz
        question="自動回転が、手元の画面では1周30秒なのに、1秒に120枚描く画面では15秒で1周しました。どう直しますか？"
        options={[
          { label: "autoRotateSpeedを半分にする" },
          { label: "enableDampingをfalseにする" },
          { label: "update()に、前の1枚から経過した秒数を渡す", correct: true },
          { label: "setPixelRatioの上限を下げる" },
        ]}
        explanation="引数の無いupdate()は、呼ぶたびに決まった角度だけ進みます。速さを半分にすると、今度は60枚の画面で1周60秒になります。秒数を渡せば、どの画面でも同じ速さです。"
      />

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li><code>OrbitControls</code>に、カメラとcanvasを渡し、回る中心を<code>target</code>で決める</li>
          <li>慣性を使うときは、1枚描くたびに<code>update()</code>を呼ぶ。自動回転には、経過した秒数を渡す</li>
          <li><code>minDistance</code>・<code>maxDistance</code>・<code>minPolarAngle</code>・<code>maxPolarAngle</code>で、カメラの動ける範囲を決める</li>
          <li><code>touch-action: pan-y</code>と<code>enableZoom</code>で、ページを送る操作を残す</li>
          <li>キーと、押すだけのボタンでも、視点を変えられるようにする</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
