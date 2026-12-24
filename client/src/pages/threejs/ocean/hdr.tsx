import { useState } from "react";
import { Link } from "wouter";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import CodingChallenge from "@/components/CodingChallenge";
import Quiz from "@/components/Quiz";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import Demo, { Toggle } from "@/features/threejs/Demo";
import { excerpt } from "@/features/threejs/excerpt";
import { SEA, seaDemo } from "@/features/threejs/sea";

const DEMO = seaDemo("hdr");

const ADDONS = `import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

renderer.toneMapping = THREE.AgXToneMapping;            // OutputPassが、この設定を読んで変換する
const size = renderer.getDrawingBufferSize(new THREE.Vector2());
const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, target);   // 渡さないと、samplesの無い画像が作られる
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(size, 0.15, 0.6, 1.0));   // 強さ、広がり、にじませ始める明るさ
composer.addPass(new OutputPass());                      // トーンマッピングとsRGBへの変換は、最後に1回
const { x, y } = renderer.getSize(new THREE.Vector2());
composer.setSize(x, y);                                  // 渡した画像の大きさに画素の比がもう一度掛かるので、合わせ直す
renderer.setAnimationLoop(() => composer.render());      // renderer.render()の代わりに呼ぶ`;

export default function OceanHdrPage() {
  const [sun, setSun] = useState(5);
  const [ev, setEv] = useState(0);
  const [tone, setTone] = useState(true);
  const [bloom, setBloom] = useState(true);
  const [auto, setAuto] = useState(true);

  return (
    <PageLayout>
      <h1 className="mb-6">HDRと後処理</h1>

      <WhyNowBox tags={["HDR", "トーンマッピング", "自動露出", "ブルーム"]}>
        <p>
          空も海も計算で描けるようになると、明るさの幅が画面に収まらなくなります。日陰の波と比べると、海に映った太陽の反射は1,000倍以上、太陽そのものは10万倍以上も明るいからです。
          このページでは、明るさを切り捨てずに描いておき、カメラと同じ手順で画面の色に直します。海に限らず、実写らしい3Dの絵作りの仕上げに共通する工程です。
        </p>
      </WhyNowBox>

      <Demo
        title="仕上げの処理を、1つずつ外してみる"
        code={DEMO}
        height={440}
        params={{ sun, ev, tone, bloom, auto }}
        controls={
          <>
            <div className="flex flex-wrap gap-2">
              <Toggle label="明るさの変換（AgX）" value={tone} onChange={setTone} />
              <Toggle label="にじみ" value={bloom} onChange={setBloom} />
              <Toggle label="自動露出" value={auto} onChange={setAuto} />
            </div>
            <ParameterSlider label="太陽の高さ" value={sun} min={1} max={60} step={1} unit="度" onChange={setSun} />
            <ParameterSlider label="露出の補正" value={ev} min={-3} max={3} step={0.5} unit="段" onChange={setEv} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「明るさの変換」をオフにすると、太陽の近くの空が黄色く濁り、反射の縁に不自然な色の帯が出ます。
        「にじみ」をオフにすると、反射の輪郭が切り抜いたようにくっきりして、まぶしさが消えます。太陽を高くしてから「自動露出」をオフにすると、空と海が白っぽくなります。
        「露出の補正」は、画面の色に直す前の明るさを、1段上げるごとに2倍に、1段下げるごとに半分にします。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        描いた後の画像に手を加えるこの工程を、後処理（ポストプロセシング）と呼びます。部品を使ったにじみの足し方は、
        <Link href="/threejs/applied/post-processing" className="text-primary underline mx-1">ポストプロセシング入門</Link>
        で扱っています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">1を超える明るさを、捨てずに持つ</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        画面に出せる明るさは、0から1までです。計算した明るさをそのまま画面に描くと、1を超えた分は1に切り捨てられます。
        このデモの最初の場面を640×320の大きさで描き、画面の色に直す前の明るさを測ると、次のようになりました。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">場所</th><th className="p-2 text-left">明るさ（実測）</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">暗い波（暗い方から5％の画素）</td><td className="p-2">約0.03</td></tr>
            <tr className="border-t border-border"><td className="p-2">全体の真ん中の明るさ</td><td className="p-2">約0.3</td></tr>
            <tr className="border-t border-border"><td className="p-2">明るい方から1％の画素（太陽の反射）</td><td className="p-2">約30</td></tr>
            <tr className="border-t border-border"><td className="p-2">いちばん明るい画素</td><td className="p-2">約6,000</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        1を超える画素は約15％あり、この幅を残したまま描くために、小数を入れられる画像を下描きに使います。この幅の広い明るさをHDR（ハイダイナミックレンジ）と呼びます。
      </p>
      <CodeBlock language="js" title="下描き用の画像" code={excerpt(SEA.stage, "const hdrTarget =", "});") + "\n\n" + excerpt(SEA.stage, "const hdr = hdrTarget(1, 1")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        最初は1×1で作り、画面の大きさが決まってから<code>setSize</code>で広げています。
      </p>
      <InfoBox type="warning" title="画像に描くと、antialiasの設定は効かない">
        <p>
          <code>{"new THREE.WebGLRenderer({ antialias: true })"}</code>が輪郭をなめらかにするのは、画面へ直接描いたときだけです。下描きの画像に描くときは、画像の側に<code>samples: 4</code>を指定します。
          後処理を入れたとたんに輪郭がギザギザになったら、最初にここを確かめます。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">自動露出で、見る場所の明るさに合わせる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        暗い部屋から外に出ると一瞬まぶしく、やがて慣れます。カメラも、写す場所の明るさに合わせて取り込む光の量を変えます。
        これを再現するには、下描きを64分の1まで縮めた画像で平均の明るさを測り、それに合わせた倍率を全体に掛けます。
      </p>
      <CodeBlock language="glsl" title="縮めた画像の64か所から、平均の明るさを求める" code={excerpt(SEA.stage, "for (int i = 0; i < 64; i++) {", "o = vec4(mix(1.0, pow(0.36")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        平均は、明るさの対数（<code>log2</code>）で取ります。そのまま平均すると、数千の明るさを持つ太陽や、数十から数百の明るさを持つ反射に値が引っ張られるためです。写真のトーンマッピングでも使われてきた測り方です。
        目標の明るさの0.36と0.8乗は、この場面に合わせて選んだ値です。0.8乗にすると、明るい場面は少し明るく、暗い場面は少し暗く残ります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        求めた倍率は、前のフレームの値に少しずつ混ぜます。視点を動かしたときに、明るさがゆっくり追いつくのはこのためです。
        最初の向きで測ると、太陽の高さが5度のときの倍率は0.5台、1度まで沈むと約1.5でした。波が動くので、同じ場面でも1割ほど上下します。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">にじみ（ブルーム）は、強い光の回り込み</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        強い光は、目やレンズの中でわずかに散り、周りに広がって見えます。画面は太陽ほど明るくならないので、この広がりを描くことで、まぶしさを伝えます。
        作り方は、下描きを半分の大きさに縮める処理を6回繰り返し、今度は広げながら混ぜ戻すだけです。小さく縮めた画像ほど、遠くまで広がる光を受け持ちます。
      </p>
      <CodeBlock language="glsl" title="4点を平均するときに、飛び抜けて明るい点の重みを下げる" code={excerpt(SEA.stage, "// 4点を平均するときに", "  }")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この重みが無いと、波のきらめきが1画素だけ現れて消えるたびに、にじみ全体が点滅します。明るさ300の点を散らした画像を1画素ずらして比べると、にじみの最大の変化は7.72から0.25に減りました。
        重みは、平均を取る前の1点ずつに掛けます。平均した後の値に掛けると、どの組にも同じ明るい点が混ざっていて重みがそろい、効き目が無くなります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        できた画像は、元の絵に5％だけ混ぜます。「明るさが1を超えた所だけにじませる」という切り分けはしていません。切り分けると、しきい値の前後で急に光り始めるためです。HDRのまま混ぜれば、5％でも、明るい所だけが目立ってにじみます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">最後に、画面の色へ直す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        残った幅を0から1に収めるのが、トーンマッピングです。
        <Link href="/threejs/ocean/color" className="text-primary underline mx-1">海の色・空・泡</Link>
        のページでは<code>tonemapping_fragment</code>の1行に任せました。あの1行が効くのは画面へ直接描くときだけなので、下描きを使う場合は最後の処理の中で自分で行います。
      </p>
      <CodeBlock language="glsl" title="仕上げの順番" code={excerpt(SEA.stage, "vec3 c = mix(texture(tHdr, vUv).rgb", "o = vec4(c + dither / 255.0, 1.0);")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        順番に意味があります。にじみと露出は光の足し算と掛け算なので、sRGBに直す前に行います。続けて<code>agx</code>で0から1に収め、<code>toSrgb</code>で画面の色に直します。
        AgXは、明るい所ほど色が白へ抜けていく変換です。赤・緑・青を別々に切り捨てると、夕日の橙は赤だけが先に上限に着き、黄色に変わります。デモで見た濁りの正体がこれです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>agx</code>は、Troy Sobotkaが公開した変換を、Benjamin Wrenschが短い式で近似したものです。Three.jsにも<code>THREE.AgXToneMapping</code>として入っています。
        そちらは同じ曲線をより広い範囲の色で計算するので、灰色は同じ値になり、鮮やかな赤や青の出方が少し違います。このデモでは、さらに締まり（1.18）と鮮やかさ（1.2）を足しています。標準はどちらも1です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        最後の<code>dither</code>は、画素ごとに1段の半分までの小さなずれを足す処理です。画面の色は1つの成分が256段しかなく、夕空のようなゆるやかな変化では、段の境目が線になって見えます。
        ずれを足すと、上の段と下の段の画素が混ざる割合で間の明るさが表され、線が見えにくくなります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">自分のプロジェクトでは、部品を使う</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        下描き・にじみ・最後の変換は、Three.jsのaddonsにそろっています。次の並びで、この3つがひととおり入ります。
      </p>
      <CodeBlock language="js" title="addonsで組む場合" code={ADDONS} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>UnrealBloomPass</code>は、にじみを元の絵に足す方式です。画面全体の光をにじませて足すと絵が明るくなりすぎるので、見本では最後の値を1.0にして、1を超えた所だけをにじませています。このページのデモは、にじみを5％だけ混ぜる方式なので、この切り分けを使いません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        自動露出のパスは、いまのaddons（three@0.187で確認）には入っていません。必要なら、このページの処理を1つのパスとして足します。React Three Fiberでは<code>@react-three/postprocessing</code>が同じ役割を持ちます。
      </p>

      <div className="mt-8">
        <CodingChallenge
          title="明るい所の色を残す"
          description="左から右へ、明るさが0から8まで上がる帯です。いまは1を超えた所が切り捨てられ、どの色も途中から変化しなくなっています。いちばん単純なトーンマッピング（色を「1＋色」で割る）に書き換えて、右端まで変化が続くようにしてください。"
          preview
          edits={["mapped = min(c, 1.0);"]}
          initialCode={`const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
const mat = new THREE.ShaderMaterial({
  vertexShader: \`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }\`,
  fragmentShader: \`
    varying vec2 vUv;
    void main() {
      vec3 base = vUv.y > 0.66 ? vec3(1.0, 0.45, 0.15) : vUv.y > 0.33 ? vec3(0.2, 0.6, 1.0) : vec3(1.0);
      vec3 c = base * vUv.x * 8.0;              // 明るさは0から8まで
      vec3 mapped = c;
      mapped = min(c, 1.0);   // 1を超えた分を切り捨てている
      gl_FragColor = vec4(pow(mapped, vec3(1.0 / 2.2)), 1.0);
    }\`,
});
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
renderer.render(scene, camera);`}
          answer={`mapped = c / (1.0 + c);`}
          keywords={["c / (1.0 + c)"]}
          hints={["cを(1.0 + c)で割ると、cがどれだけ大きくても1を超えません。暗い所ではほぼ元のまま残ります"]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="画面へ直接描いていた場面に、EffectComposerで後処理を足しました。antialiasはtrueのままなのに、船の輪郭がギザギザになりました。どうすればよいでしょうか？"
          options={[
            { label: "にじみを強くして、輪郭をぼかす" },
            { label: "描画先の画像にsamplesを指定する", correct: true },
            { label: "トーンマッピングをAgXに変える" },
          ]}
          explanation="antialiasが効くのは、画面へ直接描くときだけです。後処理を使うと画像へ描くことになるので、その画像のsamplesで、1画素を何点で調べるかを指定します。"
        />
      </div>
    </PageLayout>
  );
}
