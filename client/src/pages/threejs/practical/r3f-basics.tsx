import { useState } from "react";
import { Link } from "wouter";
import { AgXToneMapping } from "three";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import CodePreview from "@/components/CodePreview";
import CodingChallenge from "@/components/CodingChallenge";
import Quiz from "@/components/Quiz";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import R3fDemo from "@/features/threejs/R3fDemo";
import { Toggle } from "@/features/threejs/Demo";
import { excerpt } from "@/features/threejs/excerpt";
import BuoyScene from "@/features/threejs/buoys/BuoyScene";
import sceneCode from "@/features/threejs/buoys/BuoyScene.tsx?raw";
import buoyCode from "@/features/threejs/buoys/Buoy.tsx?raw";
import floatCode from "@/features/threejs/buoys/useFloat.ts?raw";
import kitCode from "@/features/threejs/buoys/kit.ts?raw";
import shapesCode from "@/features/threejs/buoys/shapes.ts?raw";

const FILES = [
  { name: "BuoyScene.tsx", code: sceneCode },
  { name: "Buoy.tsx", code: buoyCode },
  { name: "useFloat.ts", code: floatCode },
  { name: "kit.ts", code: kitCode },
  { name: "shapes.ts", code: shapesCode },
];

const FIRST = `import { Canvas } from "@react-three/fiber";

function Buoy() {
  return (
    <group position={[0, 0.25, 0]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.5, 0.42, 0.5, 48]} />
        <meshStandardMaterial color="#b02a20" roughness={0.45} />
      </mesh>
      <mesh position-y={0.7} castShadow receiveShadow>
        <coneGeometry args={[0.3, 0.9, 48]} />
        <meshStandardMaterial color="#f1ece2" roughness={0.45} />
      </mesh>
      <mesh position-y={1.2}>
        <sphereGeometry args={[0.1, 32, 16]} />
        <meshStandardMaterial color="#ffd27a" emissive="#ffa53a" emissiveIntensity={2} />
      </mesh>
    </group>
  );
}

function Floor() {
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[60, 60]} />
      <meshStandardMaterial color="#b7c4c8" />
    </mesh>
  );
}

export default function App() {
  return (
    <Canvas shadows="percentage" camera={{ position: [2.4, 1.5, 4.6], fov: 35 }}>
      <color attach="background" args={["#ccd6d6"]} />
      <fog attach="fog" args={["#ccd6d6", 7, 20]} />
      <hemisphereLight args={["#eaf2f6", "#9aa5a6", 2]} />
      <directionalLight position={[-3, 5, 3]} intensity={3} color="#fff0dc" castShadow shadow-mapSize={2048} shadow-radius={5} />
      <group position-y={-0.7}>
        <Buoy />
        <Floor />
      </group>
    </Canvas>
  );
}`;

const FLOATING = `import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";

// 場所(x, z)と時刻tから、波の高さを決める。向きと細かさの違う波を足し合わせる
const wave = (x, z, t) =>
  0.08 * Math.sin(1.1 * x + 0.5 * z + 1.3 * t) +
  0.03 * Math.sin(2.3 * z - 1.2 * x + 2.1 * t) +
  0.014 * Math.sin(4.7 * x + 3.1 * z - 3.2 * t) +
  0.01 * Math.sin(7.9 * z - 4.8 * x + 4.4 * t) +
  0.007 * Math.sin(9.2 * x + 5.8 * z + 5.6 * t);

function Water() {
  const net = useRef();
  useFrame(({ clock }) => {
    const points = net.current.attributes.position;
    for (let i = 0; i < points.count; i++) {
      // 板を寝かせてあるので、板のYが奥行き（向きは逆）、板のZが高さになる
      points.setZ(i, wave(points.getX(i), -points.getY(i), clock.elapsedTime));
    }
    points.needsUpdate = true;                   // 書き換えた高さを、GPUへ送り直す
    net.current.computeVertexNormals();          // 面の向きも計算し直す
  });
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry ref={net} args={[20, 20, 120, 120]} />
      <meshStandardMaterial color="#1b5a68" roughness={0.15} />
    </mesh>
  );
}

function Buoy() {
  const body = useRef();
  const lamp = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;                 // 始めてからの秒数
    body.current.position.y = wave(0, 0, t);     // 水面と同じ式で、上下に動く
    body.current.rotation.z = 0.12 * Math.sin(1.3 * t);
    lamp.current.emissiveIntensity = 1.5 + 1.5 * Math.sin(3 * t);
  });
  return (
    <group ref={body}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.5, 0.42, 0.5, 48]} />
        <meshStandardMaterial color="#b02a20" roughness={0.45} />
      </mesh>
      <mesh position-y={0.7} castShadow receiveShadow>
        <coneGeometry args={[0.3, 0.9, 48]} />
        <meshStandardMaterial color="#f1ece2" roughness={0.45} />
      </mesh>
      <mesh position-y={1.2}>
        <sphereGeometry args={[0.1, 32, 16]} />
        <meshStandardMaterial ref={lamp} color="#ffd27a" emissive="#ffa53a" />
      </mesh>
    </group>
  );
}

export default function App() {
  return (
    <Canvas
      shadows="percentage"
      camera={{ position: [2.6, 1.9, 5.4], fov: 35 }}
      onCreated={({ camera }) => camera.lookAt(0, 0.45, 0)}
    >
      <color attach="background" args={["#e0d2be"]} />
      <fog attach="fog" args={["#e0d2be", 5, 15]} />
      <hemisphereLight args={["#eaf4fa", "#4f7f88", 2.4]} />
      <directionalLight position={[-3.4, 2, -5]} intensity={2} color="#ffd9a8" castShadow />
      <Water />
      <Buoy />
    </Canvas>
  );
}`;

