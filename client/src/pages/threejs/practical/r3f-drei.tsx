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
import R3fDemo from "@/features/threejs/R3fDemo";
import { Toggle } from "@/features/threejs/Demo";
import { excerpt } from "@/features/threejs/excerpt";
import HouseScene, { type Room } from "@/features/threejs/house/HouseScene";
import sceneCode from "@/features/threejs/house/HouseScene.tsx?raw";
import houseCode from "@/features/threejs/house/House.tsx?raw";
import roomsCode from "@/features/threejs/house/Rooms.tsx?raw";

const FILES = [
  { name: "HouseScene.tsx", code: sceneCode },
  { name: "House.tsx", code: houseCode },
  { name: "Rooms.tsx", code: roomsCode },
];

const FIRST = `import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, Float, Lightformer, OrbitControls, RoundedBox } from "@react-three/drei";

// 光る板で囲んだ部屋。場面には映らず、物を照らす光と、映り込みになる（1枚目は、暗い床の代わり）
function Room() {
  return (
    <Environment resolution={256}>
      <color attach="background" args={["#a39c93"]} />
      <Lightformer color="#4d4037" position={[0, -2, 0]} target={[0, 0, 0]} scale={[40, 40]} />
      <Lightformer intensity={3} position={[0, 6, 1]} target={[0, 0, 0]} scale={[9, 6]} />
      <Lightformer intensity={7} color="#ffe6c8" position={[-6, 2, 4]} target={[0, 0, 0]} scale={[4, 7]} />
      <Lightformer intensity={5} color="#cfe0ff" position={[6, 2, 2]} target={[0, 0, 0]} scale={[1.5, 7]} />
    </Environment>
  );
}

export default function App() {
  return (
    <Canvas camera={{ position: [0, 1.7, 5.2], fov: 34 }}>
      <color attach="background" args={["#d8d4cd"]} />
      <Room />
      <Float speed={2} rotationIntensity={0.2} floatIntensity={0.7}>
        <mesh position-y={1.45}>
          <sphereGeometry args={[0.55, 64, 32]} />
          <meshStandardMaterial color="#e0b04a" metalness={1} roughness={0.1} />
        </mesh>
      </Float>
      <RoundedBox args={[1.6, 0.5, 1.6]} radius={0.08} smoothness={6} position-y={0.25}>
        <meshStandardMaterial color="#b02a20" roughness={0.3} />
      </RoundedBox>
      <ContactShadows scale={6} blur={2} far={2} opacity={0.7} />
      <OrbitControls target={[0, 0.8, 0]} maxPolarAngle={1.5} enablePan={false} />
    </Canvas>
  );
}`;

const ROOMS: [room: Room, label: string][] = [["none", "なし"], ["studio", "撮影スタジオ"], ["dusk", "夕暮れの空"]];

const SHADOWS: [name: string, how: string, fits: string][] = [
  ["光のcastShadow", "光の位置から撮った深さと比べて、光が届かない所を暗くする", "日差しのように、形のはっきりした影。動く物にも使える"],
  ["<ContactShadows>", "床から見上げた物の形を撮り、ぼかして床に貼る", "台や床との境目を引き締める。光の向きには関係しない"],
  ["<AccumulativeShadows>", "光の位置を少しずつ変えて何十枚も描き、平均する", "止まっている物の、広い光が作るやわらかい影"],
];

const PARTS: [name: string, work: string][] = [
  ["<Text>", "3Dの中に、輪郭のくっきりした文字を置く。日本語の入ったフォントを渡さないと、外部の配信サーバーから取り寄せる"],
  ["<Instances>", "同じ形をたくさん置くとき、まとめて1回の命令で描く"],
  ["<Clone>", "読み込んだ模型を、もう1つ置く"],
  ["<Bounds>", "中の物がちょうど収まる位置へ、カメラを動かす"],
  ["useProgress", "読み込みの進み具合を受け取り、画面に出す"],
  ["<PerformanceMonitor>", "描くのが追いつかなくなったことを知らせる。解像度を下げるきっかけに使う"],
];

