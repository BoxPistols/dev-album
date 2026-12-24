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
import { SAMPLES, basicsDemo } from "@/features/threejs/lighthouse";

const DEMO = basicsDemo("nightTower");

/** 課題の判定。1で始まる別の数（10や1.5）は、正解にしない */
const isGlowing = (code: string) => /bloom\.threshold=1(\.0*)?(?![\d.])/.test(code.replace(/\s+/g, ""));

/** デモで見せる絵。番号は、デモの`stage`と同じ値 */
const STAGES = [
  { stage: 0, label: "足し合わせた絵" },
  { stage: 1, label: "元の絵" },
  { stage: 2, label: "明るい所だけ" },
  { stage: 3, label: "ぼかした絵" },
  { stage: 4, label: "4つを並べる" },
];

/** 短いコードの、パスの列 */
const PASSES = [
  { name: "RenderPass", role: "場面を、カメラから見て描く" },
  { name: "UnrealBloomPass", role: "明るい所を取り出してぼかし、元の絵に足す" },
  { name: "OutputPass", role: "トーンマッピングをかけ、画面用の値（sRGB）に直す" },
];

export default function PostProcessingPage() {
  const [strength, setStrength] = useState(0.5);
  const [radius, setRadius] = useState(0.6);
  const [threshold, setThreshold] = useState(1);
  const [stage, setStage] = useState(0);

  return (
    <PageLayout>
      <h1 className="mb-6">ポストプロセシング入門</h1>

      <WhyNowBox tags={["EffectComposer", "UnrealBloomPass", "OutputPass", "しきい値"]}>
        <p>
          3Dを描き終えた1枚の絵に、後からもう一度手を加えるのが、後処理（ポストプロセシング）です。光のにじみ、色の調整、ピントのぼけなどを、場面の作りを変えずに足せます。
        </p>
        <p>
          このページでは、灯のまわりに光がにじむ効果（Bloom）を作ります。どこがにじみ、どこまで広がるかを決める3つの値を、途中の絵を見ながら確かめます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">明るい所だけを、にじませる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        画面に出せる明るさには上限があります。とても明るいランプも、日の当たった白い壁も、画面の上では同じ白です。まわりに光のにじみを足すと、そこが強く光っていると伝わります。強い光が、カメラのレンズや目の中で散って見える様子を、まねたものです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        次のコードは、にじみが分かりやすいように、日が沈んだ後の場面にしています。後処理を足しているのは、コードの最後のまとまりです。
      </p>
      <CodePreview language="javascript" layout="vertical" title="明るさの違うランタンを、にじませる" code={SAMPLES.glow} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3つのランタンは同じ形で、中の球が自分で光る強さ（<code>emissiveIntensity</code>）を、左から1・3・9にしています。明るさは、赤・緑・青に重みを付けて足した値で測ります。左の球は約0.66で、にじませる境目（しきい値）の1に届かないので、輪郭がくっきりしたままです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>addLantern(-0.8, 1)</code>の<code>1</code>を<code>8</code>にすると、左のランタンもにじみます。光を受けない材質（<code>MeshBasicMaterial</code>）なら、<code>color.multiplyScalar(4)</code>のように、色に倍率を掛けて1を超えさせます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        描く命令は、<code>renderer.render</code>から<code>composer.render</code>に変わりました。<code>EffectComposer</code>は、足した順に、パス（pass）と呼ぶ処理を1枚の絵へかけていきます。
      </p>
      <ol className="mb-6 grid gap-3 sm:grid-cols-3">
        {PASSES.map(({ name, role }, i) => (
          <li key={name} className="bg-card border border-border rounded-lg p-4">
            <span className="block text-sm font-semibold text-foreground">{i + 1}. <code>{name}</code></span>
            <span className="mt-1 block text-sm text-muted-foreground">{role}</span>
          </li>
        ))}
      </ol>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>OutputPass</code>は、ふつう最後に置きます。途中の絵へ描く間は、トーンマッピングも、画面用の値への変換も行われません（<Link href="/threejs/basics/renderer" className="text-primary underline underline-offset-2">レンダラーのページ</Link>）。その2つを、最後にまとめて行うのが、このパスの役目です。この行を消すと、にじみだけが直されないまま足され、縁のきつい橙色の光になります。
      </p>
      <InfoBox type="info" title="途中の絵を入れておく所の、2つの設定">
        <p>
          途中の絵は、画面の代わりに描く画像（<code>WebGLRenderTarget</code>）に入ります。<code>type: THREE.HalfFloatType</code>は、明るさを16ビットの小数で持つ設定です。1を超える明るさも、そのまま残ります。この行を消すと、0から1までを256段階で持つ絵になり、1より明るい所が全部1にそろいます。しきい値の1を超える所が無くなるので、どのランタンもにじみません。
        </p>
        <p className="mt-2">
          <code>samples: 4</code>は、1画素の中を4か所ずつ調べて、輪郭の段をなめらかにする設定です。レンダラーの<code>antialias: true</code>は、画面へ直接描くときにだけ効きます。後処理では途中の絵に描くので、こちらに書きます。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">にじみができるまでを、順に見る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        夜の灯台で、途中の絵を1枚ずつ見てみます。「4つを並べる」を選ぶと、元の絵から足し合わせた絵までが、1つの画面に並びます。
      </p>
      <Demo
        title="夜の灯台。にじみの途中の絵を見る"
        code={DEMO}
        height={460}
        params={{ strength, radius, threshold, stage }}
        controls={
          <>
            <div role="group" aria-label="見せる絵" className="flex flex-wrap gap-2">
              {STAGES.map((item) => (
                <Toggle key={item.stage} label={item.label} value={stage === item.stage} onChange={() => setStage(item.stage)} />
              ))}
            </div>
            <ParameterSlider label="強さ" value={strength} min={0} max={1.5} step={0.05} onChange={setStrength} />
            <ParameterSlider label="広がり" value={radius} min={0} max={1} step={0.05} onChange={setRadius} />
            <ParameterSlider label="しきい値" value={threshold} min={0} max={3} step={0.05} onChange={setThreshold} />
          </>
        }
      />
      <CodeBlock
        language="js"
        title="いまの値で、にじみのパスを作るコード"
        code={`const bloom = new UnrealBloomPass(
  new THREE.Vector2(innerWidth, innerHeight),
  ${strength.toFixed(2)},      // strength：強さ
  ${radius.toFixed(2)},      // radius：広がり
  ${threshold.toFixed(2)}       // threshold：しきい値
);`}
      />
      <ol className="list-decimal list-outside pl-6 mb-6 space-y-3 text-muted-foreground leading-relaxed">
        <li>
          しきい値より明るい所だけを残し、ほかを黒にします。明るさは、トーンマッピングをかける前の値で測るので、1を超える所があります。このデモでは、てっぺんの灯室にあるランプが約9、窓が約1.2です。しきい値を1.5にすると、窓はにじまなくなり、灯室だけが残ります。
        </li>
        <li>
          残った所を、縦横が半分、4分の1、8分の1…の5枚の絵に縮めながら、それぞれをぼかします。小さい絵でぼかしてから元の大きさに広げると、少ない計算で広い範囲がぼけます。
        </li>
        <li>
          5枚に重みを付けて足し、強さを掛けて、元の絵に重ねます。広がり（<code>radius</code>）は、その重みを変える値です。0なら細かいぼけが中心で、灯のすぐそばが明るくなります。1なら大きいぼけが中心で、遠くまで薄く広がります。変わるのは混ぜる割合だけなので、計算の量は同じです。
        </li>
      </ol>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        にじみは、弱い値から始めます。強さを1.2まで上げると、灯室も屋根も光に埋もれて、形が見えなくなります。しきい値を0にすると、空も海もにじみ、霧がかかったように全体が白っぽくなります。白い壁までぼんやり光るときは、しきい値を上げるか、壁に当てる光を弱めます。
      </p>
      <InfoBox type="info" title="同じ値でも、Three.jsのバージョンで明るさが変わる">
        <p>
          このサイトの枠で動くr160では、にじみの明るさが<code>strength</code>の2乗に比例します。r182からは、<code>strength</code>にそのまま比例します。1ならほぼ同じですが、0.5では、新しいバージョンのほうが2倍近く明るくなります。バージョンを上げたら、値を合わせ直します。
        </p>
        <p className="mt-2">
          ぼかし方も変わりました。r180までは、ぼけのすそが途中で切れ、小さな灯のにじみが四角く見えます。上の灯台のデモは、ぼかす計算の値を、r181からの物に置き換えています。r181から後のバージョンを使うなら、その部分は要りません。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">パスを足すほど、画面を何度も塗る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>EffectComposer</code>は、同じ大きさの絵を2枚持っています。絵を描き替えるパスは、1枚を読みながら、もう1枚へ書き、終わったら役割を入れ替えて次のパスへ渡します。読んでいる絵へ同時に書き込むことを、WebGLが認めていないためです。<code>UnrealBloomPass</code>は、にじみを元の絵に足すだけなので、入れ替えません。最後のパスは、画面へ書きます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        パスを1つ足すと、画面の全部の画素を、もう1回計算することになります。物が少ない場面でも、この分は減りません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>UnrealBloomPass</code>は、中で13回描きます。縮めた絵が多いので、塗る画素の合計は、画面およそ2.2枚分です（絵の大きさから計算した値）。ぼかすときは、1画素ごとに、周りの画素も何度も読みます。高精細の画面では画素の数が増えるので、<code>setPixelRatio</code>の上限を2にしておきます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        枠の大きさが変わったら、レンダラーと一緒に、途中の絵の大きさも変えます。<code>composer.setSize</code>を忘れると、前の大きさの絵が引き伸ばされ、ぼやけて見えます。
      </p>
      <CodeBlock
        language="js"
        title="枠の大きさに、途中の絵もそろえる"
        code={`window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);      // 全部のパスにも、同じ大きさが伝わる
});`}
      />

      <h2 className="text-2xl font-bold mt-10 mb-4">ほかの後処理</h2>
      <dl className="mb-8 grid gap-4 sm:grid-cols-3">
        <div className="bg-card border border-border rounded-lg p-4">
          <dt className="font-semibold text-foreground mb-1">色の調整</dt>
          <dd className="text-sm text-muted-foreground">
            画面全体の明るさや色合いを、式や変換の表（LUT）で変えます。夕方なら影を青く、光を橙に寄せるなど、場面の色をそろえるときに使います。
          </dd>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <dt className="font-semibold text-foreground mb-1">ピントのぼけ（<code>BokehPass</code>）</dt>
          <dd className="text-sm text-muted-foreground">
            1枚の絵と奥行きから、ピントの外れた所をぼかします。この効果は、被写界深度という名前でも呼ばれます。<Link href="/threejs/basics/camera" className="text-primary underline underline-offset-2">カメラのページ</Link>のデモは、見る位置を変えて何枚も描いて平均するので、物の後ろまで正しくぼけます。後処理は1枚で済む代わりに、物の縁が不自然になることがあります。
          </dd>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <dt className="font-semibold text-foreground mb-1">輪郭の処理（<code>SMAAPass</code>）</dt>
          <dd className="text-sm text-muted-foreground">
            描き終えた絵から輪郭の段を探して、なめらかにします。<code>samples</code>を増やす代わりに使う方法です。
          </dd>
        </div>
      </dl>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        明るさを広い範囲で扱う考え方（HDR）と、海のきらめきへの使い方は、<Link href="/threejs/ocean/hdr" className="text-primary underline underline-offset-2">HDRと後処理</Link>で扱います。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        Reactで書くときは、<code>@react-three/postprocessing</code>の<code>EffectComposer</code>と<code>Bloom</code>が使えます。しきい値の名前は、<code>luminanceThreshold</code>です。
      </p>

      <CodingChallenge
        title="光っている球を、にじませる"
        description="球は、画面の白より明るく光っています。しきい値（threshold）が6と高すぎるので、にじみません。しきい値を1に直して、ランタンのまわりに光をにじませてください。"
        preview
        edits={["bloom.threshold = 6;"]}
        initialCode={`import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// 準備：日が沈んだ後の場面・カメラ・レンダラー・空と月の光・床
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x14283a);
scene.fog = new THREE.Fog(0x14283a, 3.5, 9);
const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0.7, 1.25, 2.6);
camera.lookAt(0, 0.5, 0);
const renderer = new THREE.WebGLRenderer();
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);
const moon = new THREE.DirectionalLight(0xd4e2ff, 2);
moon.position.set(-3, 3, 2.5);
scene.add(moon, new THREE.HemisphereLight(0x9fc0dc, 0x4a4540, 1));
const gray = new THREE.MeshStandardMaterial({ color: 0x7c888c, roughness: 1 });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), gray);
floor.receiveShadow = true;

// ランタン：赤い台と屋根、4本の柱、自分で光る球と、まわりを照らす光
const red = new THREE.MeshStandardMaterial({ color: 0xb02a20, roughness: 0.4 });
const iron = new THREE.MeshStandardMaterial({ color: 0x6b7880, roughness: 0.6 });
const shine = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffc58a });
shine.emissiveIntensity = 4;           // 自分で光る強さ
const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.14, 64), red);
base.position.y = 0.07;
const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.29, 0.18, 64), red);
roof.position.y = 0.87;
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 48, 32), shine);
bulb.position.y = 0.44;
const light = new THREE.PointLight(0xffb870, 1.4);
light.castShadow = base.castShadow = true;
light.shadow.camera.near = 0.15;       // 光を包む球の影は落とさない
light.shadow.radius = 5;
bulb.add(light);
scene.add(floor, base, roof, bulb);
for (const turn of [0.5, 2.07, 3.64, 5.21]) {
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.66, 16), iron);
  bar.position.set(0.22 * Math.cos(turn), 0.46, 0.22 * Math.sin(turn));
  bar.castShadow = true;
  scene.add(bar);
}

// 後処理：場面を描き、明るい所をにじませ、画面用の値に直す
const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, target);
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.6, 0.4);   // 強さと広がり
bloom.threshold = 6;   // ここを書き換える
composer.addPass(new RenderPass(scene, camera));
composer.addPass(bloom);
composer.addPass(new OutputPass());
composer.setSize(innerWidth, innerHeight);
composer.render();`}
        answer={`bloom.threshold = 1;`}
        keywords={["bloom.threshold = 1"]}
        validator={isGlowing}
        hints={["球の明るさは、赤・緑・青に重みを付けて足すと約2.6です。しきい値をこれより低くすると、球がにじみます"]}
      />

      <Quiz
        question="にじみを付けたら、ランプだけでなく白い壁までぼんやり光り、画面全体が白っぽくなりました。最初に見直す値はどれですか？"
        options={[
          { label: "広がり（radius）を0にする" },
          { label: "しきい値（threshold）を上げる", correct: true },
          { label: "samplesを増やす" },
          { label: "OutputPassを2つ続けて置く" },
        ]}
        explanation="壁の明るさがしきい値を超えているので、壁もにじんでいます。しきい値を壁より上、ランプより下に置くと、ランプだけがにじみます。radiusは、にじみの広がり方を変えるだけです。"
      />

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li>場面を描く、にじませる、画面用の値に直す、の順にパスを並べ、<code>composer.render()</code>で描く</li>
          <li>にじむのは、しきい値より明るい所だけ。光らせたい材質の明るさを、1より大きくする</li>
          <li>途中の絵は<code>HalfFloatType</code>で持ち、輪郭は<code>samples</code>でなめらかにする</li>
          <li>広がりは、細かいぼけと大きいぼけを混ぜる割合。強くしすぎると、霧がかかったようになる</li>
          <li>パスを足すと、画面の全部の画素をもう1回計算する。枠の大きさが変わったら<code>composer.setSize</code>を呼ぶ</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