const TAGS: [jsx: string, plain: string][] = [
  ["<mesh>…</mesh>", "const mesh = new THREE.Mesh();\nparent.add(mesh);"],
  ["<cylinderGeometry args={[0.5, 0.42, 0.5, 48]} />", "mesh.geometry =\n  new THREE.CylinderGeometry(0.5, 0.42, 0.5, 48);"],
  ["position={[0, 0.25, 0]}", "mesh.position.set(0, 0.25, 0);"],
  ["position-y={0.7}", "mesh.position.y = 0.7;"],
  ["castShadow", "mesh.castShadow = true;"],
  ['color="#b02a20"', 'material.color.set("#b02a20");'],
  ['<color attach="background" args={["#ccd6d6"]} />', 'scene.background = new THREE.Color("#ccd6d6");'],
];

const CANVAS: [work: string, plain: string, canvas: string][] = [
  ["場面・カメラ・レンダラーを作る", "1つずつnewする", "作って、つなぐ。カメラの位置と画角はcameraで渡す"],
  ["大きさを合わせる", "画面の大きさが変わるたびに、3つの値を直す", "親の要素の大きさに合わせて直す"],
  ["描き直しを繰り返す", "requestAnimationFrameを呼び続ける", "自動で繰り返す。frameloop=\"demand\"なら、変わったときだけ描く"],
  ["画素の細かさ", "setPixelRatioで決める", "端末に合わせて1〜2倍。dprで変えられる"],
  ["明るさを画面の色に収める", "既定では何もしない", "ACESという変換を掛ける。flatを付けると外れる"],
  ["片付ける", "dispose()を自分で呼ぶ", "タグで書いた物は、画面から消えるときに片付ける"],
];

const EXTEND = `import { extend } from "@react-three/fiber";
import { Water } from "three/addons/objects/Water.js";

extend({ SeaWater: Water });      // 使いたい名前で登録すると、タグとして書ける

<seaWater args={[geometry, options]} rotation-x={-Math.PI / 2} />`;

