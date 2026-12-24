import { useState } from "react";
import { Link } from "wouter";
import { AgXToneMapping } from "three";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import CodingChallenge from "@/components/CodingChallenge";
import Quiz from "@/components/Quiz";
import CodeFold from "@/features/threejs/CodeFold";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import R3fDemo from "@/features/threejs/R3fDemo";
import { Toggle } from "@/features/threejs/Demo";
import { excerpt } from "@/features/threejs/excerpt";
import { getPageByPath } from "@/lib/navigation";
import IslandScene from "@/features/threejs/island/IslandScene";
import sceneCode from "@/features/threejs/island/IslandScene.tsx?raw";
import worldCode from "@/features/threejs/island/World.tsx?raw";
import landCode from "@/features/threejs/island/Land.tsx?raw";
import skyPartCode from "@/features/threejs/island/Sky.tsx?raw";
import skyCode from "@/features/threejs/island/sky.ts?raw";
import oceanCode from "@/features/threejs/island/Ocean.tsx?raw";
import wavesCode from "@/features/threejs/island/waves.ts?raw";
import shoreCode from "@/features/threejs/island/shore.ts?raw";
import sprayCode from "@/features/threejs/island/Spray.tsx?raw";
import islandCode from "@/features/threejs/island/Island.tsx?raw";
import terrainCode from "@/features/threejs/island/terrain.ts?raw";
import rockCode from "@/features/threejs/island/rock.ts?raw";
import stationCode from "@/features/threejs/island/Station.tsx?raw";
import effectsCode from "@/features/threejs/island/Effects.tsx?raw";
import passesCode from "@/features/threejs/island/passes.ts?raw";

const CAMERA = { position: [-36, 16, 80] as [number, number, number], fov: 34, near: 0.5, far: 30000 };
const TARGET: [number, number, number] = [-2, 10, 0];

const FILES = [
  { name: "IslandScene.tsx", role: "値を受け取り、部品を並べる", code: sceneCode },
  { name: "World.tsx", role: "天気・時刻・空と波の計算を、中の部品へ配る", code: worldCode },
  { name: "Sky.tsx", role: "背景とまわりからの光を空の画像から作り、日差しを同じ大気の計算で決める", code: skyPartCode },
  { name: "sky.ts", role: "空と雲を、横長の1枚の画像に描く", code: skyCode },
  { name: "Ocean.tsx", role: "海面の形と色。泡、陸の影、陸の映り込み", code: oceanCode },
  { name: "waves.ts", role: "風の強さから、波の形の画像を作る", code: wavesCode },
  { name: "Land.tsx", role: "水面に映る物をまとめ、水ぎわの形を測る", code: landCode },
  { name: "shore.ts", role: "陸までの距離と、水面に映る陸の画像を作る", code: shoreCode },
  { name: "Spray.tsx", role: "波が岩に当たって上がる水しぶき", code: sprayCode },
  { name: "Island.tsx", role: "岩と草の材質。風になびく動き", code: islandCode },
  { name: "terrain.ts", role: "島と岩の形", code: terrainCode },
  { name: "rock.ts", role: "岩肌の凹凸の画像", code: rockCode },
  { name: "Station.tsx", role: "灯台と家の模型、明かり", code: stationCode },
  { name: "Effects.tsx", role: "光のにじみ、色の変換、周辺の減光", code: effectsCode },
  { name: "passes.ts", role: "計算の結果を画像に残す道具", code: passesCode },
];

const REVIEW = [
  { part: "模型の読み込みと、材質の書き換え", href: "/threejs/applied/model-loading" },
  { part: "光のにじみと、画面の色への変換", href: "/threejs/applied/post-processing" },
  { part: "空と雲、空から作る光", href: "/threejs/ocean/sky" },
  { part: "風の強さから作る波", href: "/threejs/ocean/fft" },
  { part: "太陽の反射・波を透ける光・泡", href: "/threejs/ocean/surface" },
  { part: "描く回数とGPUの負担の測り方", href: "/threejs/dataviz/performance" },
];

const NEXT_PAGE = `"use client";
import dynamic from "next/dynamic";

// 3Dの部品は、ブラウザでだけ読み込む。届くまでは、完成した場面の静止画を出しておく
const Stage = dynamic(() => import("./Stage"), {
  ssr: false,
  loading: () => <img src="/island-poster.webp" alt="" />,
});

export default function Hero() {
  return (
    <section className="hero">
      <Stage />
      <h1>海辺の宿、灯台の島</h1>
    </section>
  );
}`;

