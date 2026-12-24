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

const DEMO = basicsDemo("frameWidth");

/** カメラの値を決めたときの、画面の幅（%）。デモの`FIRST`と同じ値 */
const FIRST = 75;

/** 選んだ合わせ方で、何が起きているか */
function describe(update: boolean, fit: boolean): string {
  if (!update) return `カメラの縦横比は、幅${FIRST}%の画面で決めた値のままです。画面の幅を変えた分だけ、灯台が細くなったり、太くなったりします。`;
  if (!fit) return `縦横比は、画面に合っています。カメラの距離は、幅${FIRST}%の画面で決めた値のままなので、幅を狭めると左右の灯台が切れます。`;
  return "縦横比を画面に合わせ、点線の範囲が入る距離までカメラを離しています。幅を変えても、3基とも入ります。";
}

export default function ResponsivePage() {
  const [width, setWidth] = useState(50);
  const [update, setUpdate] = useState(true);
  const [fit, setFit] = useState(true);

  return (
    <PageLayout>
      <h1 className="mb-6">レスポンシブ対応</h1>

      <WhyNowBox tags={["ResizeObserver", "camera.aspect", "devicePixelRatio", "100dvh"]}>
        <p>
          3Dの枠は、パソコンでは横長、スマートフォンでは縦長になります。端末を横に倒したり、隣の欄を開いたりすれば、見ている途中でも形が変わります。
        </p>
        <p>
          枠の形が変わったら、描く画素の数と、カメラの縦横比と、カメラの距離を合わせ直します。このページでは、どんな形の枠でも物の形が崩れず、見せたい物が全部入る3Dを作ります。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">枠の大きさに合わせて描き直す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        canvasの表示の大きさは、画像と同じようにCSSで変えられます。このとき変わるのは表示の大きさだけで、中の絵は引き伸ばされます。枠の大きさが変わったら、その大きさで描き直します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        大きさの変化は、<code>ResizeObserver</code>に見張ってもらいます。見張る要素を渡しておくと、大きさが変わるたびに、新しい幅と高さを付けて関数が呼ばれます。
      </p>
      <CodePreview language="javascript" layout="vertical" title="枠の幅が変わっても、形を保つ" code={SAMPLES.fitFrame} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3Dの枠の右下の角を、左右にドラッグしてください。幅が変わっても、ボールは丸いままです。次に、<code>camera.aspect = width / height;</code>の行を消してください。縦横比が最初に渡した1のままになり、横長の枠ではボールが太く、縦長の枠では細く写ります。角のつまみが出ないブラウザ（iOSのSafariなど）では、コードの<code>width: 70%</code>の数字を書き換えて試せます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">形が保たれるのは、<code>ResizeObserver</code>に渡した関数の、次の3行が働くためです。</p>
      <ul className="list-disc list-inside text-muted-foreground mb-4 space-y-1 leading-relaxed">
        <li><code>renderer.setSize</code>: 描く画素の数を、枠の大きさに合わせる</li>
        <li><code>camera.aspect</code>: 写す範囲の縦横比（幅÷高さ）を、枠に合わせる</li>
        <li><code>camera.updateProjectionMatrix()</code>: 変えた縦横比で、カメラの計算の表（投影行列）を作り直す</li>
      </ul>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        見張るのは、ウィンドウではなく、canvasを入れた枠です。ウィンドウの<code>resize</code>は、ウィンドウの大きさが変わったときにだけ届きます。隣の欄が開いて枠だけが狭まったときも、<code>ResizeObserver</code>なら呼ばれます。見張り始めた直後にも1回呼ばれるので、最初の1枚も同じ関数で描けます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        枠が<code>display: none</code>で隠れると、幅と高さは0で届きます。縦横比を計算できないので、その間は何もせずに戻ります。もう一度表示されると、元の大きさでまた呼ばれます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        1枚描くたびにcanvasの大きさを調べ、変わっていたら合わせる書き方もあります。<code>ResizeObserver</code>なら、変わったときにだけ呼ばれるので、必要なときにだけ描く場面でも使えます。3Dを片付けるときは、<code>observer.disconnect()</code>で見張りを止めます。
      </p>
      <InfoBox type="warning" title="大きさを変えたら、同じ関数の中で描く">
        <p>
          <code>setSize</code>で画素の数を変えると、描いてあった絵は消えます。<code>ResizeObserver</code>の関数が呼ばれるのは、<code>requestAnimationFrame</code>の処理が終わった後、画面に出る前です。描き直しを繰り返している場面でも、この中で描かないと、絵の消えた1枚が画面に出ます。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">縦長の画面でも、全体を入れる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        縦横比を合わせると、物の形は崩れません。次は、写る範囲です。<Link href="/threejs/basics/camera" className="text-primary underline underline-offset-2">カメラのページ</Link>で見たとおり、画角は縦の角度なので、画面の幅を狭めると、縦に写る範囲はそのままで、左右だけが切れていきます。
      </p>
      <Demo
        title="幅を変えられる画面に、3基の灯台を写す"
        code={DEMO}
        height={460}
        params={{ width, update, fit }}
        controls={
          <>
            <div role="group" aria-label="カメラの合わせ方" className="flex flex-wrap gap-2">
              <Toggle label="縦横比を更新する" value={update} onChange={setUpdate} />
              <Toggle label="全体を収める" value={fit} onChange={setFit} />
            </div>
            <ParameterSlider label="画面の幅" value={width} min={25} max={100} step={1} unit="%" onChange={setWidth} />
            <p className="text-sm text-muted-foreground" aria-live="polite">{describe(update, fit)}</p>
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「全体を収める」をオフにすると、形は正しいまま、左右の灯台が切れます。「縦横比を更新する」をオフにすると、灯台が細くつぶれます。画面の幅を75%より広げると、今度は太く写ります。両方をオンに戻すと、カメラが下がり、3基とも入ります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        カメラをどこまで下げるかは、画角と、必ず写したい範囲から計算します。
      </p>
      <CodeBlock
        language="js"
        title="全体が入る距離を求める"
        code={excerpt(assembly("frameWidth"), "const WIDE = 8", "return Math.max(forHeight, forWidth);") + "\n}"}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        縦が収まる距離は、カメラのページと同じ式で求めます。カメラから1だけ離れた所で見える高さの半分が、<code>Math.tan(画角 / 2)</code>です。2離れれば、見える高さも2倍になります。そこで、写したい高さの半分をこの値で割ると、縦がちょうど収まる距離になります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        見える幅は、見える高さに縦横比を掛けた長さです。横が収まる距離は、幅の半分を同じ値で割り、さらに縦横比で割って求めます。2つのうち遠いほうを使えば、縦も横も入ります。このデモの値では、縦が収まる距離は約9.7です。縦横比が0.5の画面では、横が収まる距離は約29.9になり、カメラはその分だけ遠くへ下がります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        範囲の大きさは、物より少し広く取ります。同じ大きさの物でも、カメラに近い側は大きく写るためです。距離を変える代わりに、画角を広げても全体は入ります。ただし、広い画角では、画面の端の物ほど外へ伸びて写ります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">画素の細かさも、一緒に合わせ直す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>devicePixelRatio</code>は、CSSの1画素（1px）を、画面の何画素で表すかの比（画素の比）です。短いコードの<code>Math.min(2, devicePixelRatio)</code>は、その上限を2にします。画素の数が増えすぎないようにする理由は、<Link href="/threejs/basics/renderer" className="text-primary underline underline-offset-2">レンダラーのページ</Link>で説明しています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        画素の比は、見ている途中でも変わります。ブラウザでページを拡大すると、比が大きくなり、幅を%で決めた枠のpxは小さくなります。そこで、枠を見張る関数の中で、<code>setSize</code>の前に<code>renderer.setPixelRatio(Math.min(2, devicePixelRatio))</code>も呼びます。枠の大きさと一緒に、画素の細かさも合わせ直せます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">canvasの表示の大きさは、CSSで決める</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>setSize</code>は、画素の数と一緒に、canvasのCSSの幅と高さもpxで書き込みます。3つ目の引数に<code>false</code>を渡すと、CSSはそのまま残ります。このページの短いコードは、CSSを<code>width: 100%</code>にして、枠に合わせて広げています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        横並び（flex）の欄に置くときは、この<code>false</code>が効きます。pxの幅が付いたcanvasは、欄が縮むのを止めてしまうためです。幅600pxの欄で確かめると、隣の欄を300px広げても600pxのままでした。<code>false</code>を渡すと、300pxに縮みました。
      </p>
      <CodeBlock
        language="css"
        title="画面いっぱいの枠と、その中のcanvas"
        code={`.viewer {
  height: 100vh;     /* dvhを知らないブラウザのための値 */
  height: 100dvh;    /* いま見えている高さ */
}
.viewer canvas {
  display: block;
  width: 100%;
  height: 100%;
}`}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        枠の高さは、CSSで決めておきます。高さの無い枠は、中のcanvasに合わせて伸び縮みするためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>display: block</code>も付けておきます。canvasは、そのままでは文字と同じ並び方（inline）をして、下に数pxのすき間ができます。高さの無い枠では、すき間の分だけ枠が伸び、伸びた枠にcanvasを合わせると、また伸びます。HTMLに自分で書いた<code>{"<canvas>"}</code>で確かめると、1回ごとに4pxずつ伸び続けました。
      </p>
      <InfoBox type="info" title="100vhは、見えている高さより大きいことがある">
        <p>
          仕様では、<code>100vh</code>は画面の高さの100%です。スマートフォンの実測では、見えている高さより大きくなり、枠の下の端が隠れることがあります。理由は、いまのブラウザが、アドレスバーなどが隠れて画面がいちばん広くなったときの高さを、<code>vh</code>の基準にしているためです。
        </p>
        <p className="mt-2">
          <code>100dvh</code>は、いま見えている高さに合わせて変わります。スクロールでバーが隠れると枠の高さも変わるので、動かしたくない枠には、いちばん狭いときの高さを使う<code>100svh</code>を選びます。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">React Three Fiberでは、親の要素の大きさを決める</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        React Three Fiberの<code>{"<Canvas>"}</code>は、親の要素の大きさに合わせます。画素の数も、カメラの縦横比も、<code>{"<Canvas>"}</code>が更新します。画素の細かさは、既定で1倍から2倍の間に収まります。
      </p>
      <CodeBlock
        language="tsx"
        title="決めるのは、親の要素の幅と高さ"
        code={`<div style={{ width: '100%', height: '60dvh' }}>
  <Canvas camera={{ position: [0, 2, 9], fov: 30 }}>
    <Lighthouse />
  </Canvas>
</div>`}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        カメラの距離は、指定した値のままです。縦長の画面で全体を入れる計算は、ここでも自分で足します。<code>{"<Canvas>"}</code>の書き方は、<Link href="/threejs/practical/r3f-basics" className="text-primary underline underline-offset-2">React Three Fiber入門</Link>で扱います。
      </p>

      <CodingChallenge
        title="つぶれたボールを、丸く直す"
        description="カメラの縦横比が、横長の画面の値（16 / 9）で固定されています。この枠はそれより幅が狭いので、ボールも塔も細くつぶれています。枠の幅widthと高さheightを使って、縦横比を枠に合わせてください。"
        preview
        edits={["camera.aspect = 16 / 9;"]}
        initialCode={`// 準備：場面・カメラ・光・床
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, 7, 18);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(0.6, 1.7, 5.2);
camera.lookAt(0, 1.05, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xeaf2f6, 0x9aa5a6, 2));
const sun = new THREE.DirectionalLight(0xfff0dc, 3);
sun.position.set(-3, 5, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun);

// 部品を1つ作って、親に付ける
function add(parent, geometry, color, x, y, z) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
}
add(scene, new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), 0xb7c4c8, 0, 0, 0);
add(scene, new THREE.CylinderGeometry(0.24, 0.4, 2.1, 48), 0xdcd6ca, 0.86, 1.05, -1.2);
add(scene, new THREE.ConeGeometry(0.34, 0.4, 48), 0xb02a20, 0.86, 2.3, -1.2);

// 浜辺のボール：縦に6つに分けた球を、赤と白で交互に塗る
const ball = new THREE.Group();
ball.position.set(-0.1, 0.8, 0.4);
ball.rotation.set(0.5, 0.3, -0.35);
scene.add(ball);
for (let i = 0; i < 6; i++) {
  const slice = new THREE.SphereGeometry(0.8, 16, 48, i * Math.PI / 3, Math.PI / 3);
  add(ball, slice, i % 2 ? 0xb02a20 : 0xdcd6ca, 0, 0, 0);
}

// 枠の大きさに合わせる
const width = innerWidth;
const height = innerHeight;
renderer.setSize(width, height);
// 次の行を書き換える
camera.aspect = 16 / 9;
camera.updateProjectionMatrix();
renderer.render(scene, camera);`}
        answer={`camera.aspect = width / height;`}
        keywords={["width / height"]}
        hints={["縦横比は、幅を高さで割った値です。すぐ上のwidthとheightを使います"]}
      />

      <Quiz
        question="隣の欄を開くと、3Dの枠だけが狭まり、灯台が細くつぶれました。ウィンドウの大きさは変わっていません。どう直しますか？"
        options={[
          { label: "ウィンドウのresizeが届いたら、setSizeとcamera.aspectを更新する" },
          { label: "枠をResizeObserverで見張り、setSizeとcamera.aspectを更新する", correct: true },
          { label: "devicePixelRatioの上限を、2から3に上げる" },
          { label: "カメラの画角を広げる" },
        ]}
        explanation="ウィンドウの大きさが変わらないので、resizeは届きません。枠そのものを見張れば、どんな理由で大きさが変わっても合わせ直せます。"
      />

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li>枠を<code>ResizeObserver</code>で見張り、<code>setSize</code>・<code>camera.aspect</code>・<code>updateProjectionMatrix()</code>を呼んで、すぐに描く</li>
          <li>縦と横のそれぞれが収まる距離を求め、遠いほうにカメラを置く</li>
          <li>画素の細かさも、同じ関数の中で<code>setPixelRatio</code>を呼んで合わせ直す</li>
          <li>表示の大きさはCSSで決め、<code>setSize</code>の3つ目の引数に<code>false</code>を渡す</li>
          <li>枠が隠れて、幅か高さが0の間は、縦横比を計算せずに戻る</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