export default function R3FBasicsPage() {
  const [count, setCount] = useState(6);
  const [wind, setWind] = useState(6);
  const [lit, setLit] = useState([true, true, false, true, true, false]);
  const toggle = (index: number) => setLit((now) => now.map((on, i) => (i === index ? !on : on)));

  return (
    <PageLayout>
      <h1 className="mb-6">React Three Fiber 入門</h1>

      <WhyNowBox tags={["Canvas", "JSXで書く3D", "useFrame", "状態で動かす"]}>
        <p>
          React Three Fiber（R3F）は、Three.jsの場面をReactの部品として書くライブラリです。場面の入れ子がそのままタグの入れ子になるので、何がどこに置かれているかを読み取りやすくなります。
        </p>
        <p>
          このページでは、アニメーションのページで作った「小さな海と浮き」をReactで書き直し、最後に、ボタンでもクリックでも灯をともせる航路の場面を動かします。Three.jsの知識は、そのまま使えます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">浮きを1つ、床に置く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3Dの中身は、<code>{"<Canvas>"}</code>の中に書きます。<code>{"<mesh>"}</code>が物、その中の2つのタグが形と材質です。
      </p>
      <CodePreview language="tsx" layout="vertical" title="浮きを1つ、床に置く" code={FIRST} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        コードは書き換えられます。<code>{"<Buoy />"}</code>をもう1行足し、片方の<code>{"<group>"}</code>の<code>position</code>を変えたくなったら、位置を引数（props）で受け取る形にします。Reactの部品と同じ考え方です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        タグと、素のThree.jsの書き方は、次のように対応します。タグの名前は、Three.jsのクラスの名前の先頭を小文字にした物です。
      </p>
      <div className="overflow-x-auto mb-4 border border-border rounded-lg" tabIndex={0} role="region" aria-label="タグと、素のThree.jsの書き方の対応表">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="text-left p-3 font-semibold">React Three Fiber</th>
              <th scope="col" className="text-left p-3 font-semibold">素のThree.js</th>
            </tr>
          </thead>
          <tbody>
            {TAGS.map(([jsx, plain]) => (
              <tr key={jsx} className="border-t border-border align-top">
                <td className="p-3"><code>{jsx}</code></td>
                <td className="p-3"><code className="whitespace-pre">{plain}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <InfoBox type="info" title="argsは、作るときにだけ使う値">
        <p>
          <code>args</code>は、<code>new</code>に渡す引数の並びです。後から変えると、形や材質が最初から作り直されます。動かしたい値は<code>args</code>に入れず、<code>position</code>・<code>rotation</code>・<code>scale</code>で変えます。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">{"<Canvas>"}が引き受ける仕事</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        上のコードには、レンダラーも、画面の大きさを合わせる処理も出てきません。どれも<code>{"<Canvas>"}</code>が引き受けています。
      </p>
      <div className="overflow-x-auto mb-4 border border-border rounded-lg" tabIndex={0} role="region" aria-label="Canvasが引き受ける仕事の表">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="text-left p-3 font-semibold">仕事</th>
              <th scope="col" className="text-left p-3 font-semibold">素のThree.js</th>
              <th scope="col" className="text-left p-3 font-semibold">{"<Canvas>"}</th>
            </tr>
          </thead>
          <tbody>
            {CANVAS.map(([work, plain, canvas]) => (
              <tr key={work} className="border-t border-border align-top">
                <th scope="row" className="text-left p-3 font-medium">{work}</th>
                <td className="p-3">{plain}</td>
                <td className="p-3">{canvas}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        大きさは親の要素に合わせるので、親に高さを付けておきます。高さの決まっていない<code>{"<div>"}</code>の中に置くと、3Dの高さも決まりません。
      </p>
      <InfoBox type="info" title="同じ色の値でも、見た目が変わる">
        <p>
          仕様では、色は書いた値のとおりに計算されます。実測では、同じ値で書いた素のThree.jsより、明るい所が落ち着いて見えます。理由は、<code>{"<Canvas>"}</code>が既定でACESという変換（トーンマッピング）を掛け、強い光を画面で表せる明るさに収めるためです。素のThree.jsと色をそろえたいときは、<code>{"<Canvas flat>"}</code>と書きます。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">動きは、useFrameに書く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        1枚描くたびにしたいことは、<code>useFrame</code>に渡す関数に書きます。関数は、描く直前に呼ばれます。次のコードは、<Link href="/threejs/basics/animation" className="text-primary underline underline-offset-2">アニメーションのページ</Link>の「小さな海に浮きを浮かべる」を、同じ数値で書き直した物です。光の道が元の絵より落ち着いて見えるのは、上で触れたACESの変換のためです。
      </p>
      <CodePreview language="tsx" layout="vertical" title="小さな海に浮きを浮かべる（React）" code={FLOATING} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水面の動きは<code>Water</code>に、浮きの動きは<code>Buoy</code>に入りました。素の書き方では1つの<code>animate</code>に並んでいた処理が、動かす物のそばに分かれています。どちらかのタグを消せば、形と一緒に、その動きも消えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        動かす物は、<code>useRef</code>で受け取ります。<code>ref</code>を付けたタグの<code>current</code>には、Three.jsの物そのものが入ります。ここから先は、<code>body.current.position.y = …</code>のように、素のThree.jsと同じ書き方です。
      </p>
      <InfoBox type="warning" title="useFrameの中で、状態（state）を更新しない">
        <p>
          <code>useFrame</code>の中で<code>setState</code>を呼ぶと、1枚描くたびに部品の関数が呼び直され、描く以外の計算が増えます。描くたびに変わる値は、<code>ref</code>で受け取った物を直接書き換えます。状態は、人が操作したときのように、ときどき変わる値に使います。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">状態を変えると、3Dも変わる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3DをReactで書く利点がいちばん出るのは、ページの操作と3Dをつなぐ所です。次の場面では、6つの浮きの灯を、<code>{"useState([true, true, false, …])"}</code>という1つの状態で持っています。ボタンを押しても、3Dの浮きをクリックしても、変わるのは同じ状態です。
      </p>
      <R3fDemo
        title="夕暮れの航路に、灯をともす"
        height={500}
        camera={{ position: [0, 3.5, 24], fov: 34, near: 0.5, far: 30000 }}
        target={[0, 0.8, -14]}
        distance={[16, 90]}
        gl={{ toneMapping: AgXToneMapping }}
        files={FILES}
        controls={
          <>
            <ParameterSlider label="浮きの数" value={count} min={1} max={6} step={1} unit="個" onChange={setCount} />
            <ParameterSlider label="風の強さ" value={wind} min={2} max={12} step={0.5} unit="m/s" onChange={setWind} />
            <div role="group" aria-label="灯をともす浮き" className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">灯:</span>
              {lit.slice(0, count).map((on, i) => (
                <Toggle key={i} label={`${i + 1}番（${i % 2 ? "緑・筒" : "赤・円すい"}）`} value={on} onChange={() => toggle(i)} />
              ))}
            </div>
          </>
        }
      >
        {({ moving }) => <BuoyScene lit={lit.slice(0, count)} wind={wind} moving={moving} onToggle={toggle} />}
      </R3fDemo>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        手前の赤い浮きが1番、左の緑の浮きが2番です。3Dの浮きをクリックすると、上のボタンの表示も一緒に変わります。浮きの数を減らすと、並びの長さが変わり、その分だけ部品が消えます。
      </p>
      <CodeBlock language="tsx" title="BuoyScene.tsx（並びの長さだけ、浮きを作る）" code={excerpt(sceneCode, "return lit.map", "));")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        クリックは、DOMの要素と同じ<code>onClick</code>で受け取ります。違うのは、3Dでは重なった物すべてに届くことです。
        <code>stopPropagation()</code>を呼ぶと、奥にある物には届かなくなります。<code>event.delta</code>は、押してから離すまでに動いた距離です。視点を回す操作と区別するために使っています。
      </p>
      <CodeBlock language="tsx" title="Buoy.tsx（クリックを受け取る）" code={excerpt(buoyCode, "const toggle = (event", "};")} />
      <InfoBox type="info" title="3Dのクリックには、同じ働きのボタンを添える">
        <p>
          3Dの中の物は、キーボードのTabキーでは選べず、読み上げソフトにも伝わりません。このデモでは、同じ状態を変えるボタンをHTMLで置き、どちらの方法でも操作できるようにしています。浮きの種類も、色だけでなく、目印の形（円すいと筒）で見分けられます。
        </p>
      </InfoBox>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        空・海・後処理は、<Link href="/threejs/practical/portfolio-scene" className="text-primary underline underline-offset-2">ポートフォリオ3Dシーン作成</Link>の島の場面と同じ部品です。<code>{"<Sky />"}</code>と<code>{"<Ocean />"}</code>を並べ、真ん中に置く物を浮きに替えました。部品に分けておくと、このように別の場面でも使えます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">タグとして書けるクラス</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>import * as THREE from "three"</code>で手に入るクラスは、どれもタグとして書けます。
        <code>three/addons</code>にあるクラス（視点の操作、水面、文字の形など）は含まれないので、<code>extend</code>で登録してから使います。
      </p>
      <CodeBlock language="tsx" title="three/addonsのクラスを、タグにする" code={EXTEND} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        よく使う物は、dreiというライブラリが部品にして配っています。次の<Link href="/threejs/practical/r3f-drei" className="text-primary underline underline-offset-2">dreiヘルパー活用</Link>で扱います。
      </p>
      <InfoBox type="info" title="Reactのバージョンに合わせて入れる">
        <p>
          React Three Fiberは、Reactのメジャーバージョンと組になっています。React 19なら9、React 18なら8を入れます。このサイトの3Dの場面は9で、書き換えられる枠の中は8で動いています。このページに出てくる書き方は、どちらでも同じです。
        </p>
      </InfoBox>

      <CodingChallenge
        title="配列から、浮きを3つ並べる"
        description="上の海に、浮きを並べます。横の位置の配列[-1.6, 0, 1.6]から、Buoyを3つ作ってください。Buoyは、横の位置をxで受け取り、その場所の波に合わせて動きます。"
        preview
        edits={["const buoys = null;"]}
        initialCode={`import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

// 場所(x, z)と時刻tから、波の高さを決める
const wave = (x, z, t) =>
  0.08 * Math.sin(1.1 * x + 0.5 * z + 1.3 * t) +
  0.03 * Math.sin(2.3 * z - 1.2 * x + 2.1 * t) +
  0.014 * Math.sin(4.7 * x + 3.1 * z - 3.2 * t) +
  0.01 * Math.sin(7.9 * z - 4.8 * x + 4.4 * t) +
  0.007 * Math.sin(9.2 * x + 5.8 * z + 5.6 * t);

// 浮きを1つ。横の位置をxで受け取り、その場所の波に合わせて動く
function Buoy({ x }) {
  const body = useRef();
  useFrame(({ clock }) => {
    body.current.position.y = wave(x, 0, clock.elapsedTime);
    body.current.rotation.z = 0.12 * Math.sin(1.3 * clock.elapsedTime + x);
  });
  return (
    <group ref={body} position-x={x}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.5, 0.42, 0.5, 48]} />
        <meshStandardMaterial color="#b02a20" roughness={0.45} />
      </mesh>
      <mesh position-y={0.7} castShadow receiveShadow>
        <coneGeometry args={[0.3, 0.9, 48]} />
        <meshStandardMaterial color="#f1ece2" roughness={0.45} />
      </mesh>
      <mesh position-y={1.2}>
        <sphereGeometry args={[0.1, 32, 16]} />
        <meshStandardMaterial color="#ffd27a" emissive="#ffa53a" emissiveIntensity={2} />
      </mesh>
    </group>
  );
}

function Buoys() {
  // 次の行を書き換える
  const buoys = null;
  return <group>{buoys}</group>;
}

function Water() {
  const net = useRef();
  useFrame(({ clock }) => {
    const points = net.current.attributes.position;
    for (let i = 0; i < points.count; i++) {
      points.setZ(i, wave(points.getX(i), -points.getY(i), clock.elapsedTime));
    }
    points.needsUpdate = true;
    net.current.computeVertexNormals();
  });
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry ref={net} args={[24, 24, 120, 120]} />
      <meshStandardMaterial color="#1b5a68" roughness={0.15} />
    </mesh>
  );
}

export default function App() {
  return (
    <Canvas shadows="percentage" camera={{ position: [2.4, 2.2, 7.4], fov: 35 }}>
      <color attach="background" args={["#e0d2be"]} />
      <fog attach="fog" args={["#e0d2be", 7, 18]} />
      <hemisphereLight args={["#eaf4fa", "#4f7f88", 2.4]} />
      <directionalLight position={[-3.4, 2, -5]} intensity={2} color="#ffd9a8" castShadow shadow-mapSize={2048} shadow-radius={5} />
      <Buoys />
      <Water />
      <OrbitControls target={[0, 0.4, 0]} maxPolarAngle={1.5} />
    </Canvas>
  );
}`}
        answer={`const buoys = [-1.6, 0, 1.6].map((x) => <Buoy key={x} x={x} />);`}
        keywords={[".map("]}
        hints={["Reactで一覧を表示するときと同じ書き方です。配列のmapで、位置を1つずつ<Buoy x={x} />に変えます。並べる物には、keyを付けます"]}
      />

      <Quiz
        question="<cylinderGeometry args={[0.5, 0.42, 0.5, 48]} />の4つの数は、何を表しますか？"
        options={[
          { label: "置く場所と、向き" },
          { label: "new THREE.CylinderGeometry()に渡す引数", correct: true },
          { label: "画面の上での大きさ（px）" },
          { label: "描くたびに変わる、動きの量" },
        ]}
        explanation="argsは、クラスを作るときに渡す引数の並びです。CylinderGeometryなら、上の半径・下の半径・高さ・円周の分割数の順です。後から変えると形が作り直されるので、動かすときはpositionやscaleを使います。"
      />

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li>タグの名前は、Three.jsのクラスの先頭を小文字にした物。<code>args</code>が<code>new</code>の引数になる</li>
          <li><code>{"<Canvas>"}</code>が、レンダラー・カメラ・大きさ合わせ・描き直し・片付けを引き受ける</li>
          <li>動きは<code>useFrame</code>に書き、<code>ref</code>で受け取った物を直接書き換える</li>
          <li>操作で変わる値は状態に置く。ボタンと3Dのクリックが、同じ状態を変える</li>
          <li><code>three/addons</code>のクラスは<code>extend</code>で登録するか、dreiの部品を使う</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
