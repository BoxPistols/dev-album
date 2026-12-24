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

const DEMO = seaDemo("surface");

export default function OceanSurfacePage() {
  const [sun, setSun] = useState(15);
  const [wind, setWind] = useState(13);
  const [sky, setSky] = useState(true);
  const [rough, setRough] = useState(true);
  const [glint, setGlint] = useState(true);
  const [through, setThrough] = useState(true);
  const [foam, setFoam] = useState(true);

  return (
    <PageLayout>
      <h1 className="mb-6">海面の光</h1>

      <WhyNowBox tags={["傾きのばらつき", "太陽の反射", "波を透ける光", "泡の模様"]}>
        <p>
          <Link href="/threejs/ocean/fft" className="text-primary underline mx-1">風から波を作る（FFT）</Link>
          で形ができました。ここからは光です。海の色は1つの式では決まらず、性質の違う光がいくつも重なっています。
          このページでは、その光を1つずつ外したり戻したりしながら、それぞれが何を受け持っているかを確かめます。
        </p>
      </WhyNowBox>

      <Demo
        title="海面の光を、1つずつ外してみる"
        code={DEMO}
        height={440}
        params={{ sun, wind, sky, rough, glint, through, foam }}
        controls={
          <>
            <div className="flex flex-wrap gap-2">
              <Toggle label="空の映り込み" value={sky} onChange={setSky} />
              <Toggle label="細かい波のばらつき" value={rough} onChange={setRough} />
              <Toggle label="太陽の反射" value={glint} onChange={setGlint} />
              <Toggle label="波を透ける光" value={through} onChange={setThrough} />
              <Toggle label="泡" value={foam} onChange={setFoam} />
            </div>
            <ParameterSlider label="太陽の高さ" value={sun} min={2} max={60} step={1} unit="度" onChange={setSun} />
            <ParameterSlider label="風速" value={wind} min={2} max={18} step={1} unit="m/s" onChange={setWind} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        最初に「空の映り込み」をオフにしてください。太陽の反射と泡を残して、海がほとんど黒くなります。海の青さの大部分は、水の色ではなく、映った空の色です。
        映り込みの計算（反射の向きとフレネル）は、
        <Link href="/threejs/ocean/color" className="text-primary underline mx-1">海の色・空・泡</Link>
        のページと同じ考え方です。このページでは、残りの4つを順に見ていきます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">画素より細かい波を、ばらつきとして残す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        遠くの海では、画面の1画素の中に何百もの波が入ります。1画素につき1か所だけ波の傾きを調べると、どの波に当たるかがフレームごとに変わり、ちらつきます。
        縮小した画像（ミップマップ）を使えば、画素の中の傾きは平均されます。ただし平均すると、今度は波が消えて、鏡のように平らな海になります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        そこで、傾きと一緒に「傾きの2乗」も画像に入れておきます。どちらも平均してから「2乗の平均から、平均の2乗を引く」と、画素の中で傾きがどれだけばらついていたか（分散）が求まります。
        2乗の平均も画像に持たせる考え方は、2010年にLEAN mappingという名前で発表されたものです。ここでは、xとzそれぞれの分散だけを使う形に簡略化しています。
      </p>
      <CodeBlock language="glsl" title="3枚の画像から、傾きの平均とばらつきを求める" code={excerpt(SEA.water, "vec4 s0 = texture(tSlope0", "var = var * uRough + 0.0009;")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ばらつきが大きい画素では、映り込む空をぼかし、太陽の反射を広げます。近くで見える細かい波は形として、遠くで見えなくなった波はばらつきとして、同じ量の光を返し続けるわけです。
        デモで「細かい波のばらつき」をオフにすると、反射の帯が細くなり、遠くに横じまが現れます。続けて描いた2枚で遠くの海の明るさの差を測ると、オフのときは約1.5倍になりました（最初の場面で測った値です）。これがちらつきの正体です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        空をどれだけぼかすかは、空の画像の作りにも左右されます。この画像は、地平線の近くほど縦に細かく描いてあります。横の細かさだけを見てぼかす量を決めると、地平線に近い空では縦のぼかしが足りず、手前の海に点々が散ります。
        部品では、反射した先の高さから縦の細かさを求め、その分だけ余計にぼかしています。
      </p>
      <InfoBox type="info" title="式では水平線の反射が100％、実際の海は水平線でも空より暗い">
        <p>
          水面に対して浅い角度で見るほど反射は強くなり、式の上では水平線で100％になります。実際の海を見ると、水平線の近くでも空より暗く見えます。
          理由は、波の斜面のうち目に入るのが、こちらを向いた斜面ばかりだからです。その斜面は、水平な水面より高い所の空を映し、反射も100％より弱くなります。
          部品の中の「平均の傾きを手前へ寄せる」という行が、この補正です。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">太陽の反射は、傾きの割合で決まる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        海の上の光の帯は、1つの太陽が、無数の波の斜面に別々に映ったものです。ある画素で太陽が見えるには、斜面がちょうどよい角度を向いている必要があります。
        その角度を持つ斜面がどれくらいの割合であるかが分かれば、帯の明るさが決まります。
      </p>
      <CodeBlock language="glsl" title="太陽を映す傾きを求め、その割合から明るさを出す" code={excerpt(SEA.water, "vec3 h = normalize(uSun + v);", "float glint =")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>h</code>は、太陽の方向と視線のちょうど真ん中の向きです。面がこの向きを向いていれば、太陽が目に届きます。<code>z</code>は、それに必要な傾きと、画素の平均の傾きとの差です。
        海面の傾きは、平均の近くに多く、離れるほど少ない山の形（正規分布）でよく近似できます。<code>D</code>は、その山の高さを読んでいます。
        1954年には、太陽のきらめきを撮った写真から海面の粗さを測る研究（CoxとMunk）が発表されていて、いまも海の描画の土台になっています。
        <code>ls</code>と<code>lv</code>は、手前の波に隠れて光が届かない分を差し引く値です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「風速」を2m/sまで下げると傾きのばらつきが小さくなり、反射の帯が細くまとまります。風が強いほど帯は広がり、1点あたりの明るさは下がります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">薄い峰は、光が透ける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        太陽に向かって海を見ると、盛り上がった波の上の方が緑がかって光ります。波の裏から入った光が、水の中で散ってこちら側へ抜けてくるためです。
        水の中を通る間に赤い光が吸われるので、残った緑から青の色になります。
      </p>
      <CodeBlock language="glsl" title="高い所ほど、太陽に向かって見るほど、明るくする" code={excerpt(SEA.water, "float lift = clamp(", "float through =")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水の中の光を正確に追うのではなく、条件を3つ掛け合わせた近似です。波の高い所か（<code>lift</code>）、太陽に向かって見ているか、太陽と反対側の斜面か。
        どれか1つでも外れると消えるので、昼に太陽を背にして見る海では、この光は現れません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        デモでは、「空の映り込み」と「泡」をオフにしてから「波を透ける光」を切り替えると分かりやすくなります。太陽の側にある波の上の方で、緑の光が付いたり消えたりします。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">泡は、量と同じ割合の面積を塗る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        FFTのページで求めた泡の量を、そのまま白さとして重ねると、ぼんやりした白い染みになります。実際の泡は、白い所と水の見える所に分かれています。砕けた直後は面で、時間がたつと網目になり、細く切れて消えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        そこで、泡の量を「白く塗る面積の割合」と読み替えます。最初に、量を求めます。
      </p>
      <CodeBlock language="glsl" title="泡の量（0〜1）を求める" code={excerpt(SEA.water, "float old = texture(tDisp0", "float amount = clamp(")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>old</code>は大きな波の泡、<code>fresh</code>は中くらいの波の泡のうち、波の高い所にある分です。<code>extraFoam</code>は船などが足す泡で、このデモでは0です。
        <code>tFoam</code>は、あらかじめ作った泡の模様の画像です。風下の向きへ引き伸ばした大きな模様（<code>big</code>）と、引き伸ばさない小さな模様（<code>small</code>）を重ねて使います。
        <code>streak</code>は、強い風で風下へ伸びる泡の筋です。風力階級の説明でも、風力7（約14m/s）から、砕けた波の泡が筋になって吹き流されるとされています。風速を18m/sまで上げると見えてきます。
      </p>
      <CodeBlock language="glsl" title="模様の濃い所から順に、量の分だけ塗る" code={excerpt(SEA.water, "// 模様の濃い所から順に", "float foam = mix(near")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>grain</code>は模様の濃さ、<code>cut</code>はそれを切り取る高さです。模様の濃さがどう散らばっているかを先に数えておき、量が0.3なら上から約3割の画素が残る高さになるように、<code>cut</code>の式を決めました。
        量が多い所では一面が白くなり、少ない所では模様のいちばん濃い所だけがちぎれて残ります。色を混ぜるのではなく、模様を切り取る高さを動かすのが要点です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        遠くでは、模様が画素より細かくなります。<code>foot</code>は1画素が覆う海面の長さ（m）で、0.4mから4mまでの間で、模様から<code>amount</code>だけの塗り方へ少しずつ入れ替えます。量は面積の割合なので、模様が見えなくなっても、画素の平均の白さは大きく変わりません。
      </p>

      <div className="mt-8">
        <CodingChallenge
          title="平均とばらつきを取り出す"
          description="左半分は細かく波打つ傾き、右半分はどこも同じ傾き（0.5）です。mには「傾きの平均（m.x）」と「傾きの2乗の平均（m.y）」が入っています。2つの値から分散を求めて、波打っている側だけが明るくなるようにしてください。"
          preview
          edits={["variance = 0.0;"]}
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
    // 左半分：波打つ傾き。右半分：一定の傾き0.5
    float slope(float x) { return x < 0.5 ? 0.5 + 0.5 * sin(x * 400.0) : 0.5; }
    void main() {
      vec2 m = vec2(0.0);
      for (int i = 0; i < 32; i++) {                       // 周りの32か所を平均する
        float s = slope(vUv.x + (float(i) - 15.5) * 0.001);
        m += vec2(s, s * s) / 32.0;
      }
      float variance = 0.0;
      variance = 0.0;   // 分散を求める式に書き換える
      gl_FragColor = vec4(vec3(variance * 6.0), 1.0);
    }\`,
});
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
renderer.render(scene, camera);`}
          answer={`variance = m.y - m.x * m.x;`}
          keywords={["m.y - m.x * m.x"]}
          hints={["分散は「2乗の平均」から「平均の2乗」を引いた値です。m.yが2乗の平均、m.x * m.xが平均の2乗です"]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="遠くの海がちらつくので、傾きの画像にミップマップを付けました。ちらつきは収まりましたが、遠くの海が鏡のように平らになり、太陽の反射も細くなりました。次に足すのはどれでしょうか？"
          options={[
            { label: "傾きの画像の解像度を上げる" },
            { label: "平均で失われた傾きのばらつきを求め、映り込みと反射を広げる", correct: true },
            { label: "太陽の明るさを上げる" },
          ]}
          explanation="ミップマップは、傾きを平均して波を消します。消えた分を「2乗の平均から平均の2乗を引いた値」として取り出し、映り込みのぼけと太陽の反射の広がりに使うと、遠くでも波のある海に見えます。"
        />
      </div>
    </PageLayout>
  );
}