const NEXT_STAGE = `"use client";
import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import IslandScene from "./island/IslandScene";

export default function Stage() {
  return (
    <Canvas
      shadows="percentage"
      camera={{ position: [-36, 16, 80], fov: 34, near: 0.5, far: 30000 }}
      onCreated={({ camera }) => camera.lookAt(-2, 10, 0)}
      role="img"
      aria-label="夕暮れの海に立つ、灯台の島"
    >
      <Suspense fallback={null}>
        <IslandScene sun={3} wind={8} lamp moving />
      </Suspense>
    </Canvas>
  );
}`;

export default function PortfolioScenePage() {
  const [sun, setSun] = useState(3);
  const [wind, setWind] = useState(8);
  const [lamp, setLamp] = useState(true);
  const [caption, setCaption] = useState(false);
  const [parts, setParts] = useState({ ocean: true, land: true, effects: true });

  return (
    <PageLayout>
      <h1 className="mb-6">ポートフォリオ 3D シーン作成</h1>

      <WhyNowBox tags={["部品の分け方", "値の流れ", "描く順番", "公開の準備"]}>
        <p>
          ここまで作ってきた灯台と家を、夕暮れの海に立つ島に置き、1つの作品に仕上げます。空・海・岩・草・水しぶき・明かりが、太陽の高さと風の強さの2つの値から決まる場面です。
        </p>
        <p>
          部品が増えても見通しよく保つ分け方と、公開する前に整えることを扱います。題材を入れ替えれば、自分の試作の土台になります。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">完成した場面</h2>
      <R3fDemo
        title="夕暮れの海に立つ、灯台の島"
        height={520}
        camera={CAMERA}
        target={TARGET}
        distance={[48, 170]}
        gl={{ toneMapping: AgXToneMapping }}
        overlay={caption && (
          <div className="absolute left-4 bottom-4 max-w-xs rounded-lg bg-background/80 p-4 pointer-events-none">
            <p className="text-lg font-bold text-foreground">海辺の宿、灯台の島</p>
            <p className="text-sm text-foreground">夕方の船で渡り、朝の船で戻ります。</p>
          </div>
        )}
        controls={
          <>
            <ParameterSlider label="太陽の高さ" value={sun} min={-4} max={25} step={0.5} unit="度" onChange={setSun} />
            <ParameterSlider label="風の強さ" value={wind} min={2} max={14} step={0.5} unit="m/s" onChange={setWind} />
            <div className="flex flex-wrap gap-2">
              <Toggle label="明かりをともす" value={lamp} onChange={setLamp} />
              <Toggle label="文字を重ねる" value={caption} onChange={setCaption} />
            </div>
            <div role="group" aria-label="置く部品" className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">置く部品:</span>
              <Toggle label="海" value={parts.ocean} onChange={(ocean) => setParts({ ...parts, ocean })} />
              <Toggle label="島" value={parts.land} onChange={(land) => setParts({ ...parts, land })} />
              <Toggle label="後処理" value={parts.effects} onChange={(effects) => setParts({ ...parts, effects })} />
            </div>
          </>
        }
      >
        {({ moving }) => <IslandScene sun={sun} wind={wind} lamp={lamp} moving={moving} parts={parts} />}
      </R3fDemo>
      <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
        太陽を0度より下げると、日差しが消え、空の赤みと灯の光が残ります。20度まで上げると昼の色になり、岩の影が短くなります。風を強くすると、波が高くなり、草が大きくなびき、岩に当たる水しぶきが増えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「置く部品」を1つずつ外すと、何がどの見た目を受け持っているかが分かります。島を外すと、海から影と映り込みと岸の泡も消えます。後処理を外すと、灯のにじみと、四隅の暗がりが無くなります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">1つのファイルに、1つの役割</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        いちばん外側の部品（コンポーネント）は、部品を並べるだけです。ここを読めば、場面に何があるかが分かります。
      </p>
      <CodeBlock language="tsx" title="IslandScene.tsx（組み立ての部分）" code={excerpt(sceneCode, "export default function IslandScene", "</World>") + "\n  );\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ファイル名が大文字で始まる物はReactの部品、小文字で始まる物はReactを使わない計算です。計算を分けておくと、別の画面や、Reactを使わない作品へ持って行けます。デモで動いているコードを、そのまま載せています。
      </p>
      <div className="mb-8">
        {FILES.map((file) => (
          <CodeFold key={file.name} summary={`${file.name}：${file.role}`} title={file.name} code={file.code} language="tsx" />
        ))}
      </div>

      <h2 className="text-2xl font-bold mt-10 mb-4">値は、変わる頻度で置き場所を分ける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        太陽の高さのように、人が操作したときだけ変わる値は、Reactの状態（state）に置きます。時刻や波のように、描くたびに変わる値は、状態に置かず、<code>useFrame</code>の中で直接書き換えます。状態を毎回更新すると、そのたびに部品の関数が呼び直され、描く以外の計算が増えるためです。
      </p>
      <div className="overflow-x-auto mb-8 border border-border rounded-lg" tabIndex={0} role="region" aria-label="値の置き場所の表">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="text-left p-3 font-semibold">変わるとき</th>
              <th scope="col" className="text-left p-3 font-semibold">この場面の例</th>
              <th scope="col" className="text-left p-3 font-semibold">置き場所</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-border">
              <td className="p-3">操作したとき</td>
              <td className="p-3">太陽の高さ、風の強さ、明かり</td>
              <td className="p-3"><code>useState</code></td>
            </tr>
            <tr className="border-t border-border">
              <td className="p-3">描くたび</td>
              <td className="p-3">時刻、波の高さ、灯の向き</td>
              <td className="p-3">シェーダーへ渡す値（uniform）、<code>ref</code></td>
            </tr>
            <tr className="border-t border-border">
              <td className="p-3">太陽や風が変わったとき</td>
              <td className="p-3">空の画像、影、波の強さの表</td>
              <td className="p-3">GPUに置いた画像</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>World</code>は、時刻と、空と波の計算を1組だけ作り、中の部品に配ります。時刻は<code>{"{ value: 0 }"}</code>という入れ物で持ちます。この入れ物をそのままシェーダーに渡しておくと、ここで書き換えた値が、海・草・水しぶきのすべてに届きます。
      </p>
      <CodeBlock language="tsx" title="World.tsx（時刻を進める所）" code={excerpt(worldCode, "useFrame((_, delta) =>", "}, -3);")} />

      <h2 className="text-2xl font-bold mt-10 mb-4">1枚の空を、場面の全部で使う</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        実写のように見えるかどうかは、部品どうしの光がそろっているかで大きく変わります。この場面では、太陽の高さから空の画像を1枚描き、背景・まわりからの光・水面の映り込みに使います。日差しの色も、空と同じ大気の計算で求めます。太陽を動かせば全部が一緒に変わるので、夕焼けの空の下で岩だけが昼の色になる、というずれが起きません。
      </p>
      <CodeBlock language="tsx" title="Sky.tsx（天気が変わったとき）" code={excerpt(skyPartCode, "if (!sky.update(weather, time.value)", "gl.shadowMap.needsUpdate = true;")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>scene.environment</code>に空を入れると、岩・屋根・ガラスが、空の色を受けて光ります。影の側が真っ黒にならないのは、この光のためです。明かりの強さも、空の暗さに合わせて決めています。同じ灯でも、昼は目立たず、夜は明るく写ります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">1枚を描く順番を決める</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水面に映る陸は、海を描く前に用意しておく必要があります。<code>useFrame</code>の2つ目の引数（優先度）で、順番を決めます。小さい数から先に動きます。
      </p>
      <div className="overflow-x-auto mb-4 border border-border rounded-lg" tabIndex={0} role="region" aria-label="1枚を描く順番の表">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="text-left p-3 font-semibold">優先度</th>
              <th scope="col" className="text-left p-3 font-semibold">すること</th>
              <th scope="col" className="text-left p-3 font-semibold">ファイル</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["-3", "時刻を進める", "World.tsx"],
              ["-2", "空の画像を更新する", "Sky.tsx"],
              ["-1", "波の画像と、水面に映る陸の画像を作る", "Ocean.tsx"],
              ["0（既定）", "灯を回す、草のなびき方を変える", "Station.tsx、Island.tsx、Spray.tsx"],
              ["1", "場面を描き、後処理をして、画面に出す", "Effects.tsxの中のEffectComposer"],
            ].map(([order, work, file]) => (
              <tr key={order} className="border-t border-border">
                <td className="p-3 whitespace-nowrap">{order}</td>
                <td className="p-3">{work}</td>
                <td className="p-3">{file}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <InfoBox type="info" title="1以上の優先度は、描く仕事を引き受けるしるし">
        <p>
          React Three Fiberは、<code>useFrame</code>に1以上の優先度が1つでもあると、自動で描くのをやめ、その関数に任せます。
          <code>EffectComposer</code>は、これを使って描画を受け持っています。順番だけを決めたいときは、この場面のように負の数を使います。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">計算の量を抑える</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        1枚ごとに全部を作り直すと、見えない所にも計算を使います。この場面では、次のように減らしています。
      </p>
      <ul className="list-disc list-inside space-y-2 text-muted-foreground mb-4">
        <li>影の画像は、太陽が動いたときと、形が変わったときだけ描く</li>
        <li>雲は、空の画像を64に区切り、1フレームに1区画ずつ描き直す。太陽を動かしている間は、縦横4分の1の粗い絵で代わりをする</li>
        <li>水面に映る陸は、縦横それぞれ半分の解像度で描く。波でぼけるので、粗さは目立たない</li>
        <li>スマートフォンでは、島の網の目・草の数・波の画像の細かさを減らす</li>
        <li>描くのが追いつかないときは、画面の解像度を下げる（dreiの<code>PerformanceMonitor</code>）</li>
        <li>画面の外にある間は、描くのを止める</li>
      </ul>
      <CodeBlock language="tsx" title="Sky.tsx（影を、必要なときだけ描く）" code={excerpt(skyPartCode, "gl.shadowMap.autoUpdate = false;")} />

      <h2 className="text-2xl font-bold mt-10 mb-4">公開する前に整えること</h2>
      <h3 className="text-xl font-semibold mt-6 mb-3">GPUに置いた物を片付ける</h3>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>{"<mesh>"}</code>や<code>{"<meshStandardMaterial>"}</code>のようにJSXで書いた物は、画面から消えるときにReact Three Fiberが片付けます。
        <code>useMemo</code>の中で<code>new</code>した形・材質・画像は、自分で<code>dispose()</code>を呼びます。ページを行き来する作品では、片付け忘れた分だけGPUのメモリが減っていきます。
      </p>
      <CodeBlock language="tsx" title="Station.tsx（光の筋の形と材質）" code={excerpt(stationCode, "const air = useMemo(beamMaterial, []);", "air.dispose(); cone.dispose();")} />

      <h3 className="text-xl font-semibold mt-6 mb-3">重ねる文字を読めるようにする</h3>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3Dの上に文字を重ねると、背景の明るさが場面と一緒に変わります。明るい空の上で読めた文字が、暗い岩の上では読めなくなります。デモの「文字を重ねる」では、文字の下にページの地の色を80％の濃さで敷いています。下の絵が真っ白でも真っ黒でも、文字とのコントラスト比はこのサイトの3つのテーマで6:1を超えます（WCAGの基準は、本文の大きさで4.5:1以上）。
      </p>
      <CodeBlock
        language="tsx"
        title="3Dの上に重ねる文字"
        code={`<div className="absolute left-4 bottom-4 max-w-xs rounded-lg bg-background/80 p-4 pointer-events-none">
  <p className="text-lg font-bold text-foreground">海辺の宿、灯台の島</p>
  <p className="text-sm text-foreground">夕方の船で渡り、朝の船で戻ります。</p>
</div>`}
      />

      <h3 className="text-xl font-semibold mt-6 mb-3">見えない人、動きが苦手な人にも伝える</h3>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>{"<canvas>"}</code>の中身は、読み上げソフトには伝わりません。<code>role="img"</code>と<code>aria-label</code>で、何が描かれているかを文にします。大事な情報は、HTMLの文字でも置きます。OSで動きを減らす設定にしている人には、止まった場面から見せます。このページのデモは、設定を見て時刻を止めておき、「動かす」を押すと進みます。
      </p>

      <h3 className="text-xl font-semibold mt-6 mb-3">Next.jsに載せる</h3>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3Dの部品は、ブラウザでだけ動きます。Next.jsでは、<code>dynamic</code>に<code>ssr: false</code>を付けて読み込みを分けます。この指定は、<code>"use client"</code>を書いたファイルの中で使います。
        3Dのライブラリはファイルが大きいので、届くまでの間は静止画を出しておくと、文字とレイアウトが先に見えます。
      </p>
      <CodeBlock language="tsx" title="Hero.tsx" code={NEXT_PAGE} />
      <CodeBlock language="tsx" title="Stage.tsx" code={NEXT_STAGE} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>Station.tsx</code>は、<code>/models/lighthouse.glb</code>と<code>/models/keeper-house.glb</code>を読み込みます。<a href="https://github.com/BoxPistols/dev-album/tree/main/client/public/models" target="_blank" rel="noopener noreferrer" className="text-primary underline">このサイトの模型のフォルダ</a>から2つのファイルを取り、自分のプロジェクトの<code>public/models/</code>に置いてください。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">自分の作品に作り替える</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>Station.tsx</code>が読み込む模型と、<code>terrain.ts</code>の島の形を差し替えると、空と海はそのままで別の場面になります。船を浮かべる、氷山を置く、商品を岩の上に載せる、といった試作は、<code>{"<Land>"}</code>の中身を替えるところから始められます。中の仕組みを詳しく知りたい所は、次のページに戻ってください。
      </p>
      <ul className="space-y-2 mb-8">
        {REVIEW.map((item) => (
          <li key={item.href} className="text-muted-foreground">
            {item.part}：<Link href={item.href} className="text-primary underline underline-offset-2">{getPageByPath(item.href)?.title}</Link>
          </li>
        ))}
      </ul>

      <CodingChallenge
        title="日が沈んだら、灯台の明かりをともす"
        description="夕方の場面なのに、灯台の明かりが消えています。空の色や日差しと同じように、eveningの値から明かりの強さを決めてください。"
        preview
        edits={["const power = 0;"]}
        initialCode={`import { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

// 場面の値は、ここから中の部品へ渡していく
function Scene({ evening }) {
  return (
    <>
      <color attach="background" args={[evening ? "#2b3550" : "#ccd6d6"]} />
      <fog attach="fog" args={[evening ? "#2b3550" : "#ccd6d6", 9, 24]} />
      <hemisphereLight args={["#dfe9f2", "#6f8388", evening ? 0.6 : 2]} />
      <directionalLight position={[-3, 5, 4]} intensity={evening ? 0.4 : 3} color="#fff0dc" castShadow shadow-radius={5} />
      <Sea />
      <Lighthouse evening={evening} />
    </>
  );
}

function Sea() {
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[80, 80]} />
      <meshStandardMaterial color="#4f7683" roughness={0.45} />
    </mesh>
  );
}

function Lighthouse({ evening }) {
  // 次の行を書き換える
  const power = 0;
  return (
    <group>
      <mesh position-y={1.1} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.42, 2.2, 48]} />
        <meshStandardMaterial color="#f1ece2" roughness={0.7} />
      </mesh>
      <mesh position-y={2.22} castShadow>
        <cylinderGeometry args={[0.38, 0.34, 0.07, 48]} />
        <meshStandardMaterial color="#3a4147" roughness={0.5} />
      </mesh>
      <mesh position-y={2.42}>
        <cylinderGeometry args={[0.17, 0.17, 0.36, 32]} />
        <meshStandardMaterial color="#fff1cf" emissive="#ffb45a" emissiveIntensity={power} />
      </mesh>
      <mesh position-y={2.78} castShadow>
        <coneGeometry args={[0.32, 0.36, 48]} />
        <meshStandardMaterial color="#b02a20" roughness={0.5} />
      </mesh>
      <pointLight position={[0, 2.6, 1]} color="#ffb45a" intensity={power * 3} />
    </group>
  );
}

export default function App() {
  const [evening, setEvening] = useState(true);
  return (
    <>
      <Canvas shadows="percentage" camera={{ position: [2.6, 2.2, 6], fov: 38 }}>
        <Scene evening={evening} />
        <OrbitControls target={[0, 1.4, 0]} />
      </Canvas>
      <button onClick={() => setEvening(!evening)} style={{ position: "absolute", left: 12, top: 12 }}>
        昼と夕方を切り替える
      </button>
    </>
  );
}`}
        answer={`const power = evening ? 3 : 0;`}
        keywords={["power = evening"]}
        hints={["空の色は、evening ? 夕方の色 : 昼の色、と書いて決めています。明かりの強さも同じ形で書けます。夕方の値は3くらいが目安です"]}
      />

      <Quiz
        question="波の時刻を、useStateに入れて1枚ごとに更新する書き方を避けるのは、なぜですか？"
        options={[
          { label: "シェーダーは、Reactの状態を受け取れないから" },
          { label: "1枚ごとに部品の関数が呼び直され、描く以外の計算が増えるから", correct: true },
          { label: "状態に入れた数は、小数点より下が切り捨てられるから" },
          { label: "時刻は、画面の外に出ると消えるから" },
        ]}
        explanation="状態が変わると、Reactは部品の関数を呼び直し、前の結果との差を調べます。1秒に何十回も起きると、描く時間を圧迫します。描くたびに変わる値は、useFrameの中で直接書き換えます。"
      />

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li>いちばん外側の部品は、並べるだけにする。計算は、Reactを使わないファイルへ分ける</li>
          <li>操作で変わる値は状態に、描くたびに変わる値は<code>useFrame</code>の中で書き換える</li>
          <li>背景と映り込みを同じ1枚の空から作り、日差しも同じ計算で決めると、光がそろう</li>
          <li>順番だけを決めるときは、<code>useFrame</code>に負の優先度を渡す</li>
          <li>片付け・重ねる文字の読みやすさ・代わりの説明・止めるボタンを整えてから公開する</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
