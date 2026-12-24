import { useState, type ReactNode } from "react";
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
import { FLIGHT, flightDemo } from "@/features/threejs/flight";

const DEMO = flightDemo("terrain");

/** 島の作り方の段階。並び順が、デモに渡すstepの値になる */
const STEPS = ["山の形", "谷と尾根", "色と植生", "影とかすみ"] as const;

const R3F_GROUND = `import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";

const SIZE = 400; // 地面の一辺（m）
const perlin = new ImprovedNoise();

// 場所から高さ（m）を求める。地面も木も機体の判定も、この関数を使う
export function heightAt(x: number, z: number): number {
  let total = 0;
  for (let n = 0; n < 6; n++) {
    const fine = 2 ** n; // 1段ごとに、細かさを2倍、高さを半分にする
    total += (perlin.noise((x / 180) * fine, n * 3.7, (z / 180) * fine) * 90) / fine;
  }
  return total;
}

function useGround(): THREE.BufferGeometry {
  const ground = useMemo(() => {
    const plane = new THREE.PlaneGeometry(SIZE, SIZE, 160, 160).rotateX(-Math.PI / 2);
    const position = plane.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      position.setY(i, heightAt(position.getX(i), position.getZ(i)));
    }
    plane.computeVertexNormals();
    return plane;
  }, []);
  useEffect(() => () => ground.dispose(), [ground]); // 画面から外すときに、GPUのメモリを空ける
  return ground;
}

export function Ground() {
  const ground = useGround();
  return (
    <mesh geometry={ground}>
      <meshStandardMaterial color="#6f8549" />
    </mesh>
  );
}`;

const R3F_TREES = `const TREES = 1500;

// 木を1本ずつ置く。描き始める前に1回だけ動く
function usePlanting() {
  const trees = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = trees.current;
    if (!mesh) return;
    const { seededRandom } = THREE.MathUtils;
    const tree = new THREE.Object3D(); // 位置と大きさを行列に直すための入れ物。1つを使い回す
    seededRandom(7); // 乱数の始まりを決めて、毎回同じ並びにする
    for (let i = 0; i < TREES; i++) {
      const x = (seededRandom() - 0.5) * SIZE;
      const z = (seededRandom() - 0.5) * SIZE;
      const scale = 0.7 + seededRandom() * 0.6;
      tree.position.set(x, heightAt(x, z) + 3 * scale, z);
      tree.scale.setScalar(scale);
      tree.updateMatrix();
      mesh.setMatrixAt(i, tree.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);
  return trees;
}

export function Trees() {
  const trees = usePlanting();
  return (
    <instancedMesh ref={trees} args={[undefined, undefined, TREES]}>
      <coneGeometry args={[2, 8, 6]} />
      <meshStandardMaterial color="#35502c" />
    </instancedMesh>
  );
}`;

interface TableProps {
  /** 何の表か。横に送る表を、キーで選んだときに読み上げる */
  label: string;
  head: readonly string[];
  rows: readonly (readonly ReactNode[])[];
}

