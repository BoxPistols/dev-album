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

const DEMO = basicsDemo("animation");

/** 1枚ごとに足す角度（ラジアン）。デモの`PER_FRAME`と同じ値 */
const PER_FRAME = 0.01;
const degrees = (radians: number) => Math.round((radians * 180) / Math.PI);

export default function AnimationPage() {
  const [byTime, setByTime] = useState(true);
  const [speed, setSpeed] = useState(0.6);
  const [fps, setFps] = useState(60);

  return (
    <PageLayout>
      <h1 className="mb-6">アニメーション</h1>

      <WhyNowBox tags={["requestAnimationFrame", "経過時間", "Math.sin", "頂点の書き換え"]}>
        <p>
          3Dの動きは、少しずつ違う絵を続けて描くことで作ります。物の位置や向きを少し変えて描き、また少し変えて描く。この繰り返しを、画面が描き換わるタイミングに合わせて行います。
        </p>
        <p>
          大切なのは、1枚ごとに動かす量の決め方です。このページでは、どの端末でも同じ速さで動く書き方を身に付け、最後に小さな海を波打たせます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">描き直しを繰り返す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ブラウザに「次に画面を描き換えるとき、この関数を呼んでください」と頼むのが<code>requestAnimationFrame</code>です。呼ばれるのは1回だけなので、関数の先頭でもう一度同じことを頼みます。これで、描き直しがずっと続きます。
      </p>
      <CodePreview language="javascript" layout="vertical" title="立方体を回す" code={SAMPLES.loop} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        コードは書き換えられます。手が止まると、上の絵が新しいコードで動き直します。
        <code>cube.rotation.x += 0.6 * delta;</code>の<code>0.6</code>を<code>3</code>にすると、x軸のまわりの回転が5倍の速さになります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        繰り返しの中ですることは、いつも同じ3つです。次の1枚を予約する、物を少し動かす、描く。この1枚を、フレームとも呼びます。
        <code>renderer.render</code>を呼ばなければ、位置を変えても画面は前の絵のままです。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">動かす量は、経過した時間から決める</h2>
      <InfoBox type="info" title="1秒に描く枚数は、画面によって違う">
        <p>
          仕様では、<code>requestAnimationFrame</code>の関数は画面を描き換える前に呼ばれます。実測では、1秒に60回の端末も、120回の端末もあります。理由は、画面が1秒に描き換わる回数（リフレッシュレート）が製品ごとに違うためです。描くのに時間がかかる場面では、同じ端末でも回数が減ります。
        </p>
      </InfoBox>
      <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
        そこで、「1枚ごとに0.01ラジアン」ではなく「1秒に0.6ラジアン」と決めます。前の1枚から経過した秒数を掛ければ、1枚分の量が求まります。
        <code>THREE.Clock</code>の<code>getDelta()</code>は、前に呼んでから経過した秒数を返します。
      </p>
      <Demo
        title="回る灯。1秒に描く枚数を変えて、速さを比べる"
        code={DEMO}
        height={460}
        params={{ byTime, speed, fps }}
        controls={
          <>
            <div role="group" aria-label="1枚で回す角度の決め方" className="flex flex-wrap gap-2">
              <Toggle label="経過した時間から決める" value={byTime} onChange={() => setByTime(true)} />
              <Toggle label="1枚ごとに決まった角度を足す" value={!byTime} onChange={() => setByTime(false)} />
            </div>
            <ParameterSlider label="1秒に描く枚数" value={fps} min={10} max={60} step={10} unit="枚" onChange={setFps} />
            {byTime && <ParameterSlider label="1秒に回す角度" value={speed} min={0} max={3} step={0.1} unit="rad" onChange={setSpeed} />}
            <p className="text-sm text-muted-foreground" aria-live="polite">
              灯が1秒に回る角度: 約{degrees(byTime ? speed : PER_FRAME * fps)}度
            </p>
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「1枚ごとに決まった角度を足す」を選んで、1秒に描く枚数を60から10へ下げると、灯の回る速さは6分の1になります。「経過した時間から決める」なら、枚数を下げても動きが粗くなるだけで、1周にかかる時間は変わりません。枚数のスライダーは、描く回数をわざと減らしています。端末が描ける枚数より多くはなりません。「1秒に回す角度」のradは、ラジアンの記号です。
      </p>
      <CodeBlock
        language="js"
        title="このデモの、1枚分の動き"
        code={excerpt(assembly("animation"), "const delta = clock - last;", "beams.rotation.y +=")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        このデモの<code>clock</code>は、土台が数えている「動き始めてからの秒数」です。<code>params</code>には、上の操作で選んだ値が入ります。回しているのは、2本の光の筋をまとめた入れ物（<code>beams</code>）だけです。灯台の本体は動きません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        光の筋がこちらを向いた瞬間、灯がまぶしく光ります。これも、1枚ごとに計算し直している値です。筋の向きと、灯からカメラへの向きの内積（向きのそろい方を表す計算）を取ると、向きがそろうほど1に近く、直角なら0になります。この値を90乗して、ほぼ正面を向いたときだけ光るようにしています。
      </p>
      <CodeBlock
        language="js"
        title="まぶしさを、向きのそろい方から決める"
        code={excerpt(assembly("animation"), "function shine()", "facing ** 90") + "\n}"}
      />

      <h2 className="text-2xl font-bold mt-10 mb-4">行ったり来たりする動きと、波</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        浮かぶ物や波のように往復する動きには、<code>Math.sin</code>を使います。経過した秒数を渡すと、-1から1の間をなめらかに行き来する値が返ります。
        <code>0.12 * Math.sin(1.3 * t)</code>なら、0.12が揺れの大きさ、1.3が揺れの速さです。1往復にかかる時間は2πを1.3で割った値で、約4.8秒になります。
      </p>
      <CodePreview language="javascript" layout="vertical" title="小さな海に浮きを浮かべる" code={SAMPLES.buoy} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水面は、14,641個の点を持つ板です。1枚描くたびに、すべての点の高さを<code>wave</code>の式で計算し直しています。場所によって<code>sin</code>に渡す値をずらしているので、山と谷が並び、時間とともに流れて見えます。浮きの高さも同じ式で決めるため、波から離れて浮いたり、沈んだりしません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        点の高さを書き換えたら、<code>points.needsUpdate = true</code>で知らせます。この1行が無いと、GPUには前の高さが残り、面の形は動きません。高さが変わると、面の向きも変わります。<code>computeVertexNormals()</code>で向き（法線）を計算し直すと、傾いた面だけが低い太陽を照り返して、光の道が見えます。向きの送り直しは、この関数の中で行われます。そのため、<code>needsUpdate</code>の行だけを消したときは、形が止まったまま、明暗だけが動いて見えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        点をもっと増やすときは、この計算をGPUに任せます。作り方は、<Link href="/threejs/ocean/surface" className="text-primary underline underline-offset-2">海のシェーダー編</Link>で扱います。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">止まっていた時間を、1枚で進めない</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ほかのタブを見ている間、ブラウザは<code>requestAnimationFrame</code>の呼び出しを止めます。戻ってきた最初の1枚では、離れていた時間が丸ごと<code>delta</code>に入ります。
        1分離れていれば60秒分です。回るだけの物なら困りませんが、進む船なら遠くへ飛び、落ちる物なら床を突き抜けます。そこで、1枚で進める時間に上限を付けます。
      </p>
      <CodeBlock language="js" title="1枚で進める時間を、0.1秒までにする" code={"const delta = Math.min(clock.getDelta(), 0.1);"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        画面の動きで気分が悪くなる人もいます。OSの「視差効果を減らす」などの設定は、<code>matchMedia</code>で分かります。設定されているときは、止めた状態から始め、見る人が自分で動かせるようにします。
      </p>
      <CodeBlock
        language="js"
        title="動きを減らす設定を調べる"
        code={"const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;\nif (!calm) animate();      // 設定が無ければ、そのまま動かす\nelse renderer.render(scene, camera);      // 設定があれば、1枚だけ描く"}
      />

      <div className="space-y-4">
        <InfoBox type="warning" title="繰り返しの中で、新しく作らない">
          <p>
            <code>new THREE.Vector3()</code>のような書き方を繰り返しの中に置くと、1秒に何十個も作っては捨てることになります。捨てた物をまとめて片付ける処理（ガベージコレクション）が走ると、その間は描画が止まり、動きが引っかかります。使い回す入れ物を外で1つ作り、中では<code>set</code>や<code>copy</code>で値だけを変えます。
          </p>
          <p className="mt-2">
            形（geometry）・材質（material）・画像（texture）は、GPUにも場所を取ります。使い終わったら<code>dispose()</code>を呼ぶまで残るので、繰り返しの中では作らないようにします。
          </p>
        </InfoBox>

        <InfoBox type="info" title="ClockとTimer">
          <p>
            公式ドキュメントは<code>Clock</code>をr183で非推奨とし、<code>Timer</code>を代わりに案内しています（2026-08-23時点、three r183で確認）。
            <code>Timer</code>は<code>update()</code>で時刻を進めるため、1枚の中で<code>getDelta()</code>を何度呼んでも同じ値を返します。
          </p>
          <p className="mt-2">
            このサイトのプレビューはThree.js 0.160.1の本体で動いていて、<code>Timer</code>は入っていません。このページのコードは<code>Clock</code>のまま試してください。
          </p>
        </InfoBox>
      </div>

      <CodingChallenge
        title="風車を、経過した時間で回す"
        description="風車が止まっています。deltaを、前の1枚から経過した秒数に書き換えて、1秒に2ラジアンの速さで回してください。"
        preview
        edits={["const delta = 0;"]}
        initialCode={`// 準備：場面・カメラ・光・床
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, 7, 18);
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 100);
camera.position.set(2.4, 1.6, 6);
camera.lookAt(0, 1.5, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xeaf2f6, 0x9aa5a6, 2));
const sun = new THREE.DirectionalLight(0xfff0dc, 3);
sun.position.set(-3, 5, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);      // 塔に落ちる、細い羽根の影をはっきり写す
scene.add(sun);

// 部品を1つ作って、親に付ける
function add(parent, geometry, color) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
add(scene, new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), 0xb7c4c8);
add(scene, new THREE.CylinderGeometry(0.16, 0.34, 2.2, 48), 0xf1ece2).position.y = 1.1;
add(scene, new THREE.ConeGeometry(0.28, 0.3, 48), 0xb02a20).position.y = 2.35;

// 羽根：軸の周りに4枚。軸を回すと、4枚とも回る
const blades = new THREE.Group();
blades.position.set(0, 2, 0.32);
scene.add(blades);
add(blades, new THREE.SphereGeometry(0.09, 32, 16), 0x4a3b2c);
for (let i = 0; i < 4; i++) {
  const blade = add(blades, new THREE.BoxGeometry(0.24, 1, 0.03), 0xb02a20);
  blade.geometry.translate(0.06, 0.62, 0);      // 軸から外へずらす
  blade.rotation.z = (i * Math.PI) / 2;
}

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  // 次の行を書き換える
  const delta = 0;
  blades.rotation.z -= 2 * delta;               // 1秒に2ラジアン
  renderer.render(scene, camera);
}
animate();`}
        answer={`const delta = clock.getDelta();`}
        keywords={["getDelta()"]}
        hints={["時間を測る道具は、すぐ上で作ったclockです。getDelta()は、前に呼んでから経過した秒数を返します"]}
      />

      <Quiz
        question="1秒に60回描く端末で、1枚ごとに0.01ラジアン足して回しています。同じコードを1秒に120回描く端末で動かすと、どうなりますか？"
        options={[
          { label: "同じ速さで回る" },
          { label: "2倍の速さで回る", correct: true },
          { label: "半分の速さで回る" },
          { label: "動きが止まる" },
        ]}
        explanation="1秒に足す回数が2倍になるので、回る角度も2倍です。経過した秒数を掛ければ、どちらの端末でも同じ速さになります。"
      />

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li>次の1枚を予約し、物を動かして、描く。この3つを繰り返す</li>
          <li>動かす量は「1秒にどれだけ」と決め、経過した秒数を掛ける</li>
          <li>往復する動きは<code>Math.sin</code>。掛ける数で、大きさと速さを決める</li>
          <li>点の位置を書き換えたら、<code>needsUpdate</code>で知らせる</li>
          <li>1枚で進める時間に上限を付け、動きを減らす設定にも応える</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
