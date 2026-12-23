import { useState } from "react";
import { Link } from "wouter";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import CodingChallenge from "@/components/CodingChallenge";
import Quiz from "@/components/Quiz";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import Demo from "@/features/threejs/Demo";
import { excerpt } from "@/features/threejs/excerpt";
import { HARBOR, harborDemo } from "@/features/threejs/harbor";
import { STAGE } from "@/features/threejs/stage";

const CONTOUR = harborDemo("contour");

const COLOR_SPACE = `${STAGE}
// ---- 左右の見本：同じ#45b0ccを、2通りの方法で渡す ----
const samples = [
  {
    how: '色番号の文字列で渡す',
    code: "new THREE.Color(<wbr>'#45b0cc')",                     // <wbr>は、折り返してよい所
    color: new THREE.Color('#45b0cc'),
  },
  {
    how: '0〜1の数値で渡す（0x45 ÷ 255 = 0.271）',
    code: 'new THREE.Color(<wbr>0.271, 0.69, 0.8)',
    color: new THREE.Color(0.271, 0.69, 0.8),
  },
];
scene.background = new THREE.Color(0xe2e8ea);
Object.assign(view, { r: 5, theta: 0, phi: Math.PI / 2 });     // 真正面から見る
view.target.set(0, 0, 0);
placeCamera();
const plates = samples.map(({ color }) => new THREE.Mesh(
  new THREE.PlaneGeometry(),
  new THREE.MeshBasicMaterial({ color })                       // 光を計算せず、色をそのまま出す
));
scene.add(...plates);

// ---- 説明：見本と同じ位置に、HTMLの欄を重ねる ----
const captions = document.createElement('div');
captions.style.cssText = \`position:fixed;inset:16px;display:grid;gap:16px;align-items:end;
  grid-template-columns:repeat(2,minmax(0,1fr));font:12px/1.6 system-ui,sans-serif\`;
document.body.append(captions);
const notes = samples.map(() => captions.appendChild(document.createElement('div')));
for (const note of notes) {
  note.style.cssText = \`margin:6px;padding:8px 10px;border-radius:8px;overflow-wrap:anywhere;
    background:rgba(255,255,255,.9);color:#22333b\`;
}

// ---- 見本を枠いっぱいに並べ、描いた画素を読んで、色番号を書く ----
function show() {
  const tall = 2 * view.r * Math.tan(camera.fov * Math.PI / 360);      // 枠の高さの、3Dでの長さ
  const gap = tall / window.innerHeight * 16, wide = (tall * camera.aspect - gap * 3) / 2;
  plates.forEach((plate, i) => {
    plate.scale.set(wide, tall - gap * 2, 1);
    plate.position.x = (i - 0.5) * (wide + gap);
  });
  renderer.render(scene, camera);
  const gl = renderer.getContext(), pixel = new Uint8Array(4);
  samples.forEach(({ how, code }, i) => {
    const x = canvas.width * (0.25 + i * 0.5), y = canvas.height / 2;
    gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    const hex = [...pixel.slice(0, 3)].map((v) => v.toString(16).padStart(2, '0')).join('');
    notes[i].innerHTML = \`\${how}<br><code>\${code}</code><br>画面に出た色 <b>#\${hex}</b>\`;
  });
}
show();
window.addEventListener('resize', show);
`;

/** はじめの向きで測った、塗った色と画面の色（区切り0m・等深線なし・832×420の表示） */
const MEASURED = [
  { place: "陸", painted: "#cfcfcc", shown: "#cfcfcc", aces: "#d0d0cf" },
  { place: "港の底", painted: "#aaddc9", shown: "#a9dcc8", aces: "#bfd6cd" },
  { place: "砂の波の斜面", painted: "#3c9fc4", shown: "#3a99bd", aces: "#46a9c3" },
  { place: "沖の深い所", painted: "#173362", shown: "#163261", aces: "#00215c" },
];