/** 携帯幅では横に送れる表 */
function Table({ label, head, rows }: TableProps) {
  return (
    <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label={label}>
      <table className="w-full text-sm border border-border">
        <thead className="bg-muted">
          <tr>{head.map((name) => <th key={name} className="p-2 text-left">{name}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((cells, row) => (
            <tr key={row} className="border-t border-border">
              {cells.map((cell, column) => <td key={column} className="p-2">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function TerrainPage() {
  const [step, setStep] = useState(STEPS.length - 1);
  const [peak, setPeak] = useState(1);
  const [gully, setGully] = useState(1);
  const [detail, setDetail] = useState(1);

  return (
    <PageLayout>
      <h1 className="mb-6">地形と空の環境</h1>

      <WhyNowBox tags={["高さの画像", "尾根と溝", "傾きで塗り分け", "木のインスタンス"]}>
        <p>
          飛行ゲームの地面には、木が立ち、山の影が落ち、波が打ち寄せ、機体がぶつかります。どの処理も「この場所の高さは何mか」を知る必要があります。
          答えが食い違うと、木が宙に浮いたり、何も無い所で機体がぶつかったりします。
        </p>
        <p>
          このページでは、一辺9kmの範囲に島を1つ計算で作り、その高さを1枚の画像に残して使い回します。空と海は、海のシェーダー編の部品をそのまま使います。
          空の作り方は
          <Link href="/threejs/ocean/sky" className="text-primary underline mx-1">空と雲を計算で描く</Link>
          にまとめてあるので、ここでは島と空がつながる所を扱います。
        </p>
      </WhyNowBox>

      <Demo
        title="島ができるまでを、段階を分けて見る"
        code={DEMO}
        height={460}
        params={{ step, peak, gully, detail }}
        controls={
          <>
            <div role="group" aria-label="島の作り方の段階" className="flex flex-wrap gap-2">
              {STEPS.map((name, index) => (
                <Toggle key={name} label={name} value={step === index} onChange={() => setStep(index)} />
              ))}
            </div>
            <ParameterSlider label="山の高さ" value={peak} min={0.3} max={1.4} step={0.1} unit="倍" onChange={setPeak} />
            <ParameterSlider label="溝の深さ" value={gully} min={0} max={1.5} step={0.1} unit="倍" onChange={setGully} />
            <ParameterSlider label="細かいノイズ" value={detail} min={0} max={1.5} step={0.1} unit="倍" onChange={setDetail} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「山の形」は、計算で作った山にノイズを重ねただけの、なだらかな灰色の島です。「谷と尾根」で斜面に溝が刻まれ、「色と植生」で岩・草・森・砂に分かれます。
        「影とかすみ」まで進むと、太陽と反対側の斜面が暗くなり、遠い山ほど空の色に近づきます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        スライダーを動かすと、島をその場で作り直します。「山の高さ」を0.3倍にすると砂浜の広い緑の島に、1.4倍にすると岩の多い険しい山になります。
        「細かいノイズ」を0倍にすると、海岸線も山の輪郭も丸くなります。「溝の深さ」は、「谷と尾根」から後の段階で効きます。
        ドラッグで見回せます。3Dの表示を1回クリックしてからホイールを回すか、2本の指を広げると近づきます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">高さを1枚の画像に残す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        地面の高さは、地面の網（三角形の集まり）、木、山の影、波打ち際、海への映り込み、機体の接触の判定で使います。
        1か所の高さを式から求めるには、ノイズを40回計算します。山の影は、1画素につき最大56か所の高さを調べます。そのたびに式へ戻ると、計算の量がふくらみます。
        そこで、高さをGPUで1回だけ計算して画像の画素に書き、残りの処理はその画像を読みます。
        高さを書いた画像はハイトマップと呼ばれ、地形の描画やゲームで広く使われています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        画像が覆うのは、一辺9,000mの正方形です。一辺を2,048画素にしたので、1画素は9,000÷2,048＝約4.4mにあたります。
        これより細かい岩の割れ目や木の葉は、色を塗るときに別のノイズで足します。
        画像が持てるのは、1つの場所につき1つの高さです。洞窟や、上がせり出した崖が要るときは、別のモデルを重ねます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        スマートフォンと、GPUを使えない環境では、一辺を768画素（1画素は約11.7m）に減らします。次の表は、減らす前の数です。
      </p>
      <Table
        label="島の形を残す画像と、高さの写し"
        head={["画像", "入っている値", "一辺の画素の数（1画素の幅）", "計算し直すとき"]}
        rows={[
          [<code>landRaw</code>, "高さ、谷か尾根か", "2,048（約4.4m）", "山の形が変わったとき"],
          [<code>landMap</code>, "高さ、面の向き、谷か尾根か", "2,048（約4.4m）", "山の形が変わったとき"],
          [<code>landLight</code>, "太陽の見え方、空の開け具合", "1,024（約8.8m）", "山の形か天気が変わったとき"],
          [<code>ground</code>, "高さの写し（JavaScriptの配列）", "384（約23.4m）", "ゲームの始めと、山の形が変わったとき"],
        ]}
      />
      <CodeBlock
        language="javascript"
        title="高さと日当たりの画像を描く"
        code={excerpt(FLIGHT.land, "// 読みながら書くことはできないので", "landUniforms.tLight.value = landLight.texture;") + "\n}"}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>drawPass</code>は、1つ目のシェーダーの計算結果を、2つ目の画像に書く関数です。<code>landPass</code>が高さを求め、<code>landMapPass</code>が高さと面の向きを1枚にまとめます。
        地面も木も海も、読むのはまとめた後の<code>landMap</code>です。<code>landReady</code>は、島を作り終えた印です。
        <code>lightLand</code>は、太陽の見え方と空の開け具合を<code>landLight</code>に描きます。中身は、影の節で見ます。
        WebGLでは、書き込み先の画像を同時に読むとエラーになります。描いている間は、読み取り用の<code>tLand</code>と<code>tLight</code>を空にしておきます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        高さを2段階で作るのは、16ビットの小数では刻みが粗いためです。512mから1,024mの間の高さは、0.5m刻みでしか表せません。
        その高さから面の向きを求めると、512mより上の陸地で、向きが平均で約0.9度、最大で約4.7度ずれました。
        そこで<code>landRaw</code>は32ビットで計算し、面の向きを求めてから、16ビットの<code>landMap</code>に入れます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        機体が地面に触れたかどうかは、JavaScriptで判定します。画像はGPUのメモリにあり、毎フレーム読み出すと、そのたびにJavaScriptが待たされます（理由は<Link href="/threejs/ocean/voyage" className="text-primary underline mx-1">船を浮かべて仕上げる</Link>にあります）。そこで、ゲームの始めに1回だけ、縮めた写しを配列<code>ground</code>へ受け取ります。
      </p>
      <CodeBlock
        language="javascript"
        title="機体の真下の高さを、写しから求める"
        code={excerpt(FLIGHT.land, "// 周りの4点から、間の高さを求める", "return lerp(lerp(at(0, 0), at(1, 0), u - i)") + "\n}"}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>LAND</code>は画像が覆う一辺（9,000m）、<code>GROUND</code>は写しの一辺（384）です。<code>u</code>と<code>v</code>で場所を画素の番号に直し、周りの4画素の高さをつなぎます。1画素には4つの値が並び、先頭が高さなので、番号に4を掛けて読みます。
        <code>lerp(a, b, t)</code>は、<code>a</code>と<code>b</code>を<code>t</code>の割合で混ぜる関数です。画像の外は海として扱い、-100mを返します。
      </p>
      <InfoBox type="info" title="同じ画像を見ていても、判定の高さは少しずれる">
        <p>
          仕組みの上では、見えている地面と、判定に使う地面は同じ高さです。実測では、島の上で平均約3.7m、95％の場所で約10.5m以内のずれがあり、切り立った所では約71mになることがあります。
          理由は、写しの1画素が約23mあり、その間を直線でつなぐためです。地面の近くをゆっくり動く物を置くなら、写しの一辺を大きくします。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">土台の山に、尾根を重ねる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        島の大まかな形は、山1つ分の高さを返す関数の足し算です。中心・広がり・高さを手で決めるので、どこに山を置き、どこを飛び抜けられる谷にするかを選べます。
        ここから先のコードは、GPUで動くプログラムの言語（GLSL）で書いています。初めて読む場合は、先に
        <Link href="/threejs/dataviz/glsl-basics" className="text-primary underline mx-1">GLSL入門</Link>
        を見ておくと、行を追いやすくなります。
      </p>
      <CodeBlock
        language="glsl"
        title="山1つ分の高さと、位置のずらし"
        code={
          excerpt(FLIGHT.land, "// 山1つ。中心cで高さh", "return h * exp(-dot(d, d));") + "\n}\n\n" +
          excerpt(FLIGHT.land, "// 位置そのものをノイズでずらすと", "h += bump(q, vec2(200.0")
        }
      />
      <ul className="list-disc pl-6 mb-6 text-muted-foreground space-y-2 leading-relaxed">
        <li><code>peak</code>と<code>bump</code>は、中心<code>c</code>から離れるほど低くなる山です。<code>r</code>が広がり、<code>h</code>が高さ（m）です。ほかに、海から突き出た岩を、上が平らな<code>stack</code>という関数で足しています</li>
        <li><code>noise2</code>は、場所を渡すと-1〜1くらいの値を返すノイズです。近い場所どうしは、なめらかにつながります。<code>p / 1500.0</code>のように割ると、1,500mごとに次の乱数へ移る、ゆるやかな変化になります。足している17.0などの数は、横と奥行きのずれを別の乱数にするためのものです</li>
        <li><code>q</code>は、ノイズでずらした位置です。高さを足すのではなく位置をずらすので、丸い山の輪郭が、入り組んだ海岸線に変わります</li>
        <li><code>uDetail</code>は、デモの「細かいノイズ」の値です</li>
      </ul>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ずらす量には520mと130mを掛けていますが、島の上で測ると、実際のずれは平均で約140m、最大で約440mでした。ノイズの値が、9割の場所で-0.41〜0.41に収まるためです。
        掛ける数は、ずれの大きさそのものではなく、絵を見て決める強さと考えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        次に、山の表面へ尾根を重ねます。<code>noise2</code>の値は正と負を行き来し、0になる場所は線になってつながります。
        絶対値を取って1から引くと、その線がいちばん高くなり、とがった稜線に変わります。
      </p>
      <CodeBlock
        language="glsl"
        title="ノイズの0の線を、稜線に変える"
        code={excerpt(FLIGHT.land, "// ノイズの絶対値を裏返すと", "h += rough * uDetail")}
      />
      <ul className="list-disc pl-6 mb-6 text-muted-foreground space-y-2 leading-relaxed">
        <li><code>crest</code>は、稜線への近さです。稜線の上で1になり、離れるほど小さくなります。<code>spine</code>は、これを次の節の溝へ伝える値です</li>
        <li><code>rough</code>は、足す高さ（m）です。稜線の上では90m高くなり、離れた所では0より低くなります。最後の項は、細かさを約2倍にして高さを抑えたノイズを、もう1段重ねたものです</li>
        <li><code>smoothstep(20.0, 330.0, h)</code>は、<code>h</code>が20から330へ上がる間に、0から1へなめらかに変わる値です。これを掛けて、海岸の近くをなだらかに残します</li>
      </ul>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        細かさを2倍にしながら高さを下げ、何段も重ねるとき、その1段をオクターブと呼びます。粗い段が山の大きな形を決め、細かい段が表面の表情を足します。最後の課題では、段を重ねる行を自分で書きます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        デモの「山の高さ」は、海面より上の高さだけに掛けています。山を高くしても海岸線がほとんど動かないのは、このためです。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">斜面の向きに沿って、溝を刻む</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        山の斜面には、雨水が流れ下って削った溝が並びます。溝はどれも、斜面を下る向きに伸びます。向きの無いノイズを足すと、斜面はでこぼこの塊になり、この筋は現れません。
        そこで、場所ごとに斜面の傾きを調べ、その向きに合わせて溝を置きます。
      </p>
      <CodeBlock
        language="glsl"
        title="大きな溝から順に、斜面へ刻む"
        code={excerpt(FLIGHT.land, "// 溝は、傾きの向きに沿って流れ下る", "size *= 0.48; share *= 0.62;") + "\n}"}
      />
      <ul className="list-disc pl-6 mb-6 text-muted-foreground space-y-2 leading-relaxed">
        <li><code>g</code>は、上り坂の向きと急さ（1m進むと何m上がるか）を表すベクトルで、70m離れた4点の高さから求めてあります。その長さの<code>steep</code>が、急さです</li>
        <li><code>side</code>は、斜面を横切る向きです。この向きに波を並べると、溝の1本1本は、斜面を下る向きに伸びます</li>
        <li><code>stripes</code>は、溝の高さ（尾根が1、谷が-1）と、その傾きを返します。渡す場所を段ごとに3.7ずつずらし、段どうしの模様がそろうのを避けます</li>
        <li><code>depth</code>は、溝の深さ（m）です。幅<code>size</code>に比例し、急な斜面ほど深く、尾根の近く（<code>crest</code>）では浅くします。<code>uGully</code>は、デモの「溝の深さ」です。<code>s.x</code>から0.35を引くと、盛り上げる量より掘り下げる量が大きくなります</li>
        <li><code>g += …</code>の行で、刻んだ溝の側面の傾きを足します。次の小さな溝は、大きな溝の側面を下る向きになり、枝分かれして見えます</li>
        <li><code>crest = max(…)</code>の行で、いま刻んだ溝と溝の間の尾根も、次の段で浅くする所に加えます</li>
        <li><code>valley</code>は、谷か尾根かを表す値です。粗い段ほど大きな割合（<code>share</code>）で足し、次の節の塗り分けで使います</li>
      </ul>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        溝の幅は560mから始まり、1段ごとに0.48倍に細くなって、最後は約14mです。その次の段は約7mになり、1画素が約4.4mの画像では2画素に届きません。
        波を1つ表すには、山と谷で2画素は要ります。画像の細かさが、重ねられる段の上限を決めています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        斜面の向きは場所ごとに違うので、溝は1本の長い波では描けません。マス目ごとに短い波を置き、向きをその場所の斜面にそろえて、隣のマスと混ぜてつなぎます。
        このとき高さどうしを平均すると、波のずれた所で山と谷が打ち消し合います。島の上で測ると、溝の深さは平均で約56％に減りました。
        そこで、波のどこにいるかを表す角度を、<code>cos</code>と<code>sin</code>の組にして平均します。
      </p>
      <CodeBlock
        language="glsl"
        title="波を、高さではなく角度のまま混ぜる"
        code={excerpt(FLIGHT.land, "for (int y = -1; y <= 2; y++)", "float ridge = mix(cos(a)")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>i</code>は、いまの場所が入っているマスの番号、<code>f</code>はそのマスの中の位置（0〜1）です。<code>d</code>は、周りの16マスそれぞれの中心から見た位置で、中心は乱数（<code>hash2</code>）で少しずらしてあります。<code>k</code>は波を並べる向きで、<code>dot(d, k)</code>が波の角度になります。1周が溝1本分です。
        <code>w</code>は、マスの中心に近いほど大きい重みです。平均した組から<code>atan</code>で角度を取り出し、その角度から高さ（<code>ridge</code>）を作り直すと、減った深さが戻ります。
        波がほとんど打ち消し合って、角度が定まらない所だけは、<code>clear</code>で平らにします。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        溝を刻む前後で島の傾きを測ると、平均は28.8度から39.5度に上がり、約46度より急な場所は16％から46％に増えました。
        光の当たる面と陰る面が細かく交互に並び、灰色のままでも山の起伏が読み取れるようになります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        斜面の向きにそろえた波を段ごとに重ねる方法は、Rune Skovbo Johansenが公開している「Advanced Terrain Erosion Filter」と同じ考え方です。その出発点は、Clay Johnの「Eroded Terrain Noise」です。
        水の流れを計算しているわけではないので、隣り合う溝が合流して川になることはありません。その代わり、画素ごとに独立して計算でき、GPUで1回描けば済みます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">傾きと高さで塗り分ける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        色は、その場所の傾きと高さから決めます。傾きを知るには、面が向いている方向（法線）を使います。法線は、高さの画像で隣り合う画素の差から求めます。
      </p>
      <CodeBlock
        language="glsl"
        title="隣の画素との高さの差から、法線を作る"
        code={excerpt(FLIGHT.land, "float wide = uLand /", "vec3 n = normalize(vec3(at(p - X)")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>at</code>は<code>landRaw</code>の高さを読む関数、<code>X</code>と<code>Z</code>は横と奥へ1画素ずらす量です。左右の高さの差、2画素分の幅、前後の高さの差を並べ、長さを1にそろえると法線になります。
        <code>PlaneGeometry</code>の頂点を動かした後に<code>computeVertexNormals()</code>へ任せる仕事を、画像の上で行っています。少し離れた点と比べて傾きを求めるこの方法は、<Link href="/threejs/ocean/normals" className="text-primary underline mx-1">波の法線と光</Link>で有限差分として扱っています。
        法線の上向きの成分は、平らな所で1、垂直な崖で0です。塗り分けでは、1からこの成分を引いた値を急さ（<code>steep</code>）とします。溝の節の<code>steep</code>とは、測り方が違います。
      </p>
      <CodeBlock
        language="glsl"
        title="岩と森の割合を決め、下から順に重ねる"
        code={
          excerpt(FLIGHT.land, "// その場所が岩か（x）、森か（y）", "return vec2(rock, wood);") + "\n}\n\n" +
          excerpt(FLIGHT.land, "vec3 albedo = mix(mix(mix(")
        }
      />
      <ul className="list-disc pl-6 mb-6 text-muted-foreground space-y-2 leading-relaxed">
        <li><code>m</code>は、<code>landMap</code>から読んだ4つの値（高さ、法線のxとz、谷か尾根か）です。法線は長さが1なので、入れていない上向きの成分も、残りの2つから計算で戻せます</li>
        <li><code>wild</code>は植生のむら、<code>jitter</code>は境目を揺らす細かいノイズです</li>
        <li><code>wet</code>は、小さいほど森が増える値です。谷で小さく、高い所で大きくなります</li>
        <li>最後の行は、<code>landShade</code>という関数の中で色を混ぜる所です。<code>cover</code>は<code>coverAt</code>が返した岩（<code>x</code>）と森（<code>y</code>）の割合、<code>sand</code>は砂の割合です。<code>mix(a, b, t)</code>は<code>a</code>と<code>b</code>を<code>t</code>の割合で混ぜるので、草（<code>grass</code>）の上に、森（<code>leaf</code>）、岩（<code>stone</code>）、砂（<code>beach</code>）の順に重なります</li>
      </ul>
      <Table
        label="岩・草・木・砂の塗り分け方"
        head={["塗るもの", "決め方", "ノイズで揺らす前の目安"]}
        rows={[
          ["岩", "急な所ほど増える", "傾き約46度から混ざり、約57度で岩だけになる"],
          ["森", "谷に寄せ、高いほど減らす。岩の上と波打ち際には生やさない", "谷でも尾根でもない斜面では、高さ90mから減り、450mで無くなる"],
          ["砂", "低くて、なだらかな所だけ", "高さ3mまで。7.5mまでに草へ変わる。約39度より急な所には付かない"],
          ["草", "残りの所", "森より高く、岩より緩い斜面"],
        ]}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        溝を刻むと岩が増えるのは、塗り分けが傾きを見ているためです。山の形を変えれば、色も合わせて変わります。
        岩の色は<code>rockAt</code>という関数が作ります。大きさの違う縦の割れ目を重ね、高さごとに変わる地層の色を通しています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">影・かすみ・波打ち際で、空と海につなぐ</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「色と植生」の段階では、山の影も、遠くのかすみもまだありません。山の影は、高さの画像の上をたどって求めます。
        地面の1点から太陽の方へ少しずつ進み、光の通り道が地面より低くなったら、山に遮られていると分かります。
      </p>
      <CodeBlock
        language="glsl"
        title="太陽の方へ進み、山に遮られるかを調べる"
        code={excerpt(FLIGHT.land, "// 太陽の方へ進み、山に当たるかを調べる", "return clamp(lit, 0.0, 1.0);") + "\n}"}
      />
      <ul className="list-disc pl-6 mb-6 text-muted-foreground space-y-2 leading-relaxed">
        <li><code>h</code>は調べる場所の高さ（m）、<code>uSun</code>は太陽の向き、<code>level</code>はその水平な成分の長さです</li>
        <li><code>way</code>は太陽のある方角、<code>t</code>はその方角へ進んだ距離（m）、<code>climb</code>は1m進むごとに光の通り道が上がる高さです</li>
        <li><code>at</code>は、ここでは<code>landMap</code>の高さを読む関数です。2つ目の引数は、縮めた画像の何段目を読むかの指定で、0は元の大きさです。<code>vUv</code>は画像の上の位置（0〜1）で、進んだ距離は、画像が覆う一辺<code>uLand</code>で割って足します</li>
        <li><code>over</code>は、光の通り道から地面までの高さです。負なら、山の中を通っています</li>
        <li><code>lit</code>は、太陽が見える割合です。<code>over</code>を割る数が<code>t</code>と一緒に大きくなるので、遠くの山の影ほど縁がぼけます</li>
        <li>1歩の長さを少しずつ広げ、近くは細かく、遠くは粗く調べます。56回で約6.4km先まで届きます</li>
        <li>1,100mは、元の高さの島の頂（約1,090m）より少し上です。デモの「山の高さ」（<code>uPeak</code>）を1倍より上げたときは、同じ倍率を掛けます。光の通り道がそこを越えたら、遮る山は無いので打ち切ります</li>
      </ul>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        同じように8方向の稜線の高さを調べると、その場所から空がどれだけ見えるか（<code>skySeen</code>）が求まります。囲まれた谷底ほど、空からの光が減って暗くなります。
        どちらも<code>landLight</code>に残し、天気（太陽の位置など）が変わるまで使い回します。太陽の高さが30度のとき、陸地の37％が山の影に入りました。10度まで下げると61％になります。
        影が広がる様子は、<Link href="/threejs/game-dev/overview" className="text-primary underline mx-1">ゲーム設計の全体像</Link>のデモで確かめられます。ドラッグして島の方を向き、「太陽の高さ」を下げます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        遠くの山は、間の空気が散らした光が重なって、空の色に近づきます。
      </p>
      <CodeBlock
        language="glsl"
        title="距離に応じて、水平線の空の色を混ぜる"
        code={excerpt(FLIGHT.land, "// 遠くは、間の空気でかすむ", "return mix(horizon, c, exp(") + "\n}"}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>c</code>は島の色、<code>v</code>は島からカメラへの向き、<code>dist</code>はカメラまでの距離です。<code>uFog</code>はもやの濃さ、<code>uAir</code>は「影とかすみ」の段階だけ1になる値です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>tPano</code>は、<Link href="/threejs/ocean/sky" className="text-primary underline mx-1">空と雲を計算で描く</Link>で作る、空全体の画像です。<code>skyUv</code>で方角を画像の上の位置に直し、水平線の近くの色（<code>horizon</code>）を読んで混ぜます。空が夕焼けなら、かすみも夕焼けの色になります。
        <code>textureLod</code>の最後の数は、縮めた画像の何段目を読むかの指定で、段が進むほど、ぼけた色になります。始めのほうの段を読むと、雲1つずつの明暗がかすみに写り、縦の筋が並びます。
        画像には太陽の明るさを1とした値が入っているので、<code>uSunPower</code>を掛けて、島の色と同じ単位に直します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        最後の3つの数は、赤・緑・青がかすむ速さの比で、見た目で選んだ値です。デモの始めの視点は島の中心から約4.3km離れていて、そこでは赤の約9％、青の約18％が空の色に置き換わっています。青の方が早く置き換わるので、遠い山は青みがかって見えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        海面のシェーダーには、<code>extra</code>で始まる関数を呼ぶ所が用意してあります。海だけの場面では何もしない関数が入っていて、島のデモでは、<code>SHORE_GLSL</code>にまとめた次の関数に差し替えます。海の部品を書き換えずに、島や船を足せる作りです。
        <Link href="/threejs/ocean/voyage" className="text-primary underline mx-1">船を浮かべて仕上げる</Link>で船の内側の水を捨てているのも、この仕組みです。
      </p>
      <Table
        label="島が海面のシェーダーに返す値"
        head={["差し込む関数", "島が返すもの"]}
        rows={[
          [<code>extraBody</code>, "浅瀬の色。深さに応じて、底の砂の色を透かす"],
          [<code>extraFoam</code>, "打ち寄せる泡。同じ深さに沿って並べ、岸へ動かす"],
          [<code>extraReflection</code>, "海に映る島の色。反射した光の道を、高さの画像と比べながら進む"],
          [<code>extraShadow</code>, "海に落ちる山の影"],
          [<code>extraHole</code>, "海を描かない場所。島の内側にあたる"],
        ]}
      />
      <CodeBlock
        language="glsl"
        title="浅瀬で、底の砂を透かす"
        code={excerpt(FLIGHT.land, "// 浅い所は底の砂が透ける", "return mix(body, sand * light * 0.75, pass);") + "\n}"}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>d</code>は水の深さ（m）、<code>body</code>は水の色、<code>light</code>は水に入る光、<code>ripple</code>は砂の色のむらです。<code>pass</code>が、底の砂から戻ってくる光の割合を、赤・緑・青の順に表します。
        水は赤い光から先に吸うので、深さ1mでは赤の54％と青の93％が残り、5mでは赤の約5％と青の69％になります。波打ち際から沖へ向かって、砂の色が青緑に変わるのは、この差によるものです。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">近くだけを細かく描く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        細かい形が見えるのは、カメラの近くだけです。島を一辺500mの区画に分け、カメラから遠い区画ほど粗い網に取り替えます。この切り替えをLOD（Level of Detail）と呼びます。
        この節の数は、標準の画質のものです。スマートフォンなどでは、どの網も約2.7倍粗くし、木も減らします。
      </p>
      <Table
        label="距離ごとの、地面の網の細かさ"
        head={["区画の中心までの距離", "網の間隔", "1区画の三角形"]}
        rows={[
          ["900mまで", "約3.9m", "約33,800枚"],
          ["1,900mまで", "約7.8m", "約8,700枚"],
          ["3,800mまで", "約15.6m", "約2,300枚"],
          ["それより遠く", "約31.3m", "約650枚"],
        ]}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        三角形の合計は、すべての区画をいちばん細かい網にすると約1,095万枚です。デモの始めの視点で切り替えると、約93万枚になります（どちらも画面の外の区画を含みます）。
        区画の網は平らなまま使い回し、高さは頂点シェーダーが画像から読みます。
      </p>
      <CodeBlock
        language="glsl"
        title="平らな網の頂点を、画像の高さまで持ち上げる"
        code={excerpt(FLIGHT.land, "vec4 w = modelMatrix * vec4(position, 1.0);", "vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>landAt</code>は、場所と、縮めた画像の段を渡して<code>landMap</code>を読む関数、<code>vW</code>は、色を塗る計算へ渡す位置です。<code>position.y</code>は、ふつうの頂点では0、区画の縁に足した頂点では-1にしてあります。
        細かさの違う区画が隣り合うと、粗い側に無い頂点の分だけ縁の高さが食い違い、すき間が空きます。いちばん粗い組み合わせの境目では、食い違いは平均で約3.5mありました。縁を40m下へ折り返して、すき間の奥が見えないようにします。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        木を1本ずつ別の<code>Mesh</code>にすると、木の数だけ描画命令（ドローコール）が増えます。インスタンス描画は、1つの形を、位置などの値だけを変えながら、1回の命令で何個も描く仕組みです。
      </p>
      <CodeBlock
        language="javascript"
        title="カメラの周りのマス目を、木の数だけ用意する"
        code={excerpt(FLIGHT.land, "const cells = [];", "trees.setAttribute('at'")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>trees</code>は<code>InstancedBufferGeometry</code>、<code>ball</code>はでこぼこにした球（葉の茂み）、<code>p</code>はその頂点の位置です。<code>at</code>には、カメラを中心にしたマス目の番号を入れます。
        一辺に84本（<code>TREE_SIDE</code>）ずつ並べるので、84×84＝7,056本を1回の描画命令で描きます。木の場所は、頂点シェーダーが番号から決めます。
      </p>
      <CodeBlock
        language="glsl"
        title="マス目の番号から、木の場所と地面の高さを決める"
        code={excerpt(FLIGHT.land, "ivec2 cell = ivec2(floor(cameraPosition.xz / TREE_CELL))", "vec4 m = landAt(q, 0.0);")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>hash3</code>は、番号から決まった乱数を作る関数、<code>TREE_CELL</code>はマスの一辺（11m）です。同じマスの木はいつも同じ場所に立ち、カメラが動いても、JavaScriptから送り直すデータはありません。
        森でない場所の木は、ここで読んだ<code>m</code>から割合を求めて消します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        立体の木が立つのは、カメラから462mまでです。それより遠くの森は、地面の色に、丸い樹冠（葉の茂った部分）の模様を描いて表します。模様の位置は木と同じ乱数で決め、木は遠ざかるほど縮めて、模様へ引き継ぎます。
        デモの始めの視点では、見えている森はすべて模様です。ドラッグで視点を低くして近づくと、手前の斜面から立体の木に変わります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">React Three Fiberで書くとき</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        このページのプレビューは、素のThree.jsで動いています。React Three Fiberで書くときも、高さの出どころを1つにまとめる考え方は同じです。
        次の例では、<code>heightAt</code>だけが高さを決め、地面も木もこの関数から高さを受け取ります。
      </p>
      <CodeBlock language="tsx" title="Island.tsx（前半）：地面の網を1回だけ作る" code={R3F_GROUND} />
      <CodeBlock language="tsx" title="Island.tsx（後半）：木を1回の描画命令で描く" code={R3F_TREES} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>{"<Canvas>"}</code>の中に、光と一緒に<code>{"<Ground />"}</code>と<code>{"<Trees />"}</code>を並べると動きます。網を作る<code>useMemo</code>と、木を置く<code>useLayoutEffect</code>は、始めに1回だけ動きます。
        <code>{"<coneGeometry>"}</code>のようにJSXで書いた形は、画面から外すとReact Three Fiberが片付けます。<code>useMemo</code>で作って渡した形は片付かないので、自分で<code>dispose()</code>を呼びます。
        機体の判定では、<code>useFrame</code>の中で<code>heightAt(x, z)</code>を呼び、機体の高さと比べます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この例の頂点は約2万6千個なので、JavaScriptで計算しています。デモの画像は1枚で約419万画素あり、ここまで増えたらGPUに任せます。
        <code>WebGLRenderTarget</code>を<code>useMemo</code>で用意し、<code>useLayoutEffect</code>の中で1回だけ描くと、毎フレームの処理は増えません。
        描いた高さの画像は、<code>meshStandardMaterial</code>の<code>displacementMap</code>（頂点を動かす）と<code>bumpMap</code>（陰影を付ける）に渡せます。
      </p>

      <div className="mt-8">
        <CodingChallenge
          title="なめらかな丘を、岩山に変える"
          description="島の高さは、heightAtの中でノイズを段ごとに重ねて決めています。いまは2段目からの高さが0なので、なめらかな丘です。印の付いた行を、sizeとhighをそれぞれ「/=」で2で割る形に書き換えて、細かい段が重なった岩山にしてください。急な所は岩の色に塗られるので、形が変わると色も変わります。"
          preview
          edits={["high = 0;"]}
          initialCode={`const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcddde3);
scene.fog = new THREE.Fog(0xcddde3, 14, 70);
const camera = new THREE.PerspectiveCamera(
  32, window.innerWidth / window.innerHeight, 0.1, 200,
);
camera.position.set(3.4, 3.8, 12.4).multiplyScalar(Math.max(1, 1.25 / camera.aspect));
camera.lookAt(0, 0.9, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// なめらかなノイズ（-1〜1）。マス目の角に乱数を置き、間をなめらかに混ぜる
const { lerp, smoothstep } = THREE.MathUtils;
const dice = (i, j) => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};
function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z);
  const u = smoothstep(x - i, 0, 1), v = smoothstep(z - j, 0, 1);
  return lerp(
    lerp(dice(i, j), dice(i + 1, j), u),
    lerp(dice(i, j + 1), dice(i + 1, j + 1), u),
    v,
  );
}
// 中央が高い島に、ノイズを段ごとに重ねる。sizeはノイズの1マスの大きさ、highは高さ
function heightAt(x, z) {
  let h = 4 * Math.exp(-(x * x + z * z) / 16) - 1.3, size = 4, high = 1.2;
  for (let n = 0; n < 6; n++) {
    h += noise(x / size + n * 7, z / size) * high;
    high = 0;   // 次の段のために、sizeもhighも2で割る形に書き換える
  }
  return h;
}

const geo = new THREE.PlaneGeometry(14, 14, 220, 220).rotateX(-Math.PI / 2);
const pos = geo.attributes.position, colors = [], c = new THREE.Color();
for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
geo.computeVertexNormals();
// 急な所は岩、低い所は砂、残りは草
const grass = new THREE.Color(0x66803f), rock = new THREE.Color(0x877f77);
const sand = new THREE.Color(0xdccba4);
for (let i = 0; i < pos.count; i++) {
  c.copy(grass).lerp(rock, smoothstep(1 - geo.attributes.normal.getY(i), 0.24, 0.4));
  c.lerp(sand, 1 - smoothstep(pos.getY(i), 0.1, 0.25));
  colors.push(c.r, c.g, c.b);
}
geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
const land = new THREE.Mesh(
  geo,
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
);
const sea = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0x4a8a9a, roughness: 0.4 }),
);
land.castShadow = land.receiveShadow = sea.receiveShadow = true;

const sun = new THREE.DirectionalLight(0xffeed6, 3.4);
sun.position.set(-9, 6, 3.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
sun.shadow.normalBias = 0.03;
scene.add(land, sea, sun, new THREE.HemisphereLight(0xd6e6f2, 0x6b6350, 1.2));
renderer.render(scene, camera);`}
          answer={`size /= 2; high /= 2;`}
          keywords={["size /= 2", "high /= 2"]}
          hints={[
            "sizeはノイズの1マスの大きさです。2で割ると、次の段の細かさが2倍になります",
            "highは、その段で足す高さです。2で割ると、細かい段ほど低くなり、元の島の形が残ります",
          ]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="地面の頂点を、シェーダーのノイズで上下させました。機体の接触は、同じ式をJavaScriptに書き写して判定しています。飛んでみると、何も無い所でぶつかったり、山を通り抜けたりします。いちばん確かな直し方はどれでしょうか？"
          options={[
            { label: "接触したと見なす距離を広げる" },
            { label: "JavaScriptの式を、シェーダーと同じ32ビットの小数で計算し直す" },
            { label: "高さを1枚の画像に残し、地面の頂点も接触の判定も、その画像から高さを引く", correct: true },
          ]}
          explanation="式を書き写しても、GPUとJavaScriptでは小数の桁数やsinの計算が違うため、乱数を作る式の結果は簡単に変わります。sinで作る0〜1の乱数を、32ビットと64ビットで計算して比べると、1万マスのうち約3分の2で、値が0.1以上違いました。後から片方の式だけを直す事故も起こります。高さの出どころを1つにすると、どちらも同じ地面を見ます。"
        />
      </div>
    </PageLayout>
  );
}