export default function R3FDreiPage() {
  const [room, setRoom] = useState<Room>("studio");
  const [contact, setContact] = useState(true);
  const [labels, setLabels] = useState(false);

  return (
    <PageLayout>
      <h1 className="mb-6">drei ヘルパー活用</h1>

      <WhyNowBox tags={["Environment", "ContactShadows", "useGLTF", "Html"]}>
        <p>
          drei（ドライ）は、React Three Fiberでよく使う仕事を部品にしたライブラリです。周りの映り込み、床に落ちる影、模型の読み込み、視点の操作などを、タグを1つ足すだけで使えます。
        </p>
        <p>
          このページでは、模型を撮影スタジオに置く場面を使って、部品を1つずつ付け外しします。何が変わるかを見てから、どの部品がどんな場面に向くかを整理します。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">部品を並べて、場面を作る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        次のコードは、dreiの部品を6つ使っています。<code>{"<Room />"}</code>や<code>{"<ContactShadows … />"}</code>の行を消すと、その部品が受け持っていた物が分かります。
      </p>
      <CodePreview language="tsx" layout="vertical" title="真ちゅうの玉を、スタジオに置く" code={FIRST} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>{"<Room />"}</code>を消すと、玉も台も真っ黒になります。光が無くなるだけでなく、金属は周りの物を映して見えるので、周りに何も無ければ黒くなります。
        <code>{"<ContactShadows … />"}</code>を消すと、台が床から浮いて見えます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">部屋と影を、付け外しして比べる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        今度は、灯台守の家の模型で試します。模型は1つのファイル（GLB）で、形も材質も、風見が回る動きも入っています。変えるのは、周りに置く部品だけです。
      </p>
      <R3fDemo
        title="灯台守の家を、撮影台に置く"
        height={500}
        camera={{ position: [0, 2.2, 7.6], fov: 30 }}
        target={[0, 1.05, 0]}
        distance={[3.5, 12]}
        gl={{ toneMapping: NeutralToneMapping }}
        files={FILES}
        controls={
          <>
            <div role="group" aria-label="模型を囲む部屋" className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">部屋:</span>
              {ROOMS.map(([key, label]) => <Toggle key={key} label={label} value={room === key} onChange={() => setRoom(key)} />)}
            </div>
            <div role="group" aria-label="足す部品" className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">足す物:</span>
              <Toggle label="接地の影" value={contact} onChange={setContact} />
              <Toggle label="名前の札" value={labels} onChange={setLabels} />
            </div>
          </>
        }
      >
        {({ moving }) => <HouseScene room={room} contact={contact} labels={labels} moving={moving} />}
      </R3fDemo>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        部屋を「なし」にすると、日差しの当たらない面が真っ黒になり、真ちゅうの風見（屋根の上の魚）も黒くなります。「撮影スタジオ」では、風見が回って左の板を向いたときに金色に光ります。「夕暮れの空」では、模型の材質はほとんど変えていないのに、時間も場所も違って見えます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">Environment：周りの光と、映り込みを決める</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>{"<Environment>"}</code>は、中に置いた物を360度の画像に撮り、場面全体の環境マップにします。
        <code>{"<Lightformer>"}</code>は、撮影で使う面の照明をまねた、光る板です。大きい板は広くやわらかい反射に、細い板は縁に沿った細い反射になります。
      </p>
      <CodeBlock language="tsx" title="Rooms.tsx（撮影スタジオ）" code={excerpt(roomsCode, "export function Studio()", "</Environment>") + "\n  );\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        板は、模型の左に大きく明るい物を、右に細く青い物を置きました。左右で明るさと色が違うと、面の向きの違いが見えて、形が伝わります。「夕暮れの空」は、板の代わりに空を描いた球を置いています。<code>background</code>を付けると、環境マップが背景にも表示されます。付けなければ、映り込みにだけ使われます。
      </p>
      <InfoBox type="warning" title="presetは、試作のときだけ使う">
        <p>
          <code>{'<Environment preset="sunset" />'}</code>のように書くと、用意された風景の画像をすぐに使えます。この画像は、実行時に外部の配信サーバーから取り寄せます。公式の文書は、<code>preset</code>を本番の環境で使わないように案内しています。
        </p>
        <p className="mt-2">
          公開する作品では、画像を自分のサーバーに置いて<code>files</code>で渡すか、このページのように板や空を自分で置きます。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">ContactShadows：床との境目を引き締める</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        上のデモで「接地の影」を切ると、板が床から少し浮いて見えます。日差しの影は板の向こう側に落ちるので、手前の境目には影がありません。
        <code>{"<ContactShadows>"}</code>は、光の向きに関係なく、床に近い所ほど濃い影を付けます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        影の作り方は1つではありません。何が動くか、どんな光を表したいかで選びます。
      </p>
      <div className="overflow-x-auto mb-4 border border-border rounded-lg" tabIndex={0} role="region" aria-label="影の作り方の比較表">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="text-left p-3 font-semibold">作り方</th>
              <th scope="col" className="text-left p-3 font-semibold">仕組み</th>
              <th scope="col" className="text-left p-3 font-semibold">向いている物</th>
            </tr>
          </thead>
          <tbody>
            {SHADOWS.map(([name, how, fits]) => (
              <tr key={name} className="border-t border-border align-top">
                <th scope="row" className="text-left p-3 font-medium"><code>{name}</code></th>
                <td className="p-3">{how}</td>
                <td className="p-3">{fits}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <InfoBox type="info" title="置く高さと、描く回数">
        <p>
          drei 10.7.9では、<code>{"<ContactShadows>"}</code>の高さ（<code>position-y</code>）を0より大きくすると、影が出ませんでした（このページの模型で確認）。影をぼかす途中の板が高さ0に固定されていて、見上げるカメラの後ろに隠れるためです。床と影を0以下に置き、模型の底を0に合わせます。
        </p>
        <p className="mt-2">
          影は、1枚描くたびに撮り直しています。物が動かないなら<code>{"frames={1}"}</code>を付けて、最初の1回だけにします。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">useGLTF：模型を読み込む</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>useGLTF</code>は、模型のファイルを読み込んで、場面（<code>scene</code>）・部品（<code>nodes</code>）・材質（<code>materials</code>）・動き（<code>animations</code>）を返します。部品と材質は、ファイルの中での名前で取り出せます。
      </p>
      <CodeBlock language="tsx" title="House.tsx（読み込んで、影と動きを付ける）" code={excerpt(houseCode, "const { scene, nodes", "}, [actions]);")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        読み込みが終わるまで、部品は表示されません。待っている間に何を出すかは、外側の<code>{"<Suspense>"}</code>の<code>fallback</code>で決めます。次のページで必要になる模型は、<code>useGLTF.preload(url)</code>で先に読んでおけます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        同じURLの読み込みは1度だけで、2回目からは同じ物が返ります。読み込んだ<code>scene</code>の大きさや向きを直接変えると、同じ模型を使う別のページにも、変えた後の姿で現れます。このデモでは、向きを外側の<code>{"<group>"}</code>に付けました。材質の色や部品の表示も場面ごとに変えるなら、<code>scene.clone()</code>で写しを作ります。<code>clone()</code>は材質を写さないので、材質は別に<code>material.clone()</code>で写します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        同じURLを2か所で使っても、読み込みは1度だけです。2か所が同じ物を受け取るので、材質の色を変えれば、両方の見た目が変わります。同じ模型を2つ並べたいときは、<code>{"<Clone object={scene} />"}</code>で複製します。
      </p>
      <InfoBox type="info" title="圧縮されたファイルと、外部への通信">
        <p>
          GLBには、形のデータをDracoという方式で圧縮した物があります。<code>useGLTF</code>は、Dracoのファイルを読むときに、圧縮を戻すプログラムを外部の配信サーバーから取り寄せます。このデモのファイルはDracoを使っていないので、2つ目の引数に<code>false</code>を渡して、その準備を省いています。Dracoを使うなら、プログラムを自分のサーバーに置き、その場所を文字列で渡します。
        </p>
      </InfoBox>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ファイルの作り方と、読み込んだ後の確認の手順は、<Link href="/threejs/applied/model-loading" className="text-primary underline underline-offset-2">3Dモデル読み込み</Link>で扱います。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">Html：3Dの場所に、HTMLを重ねる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「名前の札」は、3Dの文字ではなくHTMLです。<code>{"<Html>"}</code>は、置いた場所が画面のどこに見えるかを1枚ごとに計算し、その位置へHTMLを動かします。文字はくっきりしたままで、CSSもそのまま使えます。
      </p>
      <CodeBlock language="tsx" title="House.tsx（部品の子にして、一緒に動かす）" code={excerpt(houseCode, "{labels && LABELS.map", "))}")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        札の場所を数値で書く代わりに、<code>createPortal</code>で模型の部品の子にしました。吊り灯が揺れると、札も一緒に揺れます。物の後ろに回ったときに札を隠したいなら、<code>occlude</code>を付けます。
      </p>
      <InfoBox type="info" title="重なりの順番を、枠の中に収める">
        <p>
          <code>{"<Html>"}</code>の札には、とても大きな<code>z-index</code>が付きます。そのままだと、画面の上に固定したヘッダーの手前まで出てきます。
          3Dを入れる箱に<code>isolation: isolate</code>を付けると、札の重なりは箱の中だけで決まります。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">OrbitControls：視点の操作に、範囲を付ける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>{"<OrbitControls />"}</code>を置くだけで、ドラッグで視点を回せます。ただし、そのままでは床の下へ潜ったり、模型の中へ入ったりできます。見せたい範囲に収めておきます。
      </p>
      <CodeBlock
        language="tsx"
        title="視点の範囲を決める"
        code={`<OrbitControls
  target={[0, 1, 0]}        // 回る中心。床ではなく、見せたい物の高さに置く
  maxPolarAngle={1.5}       // 真上が0、水平が約1.57。床の下へ行く手前で止める
  minDistance={3.5}         // 近づける限度
  maxDistance={12}          // 離れる限度
  enablePan={false}         // 中心をずらす操作を止める
/>`}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ページの途中に3Dを置くときは、<code>{"enableZoom={false}"}</code>も検討します。既定では、3Dの上でホイールを回すと拡大になり、ページの続きへ進めなくなるためです。このサイトのデモは、3Dを1度押すまで拡大を止めています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">ほかによく使う部品</h2>
      <div className="overflow-x-auto mb-4 border border-border rounded-lg" tabIndex={0} role="region" aria-label="ほかによく使うdreiの部品の表">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="text-left p-3 font-semibold">部品</th>
              <th scope="col" className="text-left p-3 font-semibold">受け持つ仕事</th>
            </tr>
          </thead>
          <tbody>
            {PARTS.map(([name, work]) => (
              <tr key={name} className="border-t border-border align-top">
                <th scope="row" className="text-left p-3 font-medium whitespace-nowrap"><code>{name}</code></th>
                <td className="p-3">{work}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        部品は100を超えます。作りたい物が決まったら、書き始める前に<a href="https://drei.docs.pmnd.rs/" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">dreiの公式ドキュメント（drei.docs.pmnd.rs）</a>の一覧を見ると、同じ働きの部品が見つかることがあります。使う部品だけを<code>import</code>すれば、使わない部品は公開するファイルに含まれません。
      </p>

      <CodingChallenge
        title="真ちゅうの玉に、光る板を映す"
        description="部屋が暗いので、真ちゅうの玉がほぼ真っ黒です。<Environment>の中に<Lightformer>を1つ置いて、玉に光を映してください。明るさ（intensity）は5以上、大きさ（scale）は[8, 5]くらいが目安です。"
        preview
        edits={["{/* ここに、光る板を置く */}"]}
        initialCode={`import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";

function Room() {
  return (
    <Environment resolution={256}>
      <color attach="background" args={["#201d1a"]} />
      {/* ここに、光る板を置く */}
    </Environment>
  );
}

export default function App() {
  return (
    <Canvas camera={{ position: [0, 1.3, 4.2], fov: 35 }}>
      <color attach="background" args={["#d8d4cd"]} />
      <Room />
      <mesh position-y={0.7}>
        <sphereGeometry args={[0.7, 64, 32]} />
        <meshStandardMaterial color="#e0b04a" metalness={1} roughness={0.12} />
      </mesh>
      <ContactShadows scale={5} blur={2} far={1.5} opacity={0.7} />
      <OrbitControls target={[0, 0.7, 0]} maxPolarAngle={1.5} enablePan={false} />
    </Canvas>
  );
}`}
        answer={`<Lightformer intensity={7} position={[-4, 4, 4]} target={[0, 0, 0]} scale={[8, 5]} />`}
        keywords={["<Lightformer"]}
        hints={["<Lightformer intensity={7} … />を、<color>の次の行に書きます。positionで玉の左上に置き、target={[0, 0, 0]}で中心へ向けます"]}
      />

      <Quiz
        question="金属の材質（metalness 1）の玉が、真っ黒に見えます。場面には方向のある光（directionalLight）が1つだけあります。最初に確かめることは、どれですか？"
        options={[
          { label: "玉の分割数を増やす" },
          { label: "映り込む周り（環境マップ）があるかを確かめる", correct: true },
          { label: "玉の色を、もっと明るい色にする" },
          { label: "カメラを玉に近づける" },
        ]}
        explanation="金属は、周りの物を映して見えます。方向のある光だけだと、光を映す小さな点のほかは黒いままです。Environmentで周りを用意すると、色と形が見えるようになります。"
      />

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li><code>Environment</code>と<code>Lightformer</code>で、周りの光と映り込みを決める。<code>preset</code>は試作のときだけ</li>
          <li><code>ContactShadows</code>は、床との境目を引き締める。床は高さ0以下に置く</li>
          <li><code>useGLTF</code>は、部品・材質・動きを名前で取り出せる。同じURLの読み込みは1度だけ</li>
          <li><code>Html</code>の札は、模型の部品の子にすると一緒に動く</li>
          <li><code>OrbitControls</code>は、高さ・距離・中心の範囲を決めてから使う</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