export default function DatavizColorMappingPage() {
  const [step, setStep] = useState(2);
  const [contour, setContour] = useState(2);
  return (
    <PageLayout>
      <h1 className="mb-6">値を色で表す</h1>

      <WhyNowBox tags={["頂点色", "色の補間", "色空間", "等深線"]}>
        <p>
          高さだけでは、どこが何mなのかを読み取れません。
          値を色に置き換え、凡例と等深線を添えると、画面を見た人が数値として読めるようになります。
        </p>
      </WhyNowBox>

      <Demo
        title="水深で塗り分けた地形と等深線"
        code={CONTOUR}
        height={420}
        params={{ step, contour }}
        controls={
          <>
            <ParameterSlider label="色の区切り" value={step} min={0} max={5} step={1} unit="m" onChange={setStep} />
            <ParameterSlider label="等深線の間隔" value={contour} min={0} max={6} step={1} unit="m" onChange={setContour} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <Link href="/threejs/dataviz/grid-terrain" className="text-primary underline mx-1">格子データから地形を作る</Link>
        で作った地形に、水深で色を塗り、同じ深さの点を結んだ線（等深線）を重ねました。
        「色の区切り」を0にすると色がなめらかに変わり、上げると段の幅が広がります。「等深線の間隔」を変えると、線と数字、左下の凡例の目盛りがそろって変わります。こちらは0にすると線が消え、色だけの図になります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">頂点色：頂点ごとに色を持たせる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>position</code>と同じ並びで<code>color</code>という配列を作り、材質に<code>vertexColors: true</code>を指定します。
        三角形の内側は、3つの頂点の色の間をGPUが自動で補間して塗ります。テクスチャ画像を用意しなくても、値に合わせて塗り分けられます。
      </p>
      <CodeBlock language="js" title="格子の目ごとに色を決めて、頂点色の配列を作る" code={excerpt(HARBOR.colors, "function paintByDepth(geo, step = 0)", "geo.setAttribute('color'") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>geo</code>は地形の形、<code>depth</code>は水深の配列、<code>N</code>は格子の一辺の目の数です。色の区切りを変えたときは、この関数だけを呼び直します。頂点の位置は変わらないので、形は作り直しません。
        色は頂点の間で補間されるため、段の境目は、となりの頂点までの約4mの幅でぼけます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">色の補間とカラーマップ</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        浅い所から深い所まで、いくつかの基準の色（<code>STOPS</code>）を並べておき、値が入る区間の2色の間を<code>lerp</code>で補間します。値を色に変えるこの対応を、カラーマップと呼びます。
        砂の色と紺の2色だけをつなぐと、途中が灰色がかった茶色になり、海に見えません。間に緑・水色・青を置いて、途中の色も決めておきます。
      </p>
      <CodeBlock language="js" title="水深から色を求める" code={excerpt(HARBOR.colors, "const STOPS = [", "return out.copy(STOPS[k]).lerp") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>t</code>の整数の部分が何番目の区間か、小数の部分が区間の中の割合です。<code>out</code>は、計算した色を書き込む入れ物です。6万を超える頂点の分だけ<code>Color</code>を作らずに、1つを使い回します。陸（<code>NaN</code>）は、海の色と見分けられる灰色にします。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>step</code>を渡すと、値を段の中央に丸めてから色を決めます。2mの段なら、4〜6mはどこも5mの色です。
        なめらかな塗り方は全体の傾向をつかみやすく、段のある塗り方は、何mの所かを読み取りやすくなります。数値を読む図では、段か等深線を付けます。
      </p>

      <h3 className="text-xl font-bold mt-8 mb-3">凡例は、地形と同じ関数で塗る</h3>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        凡例は、3Dの中に置かず、HTMLで重ねます。視点を回しても動かず、文字がにじまないためです。
        凡例の色は、CSSのグラデーションで塗っています。ただし、基準の色を並べるだけでは、地形の色と合いません。
        CSSの既定のグラデーションは、画面の色の値のまま混ぜます。<code>lerp</code>は、次の節で説明するリニアの値で混ぜます。このため、途中の色が最大で11（0〜255のうち）ずれます。
        このデモでは、0.5mおきに<code>colorOfDepth</code>で色を求めて並べています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        目盛りは0〜26mです。26mより深い所は、いちばん濃い色のままにしています。この港のいちばん深い所は約28mです。
      </p>

      <h3 className="text-xl font-bold mt-8 mb-3">色の選び方</h3>
      <ul className="list-disc pl-6 text-muted-foreground space-y-1 mb-4">
        <li>浅い→深いのように順序がある値は、明るさが一方向に変わる並びにする（色相だけを変えると、大小の順序が読み取りにくい）</li>
        <li>前年との差のように0をはさんで正負がある値は、0を白や灰色にして、両側に別の色相を置く</li>
        <li>色だけに頼らず、凡例・数値・等深線を一緒に出す（色の見え方には個人差がある）</li>
      </ul>

      <h2 className="text-2xl font-bold mt-10 mb-4">色空間：同じ色番号でも白っぽくなる理由</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        色番号の数値は、画面に出すための値（sRGB）で、光の量に比例していません。
        Three.jsは、光の量に比例する値（リニア）に直してから計算し、画面に出す直前にsRGBへ戻します。
        <code>new THREE.Color('#45b0cc')</code>のように文字列で渡すと、自動でリニアに直されます。
        0〜1の数値を3つ渡したときは、すでにリニアの値として扱われます。最後にsRGBへ変換されるので、指定より白っぽい色になります。
      </p>
      <Demo title="左は指定どおり、右は白っぽくなる" code={COLOR_SPACE} height={260} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        欄に書いてある「画面に出た色」は、描いた画素を<code>readPixels</code>で読んだ値です。左は<code>#45b0cc</code>のまま、右は<code>#8ed8e7</code>になりました。
      </p>
      <InfoBox type="warning" title="色番号を使うときは、色空間を明示する">
        <p>
          デザインで決めた色番号を使うときは、<code>new THREE.Color('#rrggbb')</code>か<code>color.setRGB(r, g, b, THREE.SRGBColorSpace)</code>で、色空間を明示します。
          頂点色の配列は変換されないので、<code>paintByDepth</code>のように、<code>Color</code>を通したリニアの値を入れます。
          Three.jsのr152から色の管理が既定でオンになったため、それより古い記事のコードを写すと、この差が出ることがあります。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">光を当てても、凡例の色からずらさない</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        仕様では、頂点に塗った色が面の色になります。実測では、画面の色が凡例からずれることがあります。理由は、塗った色が「光をどれだけ返すか」の割合で、画面の明るさは、受け取った光の量との掛け算で決まるためです。
        光を消せばずれませんが、起伏が見えなくなります。そこで、平らな面が受け取る光の合計が、赤・緑・青のどれもほぼ1になるように、光の強さを選びます。
      </p>
      <CodeBlock language="js" title="平らな面では、塗った色がそのまま出るようにする" code={excerpt(HARBOR.contourDemo, "const paint = new THREE.MeshPhysicalMaterial", "sun.intensity = 2.72;")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        材質に<code>MeshPhysicalMaterial</code>を使うのは、つやの反射（<code>specularIntensity</code>）を0にできるためです。つやの反射は、塗った色の上に白い光を足します。
        <code>envMapIntensity</code>は環境光（空や壁ではね返って、あらゆる向きから届く光）の強さ、<code>sun</code>は太陽の光です。環境光の作り方は、次の
        <Link href="/threejs/dataviz/shading" className="text-primary underline mx-1">陰影と影で起伏を読ませる</Link>
        で説明します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この編の環境光は青みがあり、太陽の光は黄みがあるので、片方だけを変えると色が偏ります。
        2つの強さは、白い平らな面が受け取る量を測って決めました。調整する前（太陽2.5・環境光1）は、合計が赤1.14・緑1.17・青1.22で、全体が白っぽく見えました。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        次の表は、塗った色と、画面に出た色を、場所ごとに比べたものです。右端の列は、表の後で説明するトーンマッピングをかけたときの色です。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted">
            <tr><th className="p-2 text-left">場所</th><th className="p-2 text-left">塗った色</th><th className="p-2 text-left">画面の色</th><th className="p-2 text-left">トーンマッピングあり</th></tr>
          </thead>
          <tbody>
            {MEASURED.map(({ place, painted, shown, aces }) => (
              <tr key={place} className="border-t border-border">
                <td className="p-2">{place}</td>
                <td className="p-2"><code>{painted}</code></td>
                <td className="p-2"><code>{shown}</code></td>
                <td className="p-2"><code>{aces}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        はじめの向きで地形の画素をすべて比べると、塗った色との差は、半分の画素で3以内、9割の画素で8以内でした。差は0〜255で数え、赤・緑・青のうち、いちばん大きいものを取っています。
        陸や港の底のような平らな所は、ほぼ同じ色です。太陽に向いた斜面は明るく、背を向けた斜面は暗くなり、港の壁のような切り立った面では大きくずれます。数値は、色の印象だけで決めず、等深線か、
        <Link href="/threejs/dataviz/picking" className="text-primary underline mx-1">値を読み取る操作</Link>
        で確かめられるようにします。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        表の右端は、<code>ACESFilmicToneMapping</code>をかけた色です。トーンマッピングは、画面に出せる範囲（0〜1）を超える明るさを、範囲の中へなめらかに縮める変換です。
        範囲に収まっている色も一緒に動くので、港の底は色が薄く、沖は暗くなりました。凡例のHTMLは変換されないため、地形の色と合わなくなります。
        色で値を伝える図では、既定の<code>NoToneMapping</code>のまま、光の強さで明るさを合わせます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">等深線：マーチングスクエア</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        等深線を引く計算は、データをならす、格子のマスごとに線を求める、つないで長い線にする、の順に進めます。
      </p>
      <h3 className="text-xl font-bold mt-8 mb-3">先に、砂の波をならす</h3>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        元の水深には、約35mおきに砂の波があります。そのまま線を引くと、波に沿って線が細かく折れ、小さな輪も増えます。
        波1つ分の幅で平均すると、山と谷が打ち消し合い、線の流れが読みやすくなります。
      </p>
      <CodeBlock language="js" title="周りの35mを平均する" code={excerpt(HARBOR.contourDemo, "const calm = depth.map", "return sum / count;") + "\n});"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        目の間隔は約3.9mなので、前後左右に4目ずつの9目で、約35mになります。
        深さが1.5m以上違う目を外すのは、港の壁や航路の段差を、なだらかにしないためです。
        ならした水深と元の水深の差は、半分の目で約0.07m以内、99％の目で約0.28m以内です。色は元の水深で塗っているので、段の境目と線は、わずかにずれます。
      </p>

      <h3 className="text-xl font-bold mt-8 mb-3">マスの辺で、深さをまたぐ点を探す</h3>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        10mの線を引くときは、格子の1マスの4辺を順に見ます。辺の両端の深さが、片方は10mより浅く、もう片方は深ければ、その辺のどこかに10mの点があります。
        位置は、深さの差の比で決めます。両端が9.8mと10.6mなら、差は0.2と0.6なので、9.8mの側から4分の1進んだ所です。この方法を、マーチングスクエアと呼びます。
      </p>
      <CodeBlock language="js" title="1マスの4辺を調べて、またぐ点を求める" code={excerpt(HARBOR.contourDemo, "const a = iz * N + ix, b = a + 1", "hits.push(edge);") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>level</code>は線の深さ、<code>a</code>〜<code>d</code>はマスの四隅の番号、<code>planOf</code>は、頂点の番号から、真上から見た位置を求める関数です。<code>points</code>には、辺の番号を付けて点をしまいます。
        番号は、横の辺が左の頂点の番号の2倍、縦の辺が奥の頂点の番号の2倍に1を足した数で、ほかの辺と重なりません。
        となり合うマスは同じ辺を共有するので、番号も同じになります。この番号を手がかりに、マスごとの短い線をつなぎます。
      </p>
      <CodeBlock language="js" title="マスの中で、2つの点を結ぶ" code={excerpt(HARBOR.contourDemo, "if (hits.length === 2) link", "link(near, sameAsA") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>hits</code>には、またいだ辺の番号が、奥・右・手前・左の順に入っています。<code>link</code>は、2つの点がつながっていることを記録します。またぐ辺が2つなら、その2点を結びます。
        向かい合う角の1組が浅く、もう1組が深いときは、4つの辺すべてをまたぎ、結び方が2通りになります。四隅の平均を中央の深さとみなし、中央と同じ側の角どうしがつながる方を選びます。
        この港のデータには出てきませんが、実データに差し替えたときのために入れてあります。
      </p>

      <h3 className="text-xl font-bold mt-8 mb-3">1本の線につないで、数字を置く</h3>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ここまでで、マスごとの短い線がそろいました。同じ番号の点をたどって、1本の長い線につなぎます。
      </p>
      <CodeBlock language="js" title="つながりをたどって、長い線にする" code={excerpt(HARBOR.contourDemo, "const lines = [], seen = new Set();", "return lines;")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>next</code>は、点ごとに、つながる相手の番号を持つ表です。<code>seen</code>には、もう使った番号を入れます。模型の縁や岸で終わる線は、相手が1つしかない点から始めます。残りは、岩礁を囲むような輪です。
        1本の線になると、線に沿った長さを測れます。同じ間隔で点を打ち直し、数字の幅の分だけ線を切って、すき間に深さを書きます。
        数字は、線がまっすぐで、地形の平らな所を選んで置いています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">線を、地形に沿う細い帯で描く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>THREE.Line</code>の太さは、ほとんどの環境で1画素です。何本かに1本を太くすると、線を数えて深さを読みやすくなります。そこで、進む向きと直角に左右へ頂点を置き、間を三角形で埋めて、好きな太さの帯にします。
        間隔が1〜2mのときは5本に1本、3m以上のときは2本に1本を太くして、数字を付けています。
      </p>
      <CodeBlock language="js" title="線の左右に頂点を置いて、帯にする" code={excerpt(HARBOR.contourDemo, "line.forEach((p, i) => {", "if (i < last && r < rows)") + "\n  }\n});"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>crossing</code>は、線と直角の向き（<code>side</code>）と、帯の左右の高さの差（<code>rise</code>）を返します。帯の幅は真上から見て決めているので、急な斜面では引き伸ばされて太く見えます。そこで、高さの差が大きい所ほど幅を縮めて、太さをそろえます。
        <code>surfaceY</code>は、その場所の地形の高さです。描いている三角形と同じ分け方で補間するので、帯が地形にぴったり沿います。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        深さの数字も、幅の広い帯に数字の画像を貼ったものです。地形の丸みに沿わせるために、帯を横に4つに分けています（<code>rows</code>）。<code>uv</code>は、画像のどこを貼るかを表す値です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        帯は、表面から0.012（模型の幅は10）だけ浮かせます。まったく同じ高さに置くと、計算の誤差で、地形と帯のどちらが手前かが画素ごとに入れ替わり、線がまだらに欠けます。
      </p>

      <div className="mt-8">
        <CodingChallenge
          title="2色の間を補間する"
          description="左から右へ深くなる階段を、浅い色SHALLOWから深い色DEEPへ塗り分けます。lerpの2つ目の引数に、0〜1の割合を渡してください。"
          preview
          initialCode={`const SHALLOW = new THREE.Color('#a8e0cf');
const DEEP = new THREE.Color('#1b4a86');
const colors = [];
for (let i = 0; i < 10; i++) {
  const t = i / 9;   // 左端が0、右端が1
  const color = SHALLOW.clone();
  color.lerp(DEEP, ___);   // ここを書き換える
  colors.push(color);
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe2e8ea);
const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.1, 80);
camera.position.set(1.6, 7.5, 11).multiplyScalar(Math.max(1, 1.5 / camera.aspect));
camera.lookAt(0, 0.6, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xdfeaf2, 0x9a948a, 1.7));
const sun = new THREE.DirectionalLight(0xfff0da, 2.1);
sun.position.set(-4, 7, 3);
sun.castShadow = true;
sun.shadow.normalBias = 0.02;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 });
scene.add(sun);

const ground = new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2);
const floor = new THREE.Mesh(ground, new THREE.ShadowMaterial({ opacity: 0.2 }));
floor.receiveShadow = true;   // 影だけを受ける床
scene.add(floor);
colors.forEach((color, i) => {
  const tall = 2.4 - i * 0.22;   // 深い所ほど、段を低くする
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
  const step = new THREE.Mesh(new THREE.BoxGeometry(0.8, tall, 3), paint);
  step.position.set((i - 4.5) * 0.84, tall / 2, 0);
  step.castShadow = step.receiveShadow = true;
  scene.add(step);
});
renderer.render(scene, camera);`}
          answer={`color.lerp(DEEP, t);`}
          keywords={["lerp(DEEP, t)"]}
          hints={["lerp(相手の色, 割合)は、自分の色を相手の色へ割合ぶん近づけます。割合は、ループの中で0〜1に変わるtです"]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="昨年からの「深さの変化（＋は浅くなった、−は深くなった）」を色で見せたいとき、合う配色はどれでしょうか？"
          options={[
            { label: "浅い→深いと同じく、黄色から紺へ一方向に変わる配色" },
            { label: "0を白にして、＋側を赤系、−側を青系にする配色", correct: true },
            { label: "虹色（赤・橙・黄・緑・青・紫）" },
          ]}
          explanation="0をはさんで向きの違う値は、中央を無彩色にして両側に別の色相を置くと、変化の向きと大きさを同時に読めます。虹色は明るさが順に並ばないため、大小の順序を読み違えやすくなります。"
        />
      </div>
    </PageLayout>
  );
}
