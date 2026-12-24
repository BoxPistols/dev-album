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

const DEMO = seaDemo("sky");

export default function OceanSkyPage() {
  const [sun, setSun] = useState(12);
  const [haze, setHaze] = useState(1);
  const [cover, setCover] = useState(30);   // 0〜100。デモには0〜1に直して渡す
  const [again, setAgain] = useState(true);

  return (
    <PageLayout>
      <h1 className="mb-6">空と雲を計算で描く</h1>

      <WhyNowBox tags={["大気の散乱", "結果を画像に焼く", "ボリュームの雲", "レイマーチング"]}>
        <p>
          ここまでの空は、高さで色を混ぜた式でした。太陽の高さを変えると、昼の青も夕方の橙も、色を決め直すことになります。
          このページでは、太陽の光が空気の中で散らばる様子を計算し、太陽の高さを変えるだけで昼から夕方までの色が決まる空にします。続けて、雲を厚みのある立体として足します。
        </p>
      </WhyNowBox>

      <p className="text-muted-foreground mb-4 leading-relaxed">
        この編の後半では、
        <Link href="/threejs/ocean/finish" className="text-primary underline mx-1">細部と仕上げ</Link>
        までに作った海を、ゲームや映画で使われている方法へ1つずつ置き換えます。
        コードは「空」「雲」「波」のような部品に分かれていて、上から順につなぐと1本で動きます。部品は素のThree.jsで書いてあり、WebGL 2を使います。
      </p>
      <Demo
        title="太陽の高さと、もや・雲の量を変える"
        code={DEMO}
        height={440}
        params={{ sun, haze, cover: cover / 100, again }}
        controls={
          <>
            <ParameterSlider label="太陽の高さ" value={sun} min={1} max={60} step={1} unit="度" onChange={setSun} />
            <ParameterSlider label="もやの濃さ" value={haze} min={1} max={6} step={0.5} onChange={setHaze} />
            <ParameterSlider label="雲の量" value={cover} min={0} max={100} step={5} onChange={setCover} />
            <Toggle label="何度も散ってから届く光" value={again} onChange={setAgain} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「太陽の高さ」を40度から2度まで下げていくと、空の色・雲の色・水面の色が一緒に変わります。太陽の高さごとに色を選んでいるのではなく、どれも同じ計算から出てきます。
        「もやの濃さ」を上げると、太陽の周りが白く広がります。ドラッグするか、Tabキーで絵を選んで矢印キーを押すと、見回せます。止めたいときは、右上の「止める」を使ってください。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">空の色は、散った光の色</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        太陽の光は、空気の中を進むうちに少しずつ別の向きへ散り、その分だけまっすぐ進む光は減ります。空の色を決めるのは、次の3つです。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">空気に含まれるもの</th><th className="p-2 text-left">光への働き</th><th className="p-2 text-left">見え方</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">空気の分子（レイリー散乱）</td><td className="p-2">青い光ほど強く、いろいろな向きへ散らす</td><td className="p-2">昼の空の青。光が長い距離を通る夕方は、青、続いて緑が失われて、橙や赤が残る</td></tr>
            <tr className="border-t border-border"><td className="p-2">ちりや水滴（ミー散乱）</td><td className="p-2">色によらず、光の進む向きの近くへ散らす</td><td className="p-2">太陽の周りの白っぽい明るさ、遠くのかすみ</td></tr>
            <tr className="border-t border-border"><td className="p-2">オゾン</td><td className="p-2">散らさずに吸う。緑から赤の光を多く吸う</td><td className="p-2">日の入り前後の、頭の上の深い青</td></tr>
          </tbody>
        </table>
      </div>
      <CodeBlock language="glsl" title="高さh（km）の空気が、光を散らす量と失わせる量" code={excerpt(SEA.sky, "void medium(", "  }")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3つの数は、赤・緑・青の順です。<code>rayleigh</code>では、青（33.1）が赤（5.802）の約6倍強く散ります。<code>exp(-h / 8.0)</code>は、高いほど空気が薄くなる割合です。
        まっすぐ進んで残る光の割合は、失わせる量<code>extinction</code>を道のりに沿って足し、<code>exp(-合計)</code>で求めます。
      </p>

      <InfoBox type="info" title="係数は標準的な大気の値、実際の空はその日の空気で変わる">
        <p>
          計算に使う係数は、標準的な大気を表す値です。実際の空では、水蒸気やちりの量が日によって変わるので、同じ太陽の高さでも色が違います。
          このデモでは「もやの濃さ」が、その日の空気の違いを受け持ちます。写真に合わせたいときは、係数ではなくもやの濃さから動かします。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">重い計算は、小さな画像に焼いておく</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        空の1画素の色を求めるには、視線に沿って何十回も刻み、そのたびに「ここまで太陽の光がどれだけ残っているか」を、太陽の方向へ刻んで求める必要があります。
        刻みの中に刻みが入るので、そのまま全画素で計算すると重くなります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「残っている光」は、その場所の高度と太陽の高さだけで決まります。2つの数で決まる値なら、横と縦に割り当てて1枚の画像にしておき、使うときは引くだけで済みます。
        このデモは、次の3枚を順に作ります。Sébastien Hillaireが2020年に発表した方法をもとにした組み立てで、論文にある4枚目（視点から見える範囲のかすみを入れる3Dの表）は、距離だけで決まる式に置き換えています。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">画像</th><th className="p-2 text-left">大きさ</th><th className="p-2 text-left">横と縦</th><th className="p-2 text-left">作り直すとき</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">太陽から残って届く光</td><td className="p-2">256×64</td><td className="p-2">太陽の高さ、高度</td><td className="p-2">もやを変えたとき</td></tr>
            <tr className="border-t border-border"><td className="p-2">2回以上散ってから届く光</td><td className="p-2">32×32</td><td className="p-2">太陽の高さ、高度</td><td className="p-2">もやを変えたとき</td></tr>
            <tr className="border-t border-border"><td className="p-2">雲の無い空の色</td><td className="p-2">256×128</td><td className="p-2">方位、仰角</td><td className="p-2">太陽かもやを変えたとき</td></tr>
          </tbody>
        </table>
      </div>
      <CodeBlock language="glsl" title="視線に沿って、こちらへ散ってきた光を足す" code={excerpt(SEA.sky, "for (int i = 0; i < 40; i++) {", "T *= pass;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>sunLight</code>が1枚目、<code>multi</code>が2枚目の画像から引いた値です。<code>phaseR</code>と<code>phaseM</code>は、散った光のうちカメラの方へ向かう割合で、太陽と視線のなす角で決まります。<code>T</code>は、カメラからその場所までの間に残る光の割合で、遠くで散った光ほど小さくなって届きます。
        デモの「何度も散ってから届く光」をオフにすると、1回だけ散った光の空になります。太陽が低いときに見比べると、上空の青みが抜けて灰色がかり、水平線の近くも濁った黄色に変わります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3枚目の画像の縦は、仰角をそのまま割り当てず、平方根を取って詰めています。色が大きく変わる地平線の近くに、多くの画素を割り当てるためです。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">雲は、濃さのある空気として描く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        雲は、小さな水滴が浮かぶ空気です。三角形で形を作らず、視線に沿って少しずつ進みながら、その場所の雲の濃さを調べて光を足していきます。この進め方をレイマーチングと呼びます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        濃さは、2段階で決めます。最初に、一辺48kmの空に大・中・小の積雲を並べた地図を、1枚の画像に作っておきます。1つの雲は、高さの違う楕円形のふくらみを6つ集めたものです。
        地図には、その場所から雲の外形までの距離が入っています。次に、3Dのノイズで外形を出し入れして、カリフラワーのような丸いふくらみを付けます。
        ノイズで雲の表面を作る考え方は、Andrew SchneiderとNathan Vosが2015年にゲームのために発表した方法にならっています。ここで使うのは、64×64×64の3Dのノイズ1枚です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        外形までの距離が分かると、雲の無い所を一気に飛ばせます。
      </p>
      <CodeBlock language="glsl" title="雲の無い所は大きく進み、表面は半分ずつ戻って見つける" code={excerpt(SEA.clouds, "// 雲から離れている間は、外形までの距離だけ", "inside = true; t = inner") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>t</code>は進んだ距離（km）、<code>hull</code>は外形までの距離（中が正）、<code>den</code>は雲の濃さです。表面を通り過ぎたら、通り過ぎた分を半分にする計算を4回繰り返して、境目の位置を詰めます。
        同じ細かさで全部を刻むより少ない回数で、輪郭のはっきりした雲になります。
      </p>
      <CodeBlock language="glsl" title="太陽の方へ進んで、影と明るさを求める" code={excerpt(SEA.clouds, "float depth = 0.0, ls = 0.026", "a *= 0.66; b *= 0.34;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        1つ目の<code>for</code>は、太陽の方へ歩幅を広げながら7歩進み、間にある雲の量を測ります。これが雲の中の影になります。遠い4歩は細かい形を調べず、歩幅の分だけぼかした外形で済ませます。
        2つ目の<code>for</code>は、雲の中で何度も散る光の近似です。影を薄くした光を重ねるだけですが、これを省くと厚い所に光が届かず、晴れた日の雲が雨雲のような暗い灰色になります。
        映画の制作のために発表された近似で、0.66や0.34といった値は、この場面に合わせて選んだものです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        手前の雲で光の7割以上がさえぎられたら、その奥では太陽の方へ進む計算を省き、手前で求めた明るさを使い回します。奥の明るさの差は、ほとんど目に届かないためです。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">1フレームで描ききらない</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        雲の計算は、この編でいちばん重い処理です。画面に直接描かず、地平線から上の空全体を横長の1枚の画像に描いておき、背景と海の映り込みの両方でその画像を引きます。
        画像は64の区画に分け、1フレームに1区画だけを描き直します。1秒に60回描く端末なら、約1.1秒で1周します。雲はゆっくり動くので、この遅れは目立ちません。
      </p>
      <CodeBlock language="js" title="1フレームに1区画だけを描き直す" code={excerpt(SEA.clouds, "cloudUniforms.uJitter.value =", "return;")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        雲のシェーダーは、視線を刻み始める位置を画素ごとにずらしています。どの画素も同じ位置から刻むと、雲に等高線のような段が見えるためで、ずらすと段がざらつきに変わります。
        <code>uJitter</code>は、そのずれを描き直すたびに変える値です。毎回違うざらつきになるので、前の絵に35％ずつ混ぜると、ざらつきがならされます。
        1枚を時間をかけて仕上げるこの考え方は、影や映り込みなど、重い計算を画面に出す場面で広く使われています。
      </p>
      <InfoBox type="info" title="太陽を動かしている間は、粗い絵を使う">
        <p>
          太陽の高さや雲の量を変えたときに区画を順に待つと、空の色が場所によって食い違います。毎回全体を細かく描き直すと、今度は操作が重くなります。
          そこで、縦横が4分の1の粗い絵を先に描いて全体を置き換え、操作が終わってから1区画ずつ細かくします。動かしている間は雲が少しぼやけ、手を離すと約1秒ではっきりします。
        </p>
      </InfoBox>

      <div className="mt-8">
        <CodingChallenge
          title="夕日が赤くなる計算を入れる"
          description="左端は真上の太陽、右端は地平線の太陽です。depthは、空気を通り抜ける間に赤・緑・青の光が失われる量です。残る光の割合をexpで求めて、右へ行くほど赤くなる帯にしてください。"
          preview
          edits={["light = vec3(1.0);"]}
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
      float height = radians((1.0 - vUv.x) * 90.0);          // 太陽の高さ
      float path = 1.0 / max(sin(height), 0.026);            // 通り抜ける空気の量（真上を1とする。地平線では約38倍）
      vec3 depth = vec3(0.046, 0.108, 0.265) * path;         // 赤・緑・青が失われる量
      vec3 light = vec3(1.0);
      light = vec3(1.0);   // 残る光の割合に書き換える
      gl_FragColor = vec4(pow(light, vec3(1.0 / 2.2)), 1.0);
    }\`,
});
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
renderer.render(scene, camera);`}
          answer={`light = exp(-depth);`}
          keywords={["exp(-depth)"]}
          hints={["失われる量がdなら、残る割合はexp(-d)。青は失われる量が大きいので、先に消えます"]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="大気の散乱で夕方の空を計算したら、太陽の近くは橙色になりましたが、上空が青くならず、灰色に沈みました。最初に疑うのはどれでしょうか？"
          options={[
            { label: "もやの濃さが足りない" },
            { label: "2回以上散ってから届く光を足していない", correct: true },
            { label: "空の画像の解像度が足りない" },
          ]}
          explanation="太陽が低いと、まっすぐ届く光は長い空気を通って弱くなり、何度も散ってから届く光の割合が増えます。1回だけの散乱で止めると、この分が抜けて、空の青みと明るさが足りなくなります。"
        />
      </div>
    </PageLayout>
  );
}
