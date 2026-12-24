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

const DEMO = seaDemo("fft");

export default function OceanFftPage() {
  const [wind, setWind] = useState(9);
  const [fetch, setFetch] = useState(90);
  const [swell, setSwell] = useState(1.6);
  const [chop, setChop] = useState(true);
  const [one, setOne] = useState(false);
  const [inset, setInset] = useState(true);

  return (
    <PageLayout>
      <h1 className="mb-6">風から波を作る（FFT）</h1>

      <WhyNowBox tags={["波のスペクトル", "逆FFT", "繰り返しを隠す", "泡の判定"]}>
        <p>
          <Link href="/threejs/ocean/gerstner" className="text-primary underline mx-1">Gerstner波</Link>
          の海は、16本の波の長さと向きを、手と簡単な式で決めました。実際の海面には、長さも向きも違う波が数えきれないほど重なっています。
          このページでは、風速から数万本の波の強さを決め、逆FFT（逆高速フーリエ変換）という計算でまとめて足します。映画やゲームの海で、広く使われている方法です。
        </p>
      </WhyNowBox>

      <Demo
        title="風と、足す波を変える"
        code={DEMO}
        height={440}
        params={{ wind, fetch, swell, chop, one, inset }}
        controls={
          <>
            <ParameterSlider label="風速" value={wind} min={2} max={18} step={1} unit="m/s" onChange={setWind} />
            <ParameterSlider label="風が吹き渡る距離" value={fetch} min={10} max={300} step={10} unit="km" onChange={setFetch} />
            <ParameterSlider label="うねりの高さ" value={swell} min={0} max={3} step={0.2} unit="m" onChange={setSwell} />
            <div className="flex flex-wrap gap-2">
              <Toggle label="頂点を横にも動かす" value={chop} onChange={setChop} />
              <Toggle label="大きい波だけ" value={one} onChange={setOne} />
              <Toggle label="計算の途中を表示" value={inset} onChange={setInset} />
            </div>
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「風速」を上げると、波が高く、長くなり、峰に泡が出ます。左下の3枚は計算の途中の画像で、左から、波の強さ・高さ・泡です。
        風速を2m/s、うねりを3mにすると、1枚目の明るい所が中心の近くにまとまり、2枚目に向きのそろった長い波だけが残ります。
        ドラッグで見回せます。絵を1回クリックしてからホイールを回すか、2本の指を広げると近づきます。
        キーボードでは、Tabキーで絵を選び、矢印キーで見回し、＋と－のキーで近づいたり離れたりします。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">風から、波ごとの強さを決める</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        風が作る波には、決まった偏りがあります。いちばん強い長さの波があり、それより長い波は急に弱く、短い波はなだらかに弱くなります。
        この「波の細かさごとの強さ」の分布を、波のスペクトルと呼びます。デモで使うのは、1968〜69年の北海での観測から作られ、1973年に発表されたJONSWAPスペクトルです。
      </p>
      <CodeBlock language="js" title="風速・距離・波の揺れの速さから、強さを返す" code={excerpt(SEA.waves, "function jonswap(", "return { power, peakW }") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>w</code>は波の揺れの速さ（角周波数）で、長い波ほど小さくなります。<code>peakW</code>が、いちばん強い波の揺れの速さです。
        風が強いほど、また吹き渡る距離が長いほど小さくなるので、波は長く育ちます。このデモの海は、「うねりの高さ」を0mにすると、次のようになります。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">風速（90km吹き渡ったとき）</th><th className="p-2 text-left">いちばん強い波の長さ</th><th className="p-2 text-left">デモの海の波の高さ（高い方から3分の1の平均）</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">5m/s</td><td className="p-2">約27m</td><td className="p-2">約0.9m</td></tr>
            <tr className="border-t border-border"><td className="p-2">9m/s</td><td className="p-2">約53m</td><td className="p-2">約1.8m</td></tr>
            <tr className="border-t border-border"><td className="p-2">15m/s</td><td className="p-2">約74m</td><td className="p-2">約2.9m</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        弱い風の波は途中で育ちきり、それ以上長く吹き渡っても大きくなりません。5m/sでは約58kmがその境目で、デモでも距離をそこで打ち切っています。
        波の高さは、式の強さをすべて足し合わせ、その平方根を4倍して求めた値で、高い方から3分の1の波の平均とほぼ同じになります。風速と距離から実際の波の高さを見積もるときは、観測から作られた別の式も使われ、9m/sなら約1.4mと、デモより低めになります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この強さに乱数を掛けて、波ごとの振幅と、揺れの始まりの位置（位相）を決めます。乱数の種を固定しているので、ページを開き直しても同じ海になります。
        「うねり」は、遠くの嵐から届く、向きのそろった長い波です。いま吹いている風とは別に決まるので、風の波とは別の波として足しています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">逆FFTで、まとめて足す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        256×256の点の1つ1つで、256×256本の波を足すと、足し算は約43億回になります。1秒に60回繰り返すのは現実的ではありません。
        逆FFTは、同じ途中の値を使い回すことで、同じ答えをずっと少ない手順で求める計算です。離れた2点を組み合わせて足す処理を、横に8段、縦に8段繰り返すと、すべての点の値がそろいます。
      </p>
      <CodeBlock language="glsl" title="1段分の処理。画像を2枚読み、2枚に書く" code={excerpt(SEA.waves, "// いま書いている画素", "o1 = texelFetch(tB, p, 0)")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        1段あたり65,536点、16段で約105万回になり、1本ずつ足す場合の約4,000分の1です。1段が1回の描画に当たり、結果の画像を次の段の入力にします。
        このデモの部品は、数か所の点で波を1本ずつ足した値と比べ、差が約0.001mに収まることを確かめています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        使うのは、高さだけではありません。横のずれが2つ、高さの傾きが2つ、横のずれの傾き（隣の点と、ずれがどれだけ違うか）が3つで、高さと合わせて8種類の値が要ります。ずれの傾きは、後で面の縮み具合を測るのに使います。
        途中の計算では、波の大きさと位相を、2つの数の組（複素数）で表します。答えの8種類はどれも普通の数（実数）なので、複素数の実部と虚部に1つずつ載せれば、2種類を1回で求められます。
        赤・緑・青・透明度の4つの枠に2組ずつ入れ、2枚の画像で8種類を一度に計算しています。
      </p>
      <InfoBox type="info" title="WebGL 2だけでは、小数の画像に描けるとは限らない">
        <p>
          仕様では、WebGL 2の標準の範囲に、小数の画像へ描く機能は入っていません。実際には、多くの端末が<code>EXT_color_buffer_float</code>という拡張で対応しています。
          理由は、対応できないGPUにも仕様を実装できるようにするためです。このデモは拡張の有無を調べ、無いときは精度を半分に落とした画像を使います。
          こちらに描くにも、別の拡張（<code>EXT_color_buffer_half_float</code>）が要ります。どちらも、端末が対応していれば、Three.jsが起動時に有効にします。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">大きさの違う3枚を重ねる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        できあがるのは、並べると継ぎ目なくつながる正方形の画像です。1枚だけで海を覆うと、2つの問題が出ます。離れて見たときに同じ模様が並び、近づいたときに細かい波が足りません。
        そこで、一辺の長さが違う3枚を重ねます。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">画像</th><th className="p-2 text-left">一辺</th><th className="p-2 text-left">受け持つ波の長さ</th><th className="p-2 text-left">波の数</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">大</td><td className="p-2">250m</td><td className="p-2">約6.8m以上</td><td className="p-2">約4,200本</td></tr>
            <tr className="border-t border-border"><td className="p-2">中</td><td className="p-2">41m</td><td className="p-2">約1.2〜6.8m</td><td className="p-2">約3,800本</td></tr>
            <tr className="border-t border-border"><td className="p-2">小</td><td className="p-2">7m</td><td className="p-2">約6cm〜1.2m</td><td className="p-2">約41,600本</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        表は、256×256の点で計算するときの値です。スマートフォンやタブレットでは負荷を減らすために128×128の点で計算するので、小の画像が受け持つのは約12cm〜1.2m、約10,300本です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        受け持つ長さを分けているのは、同じ波を2回数えないためです。一辺を250・41・7のように互いに割り切れない長さにすると、重ねたときに同じ組み合わせが現れるまでの距離が伸び、並びが目立たなくなります。
        デモで「大きい波だけ」をオンにすると、海面がのっぺりします。海らしく見えるかどうかは、細かい波で大きく変わります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">波が折りたたまれる所に、泡を出す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        頂点を横にも動かすと、峰に点が集まって尖ります。寄りすぎると面が裏返ることは、Gerstner波のページの「尖り具合」で確かめました。
        CGでは、面が折りたたまれる所を、波が砕けて泡やしぶきが出る所の目印に使います。面がどれだけ縮んだかを測れば、泡を出す場所を決められます。
      </p>
      <CodeBlock language="glsl" title="面の縮み具合から、泡をためる" code={excerpt(SEA.waves, "vec2 s = 1.0 + uChop * b.zw;", "foam = clamp(foam + max(0.0, uFoamAt - area)")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>area</code>は、動かす前に面積1だった小さな四角が、動かした後にいくつになったかを表す値です（ヤコビアンと呼びます）。1なら元のまま、0に近いほど縮んでいて、負なら裏返っています。
        しきい値の<code>uFoamAt</code>は0.766で、面が2割あまり縮んだ所に当たります。このデモの波では、<code>area</code>が0になる所はほぼ無いので、早めに泡が出るようにしています。値は、風速ごとに泡が海を覆う割合を測り、強い風でも泡だらけにならない所に決めました。
        しきい値を下回った分だけ泡を足し、前のフレームの泡は少しずつ薄めます。泡が波の通った後に残って消えていくのは、この「前のフレームを読む」処理によるものです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        デモで風速を上げてから「頂点を横にも動かす」をオフにすると、峰が丸くなり、面が縮まないので新しい泡も出なくなります。
      </p>

      <div className="mt-8">
        <CodingChallenge
          title="長い波ほど速く進むようにする"
          description="上から、長さ8m・4m・2mの波です。いまは3本とも同じ速さで進んでいて、海の波になっていません。深い海の波の式（wはgと波数kの積の平方根。gは9.81）に書き換えて、長い波ほど速く進むようにしてください。"
          preview
          edits={["return 2.0 * k;"]}
          initialCode={`const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0, 10);
camera.position.z = 5;
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const waves = [[8, 2.8, 0x7dd3fc], [4, 0, 0x38bdf8], [2, -2.8, 0x0ea5e9]].map(([length, y, color]) => {
  const k = 2 * Math.PI / length;                       // 波数。長い波ほど小さい
  const line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color }));
  const mark = new THREE.Mesh(new THREE.CircleGeometry(0.18, 24), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  scene.add(line, mark);
  return { k, y, line, mark };
});
function angular(k) {
  return 2.0 * k;   // 波の速さが、長さによらず2m/sになっている
}
renderer.setAnimationLoop((ms) => {
  const t = ms / 1000;
  waves.forEach(({ k, y, line, mark }) => {
    const w = angular(k), points = [];
    for (let x = -8; x <= 8; x += 0.05) points.push(new THREE.Vector3(x, y + 0.6 * Math.cos(k * x - w * t), 0));
    line.geometry.setFromPoints(points);
    mark.position.set((w / k * t) % 16 - 8, y + 0.6 * Math.cos(k * ((w / k * t) % 16 - 8) - w * t), 0);   // 波と同じ速さで動く印
  });
  renderer.render(scene, camera);
});`}
          answer={`return Math.sqrt(9.81 * k);`}
          keywords={["Math.sqrt(9.81 * k)"]}
          hints={["平方根はMath.sqrtで求めます。9.81と波数kを掛けてから平方根を取ると、速さw/kは長い波ほど大きくなります"]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="FFTで作った海を高い位置から見下ろすと、同じ模様が碁盤の目のように並んで見えました。どう直すのがよいでしょうか？"
          options={[
            { label: "画像の一辺を、256点から512点に増やす" },
            { label: "一辺の長さが違う画像を重ね、受け持つ波の長さを分ける", correct: true },
            { label: "波の進む速さを上げる" },
          ]}
          explanation="点を増やしても、1枚が表す海の広さが同じなら、同じ間隔で模様が並びます。一辺が違う画像を重ねると、模様のそろう間隔が伸びて並びが目立たなくなり、細かい波も足せます。"
        />
      </div>
    </PageLayout>
  );
}
