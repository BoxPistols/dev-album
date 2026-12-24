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
import { FLIGHT, flightDemo } from "@/features/threejs/flight";
import { SEA } from "@/features/threejs/sea";

const DEMO = flightDemo("aircraft");
/** 作り込みの段階。並びの番号を、stepとしてデモに渡す */
const STEPS = ["箱と円柱", "断面をつないだ形", "塗装と映り込み"] as const;

export default function AircraftPage() {
  const [step, setStep] = useState(2);
  // 姿勢（度）。機首上げ・右への傾き・右への向きが正
  const [pitch, setPitch] = useState(0);
  const [roll, setRoll] = useState(0);
  const [yaw, setYaw] = useState(0);
  const [power, setPower] = useState(60);

  return (
    <PageLayout>
      <h1 className="mb-6">飛行機モデルと操作</h1>

      <WhyNowBox tags={["軸と回す順番", "断面をつなぐ", "動く舵", "キー入力"]}>
        <p>
          後ろから追う視点では、自分の機体がいつも画面の中央近くに映ります。ほかのどの物より長く見られるので、形と質感の粗さが目立ちます。
          このページでは、外部の3Dモデルを使わずに、断面の寸法と翼の式から機体を組み立てます。
        </p>
        <p>
          もう1つの主題は、向きの扱いです。前をどの軸にするか、どの順に回すかを先に決めておくと、飛び方・カメラ・計器を同じ約束の上で書けます。
          後半では、舵とプロペラを動かし、操縦のキーを受け取るところまで進みます。
        </p>
      </WhyNowBox>

      <Demo
        title="機体の作り込みを、3段階で見る"
        code={DEMO}
        height={460}
        params={{ step, pitch, roll, yaw, power }}
        controls={
          <>
            <div role="group" aria-label="作り込みの段階" className="flex flex-wrap gap-2">
              {STEPS.map((label, index) => (
                <Toggle key={label} label={label} value={step === index} onChange={() => setStep(index)} />
              ))}
            </div>
            <ParameterSlider label="上下の向き" value={pitch} min={-30} max={30} step={1} unit="度" onChange={setPitch} />
            <ParameterSlider label="傾き" value={roll} min={-60} max={60} step={1} unit="度" onChange={setRoll} />
            <ParameterSlider label="左右の向き" value={yaw} min={-45} max={45} step={1} unit="度" onChange={setYaw} />
            <ParameterSlider label="出力" value={power} min={0} max={100} step={5} unit="％" onChange={setPower} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「箱と円柱」は、おおまかな大きさを決めるための機体です。「断面をつないだ形」では塗装が消え、形だけを確かめられます。
        姿勢のスライダーを大きく動かすと、機体が向きを変えている間だけ、翼と尾翼の後ろの舵が動きます。
        出力を30％以下にすると、プロペラの円盤の中に羽根が現れます。ドラッグで見回せて、下からも見られます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">軸を決めて、回す順番を選ぶ</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        前・上・左をどの軸に割り当てるかで、後の計算の符号が決まります。このゲームは、機首を+z、上を+y、左の翼を+xとし、長さの単位をmにしています。
        Three.jsの<code>lookAt</code>は、カメラとライトを除いて物の+zを相手へ向けるので、機首を+zにしておくとそのまま使えます。
      </p>
      <CodeBlock language="javascript" title="画面の操作から、機体の姿勢へ" code={excerpt(FLIGHT.aircraftDemo, "craft.rotation.set(")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>craft</code>は機体、<code>now</code>はいまの姿勢で、<code>pitch</code>が上下の向き、<code>yaw</code>が左右の向き、<code>roll</code>が傾きです。画面の操作は、機首上げ・右への傾き・右への向きを正にしています。
        Three.jsの回転は、軸の矢印の先から見て反時計回りが正です。xの正は機首下げ、yの正は左向き、zの正は右への傾きになるので、上下と左右の符号だけを裏返します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        4つ目の<code>'YXZ'</code>が、回す順番です。縦の軸（Y）で向きを変え、左右の翼を通る軸（X）で機首を上げ下げし、胴体を通る軸（Z）で傾けます。
        後に回す軸は、先の回転と一緒に動きます。向きを変えた後の翼の軸で機首を上げるので、どちらを向いていても機首が上がります。
        順番の指定を省くと<code>'XYZ'</code>です。同じ角度のまま、順番だけを変えて計算すると、結果は次のように分かれます。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="回す順番ごとの、機体の向き">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">操作</th><th className="p-2 text-left"><code>'YXZ'</code></th><th className="p-2 text-left"><code>'XYZ'</code>（既定）</th><th className="p-2 text-left"><code>'ZYX'</code></th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">左へ90度向けて、機首を20度上げる</td><td className="p-2">機首が20度上を向く</td><td className="p-2">機首は水平のまま、左の翼が20度下がる</td><td className="p-2">機首が20度上を向く</td></tr>
            <tr className="border-t border-border"><td className="p-2">左へ90度向けて、右へ60度傾ける</td><td className="p-2">左の翼が60度上がる</td><td className="p-2">左の翼が60度上がる</td><td className="p-2">翼は水平のまま、機首が60度上を向く</td></tr>
            <tr className="border-t border-border"><td className="p-2">真後ろへ向けて、機首を20度上げる</td><td className="p-2">機首が20度上を向く</td><td className="p-2">機首が20度下を向く</td><td className="p-2">機首が20度上を向く</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>'XYZ'</code>では、上下の回転が世界のx軸の周りに掛かります。左へ90度向いた機体は胴体がx軸に重なるので、機首は上がらず、機体が傾きます。
        傾きを先に回す<code>'ZYX'</code>では、傾けたつもりの分が機首の上げ下げに変わります。
        1つの軸だけを動かしている間は、どの順番でも同じ姿勢です。確かめるときは、横を向かせてから機首を上げ、傾けます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">胴体は、断面を並べてつなぐ</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        最初は箱と円柱で組み、おおまかな大きさと位置を決めます。胴体と機首に使う円柱と円錐は、作った直後に寝かせます。
      </p>
      <CodeBlock language="javascript" title="箱と円柱の機体の、胴体と機首" code={excerpt(FLIGHT.aircraftDemo, "const body = new THREE.CylinderGeometry", "const nose =")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>CylinderGeometry</code>は、y軸に沿って立った形で作られます。引数は、上の面の半径、下の面の半径、高さ、周りの分割数の順です。
        X軸の周りに90度回すと、上の面が+z、つまり機首の側へ倒れます。Z軸の周りに90度回すと、円柱は寝ますが、上の面は-xを向きます。胴体が翼と同じ左右の向きに並ぶ、よくある間違いです。
        <code>rotateX</code>は頂点そのものを動かし、メッシュの<code>rotation</code>は0のまま残します。寝かせるための回転が、後で付ける姿勢と混ざりません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        円柱で変えられるのは、両端の太さだけです。機首が太く、尾部へ向かって細くなり、腹の側が持ち上がる形にするには、位置ごとに断面（機体を輪切りにした形）を決めて、間をつなぎます。
      </p>
      <CodeBlock language="javascript" title="断面の表と、断面の縁の1点" code={excerpt(FLIGHT.plane, "const bodyShape = curve([", "return [x, y, z];") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        表の1行が、1つの断面です。前後の位置z、幅の半分、上の線の高さ、下の線の高さ、角ばり具合の順に並びます。行と行の間は、<code>curve</code>が埋めます。
        両隣の行も読んで曲線でつなぐ補間（Catmull-Romスプライン）なので、行の間隔がそろっていれば、輪郭の傾きが行の所でつながります。
        1mおきの行を直線でつなぐと、下の線は行の所で2〜5度ずつ折れます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>bodyPoint</code>は、断面を1周する位置<code>turn</code>（0〜1）から、縁の1点を求めます。<code>push</code>は、sinとcosの値を「2÷角ばり具合」の累乗にする関数です。
        角ばり具合が2なら楕円のままで、大きいほど四隅が張り出します。この形を超楕円と呼びます。いちばん角ばった2.5の断面では、斜めの所が楕円より約7％外へ出ます。
      </p>
      <CodeBlock
        language="javascript"
        title="点を格子に並べて面を張る道具と、胴体での使い方"
        code={excerpt(SEA.tools, "function surface(", "return g;") + "\n}\n" + excerpt(FLIGHT.plane, "const skin = surface(", ");")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>surface</code>は、2つの数<code>u</code>と<code>v</code>から点を返す関数を受け取り、頂点を並べて作る形（<code>BufferGeometry</code>）を返します。胴体では、<code>u</code>が機首から尾部まで（<code>along</code>でz座標に直します）、<code>v</code>が断面の1周です。
        となり合う4点を三角形2枚でつなぎ、<code>computeVertexNormals</code>で頂点の法線（面がどちらを向くかを表す矢印）を求めます。周りの三角形の平均になるので、平らな三角形を並べた面でも、陰影が続いて見えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        点の後ろに2つ足した値は、模様を貼る位置（UV）です。<code>skip</code>がtrueを返した四角は張りません。操縦席の内側かどうかを調べる<code>inCockpit</code>を渡して、穴を開けています。
        前後を200、1周を96に分けたこの胴体は、三角形が約3万6千枚です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        断面の1周の始まりと終わりには、同じ位置に別々の頂点が並びます。法線を平均する相手が違うので、陰影に筋が出ることがあります。
        <code>turn</code>の0を真下にしているのは、この継ぎ目を目に入りにくい所へ置くためです。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">翼は、翼型の式から作る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        翼も、断面を並べてつなぐ作り方は同じです。断面には、翼を前から後ろへ切った形（翼型）を使います。
        NACA（アメリカ航空諮問委員会）の4桁系列は、前の縁が丸く、後ろの縁が薄い翼型を、短い式で表したものです。
      </p>
      <CodeBlock language="javascript" title="翼型の厚みと反り" code={excerpt(FLIGHT.plane, "// 厚みの半分。NACA", ": (m / (1 - p) ** 2)")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>x</code>は前の縁が0、後ろの縁が1です。<code>thicknessAt</code>が返すのは厚みの半分で、<code>t</code>は翼の前後の幅に対する厚みの割合です。いちばん厚い所は、前の縁から30％の位置に来ます。
        <code>camberAt</code>は反り（上の面と下の面の、真ん中を通る線のふくらみ）で、主翼では幅の2.2％を、前の縁から40％の位置に置いています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        最後の係数は、元の式では0.1015です。部品では0.1036に変えて、後ろの縁の厚みを0にしています。
        元のままだと、幅1.4m・厚み13％の所で、上の面と下の面の間に約4mmのすき間が残ります。
      </p>
      <CodeBlock language="javascript" title="付け根から先まで、位置・幅・厚みを決める" code={excerpt(FLIGHT.plane, "const tipRound =", "thick: lerp(0.155, 0.105, s)") + "\n    };\n  },\n};"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>at(s)</code>は、付け根（0）から先（1）までの位置を受け取り、前の縁の位置（<code>y</code>・<code>z</code>）、前後の幅（<code>chord</code>）、厚みの割合（<code>thick</code>）を返します。<code>root</code>は胴体の中心から付け根までの距離、<code>span</code>は付け根から先までの長さ、<code>camber</code>は反りの大きさです。
        <code>lerp(a, b, s)</code>は、<code>a</code>から<code>b</code>へ、<code>s</code>の割合だけ進んだ値を返します。
        先へ行くほど細く薄くしていて、<code>s</code>が0.2の所で幅1.63m・厚み23.7cm、0.87の所で幅1.12m・厚み12.5cmです。
        <code>tipRound</code>は先の12％を丸く絞る倍率で、<code>flare</code>は付け根だけを広げて、胴体とのつなぎ目をなだらかにします。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        面を張るときは、下の面の後ろの縁から前の縁を回り、上の面の後ろの縁まで、点を一続きに並べます。前の縁は曲がりが急なので、cosを使って点を寄せています。
        片面を28に分けたとき、前の縁のとなりの点は、等間隔なら幅の3.6％、cosなら0.3％の所に来ます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">塗装と金属を、実物の見え方に寄せる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        質感を主に決めるのは、金属かどうか（<code>metalness</code>）、粗さ（<code>roughness</code>）、クリアコート（<code>clearcoat</code>。塗装の上に重ねた透明な層）の3つです。
        <code>metalness</code>は金属なら1、それ以外は0にし、間の値は錆びた金属のような場合に使います。表の数値は、この決まりの中で、見た目に合わせて選んだものです。クリアコートは、表の中では外板の塗装だけに付けています。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">部分</th><th className="p-2 text-left">金属かどうか</th><th className="p-2 text-left">粗さ</th><th className="p-2 text-left">ねらい</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">外板の塗装</td><td className="p-2">0</td><td className="p-2">0.34</td><td className="p-2">クリアコート（0.9）を付け、色の上に、つやのある層の映り込みを重ねる</td></tr>
            <tr className="border-t border-border"><td className="p-2">機首の縁（磨いた金属）</td><td className="p-2">1</td><td className="p-2">0.12</td><td className="p-2">空と海をはっきり映す</td></tr>
            <tr className="border-t border-border"><td className="p-2">シリンダー（鋼）</td><td className="p-2">1</td><td className="p-2">0.35</td><td className="p-2">映り込みをぼかす</td></tr>
            <tr className="border-t border-border"><td className="p-2">排気管（焼けた金属）</td><td className="p-2">0.85</td><td className="p-2">0.55</td><td className="p-2">暗い色で、にぶく光らせる</td></tr>
            <tr className="border-t border-border"><td className="p-2">座席の革</td><td className="p-2">0</td><td className="p-2">0.6</td><td className="p-2">映り込みを目立たせない</td></tr>
          </tbody>
        </table>
      </div>
      <CodeBlock language="javascript" title="色の画像と凹凸の画像を、同じ関数で描く" code={excerpt(FLIGHT.plane, "const painted =", "});")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>canvasTexture</code>は2Dのcanvasに描いた絵をテクスチャにする道具、<code>glossy</code>はクリアコート付きの<code>MeshPhysicalMaterial</code>を作る道具です。
        絵を描く関数<code>art</code>を2回呼び、4つ目の引数がfalseなら色、trueなら凹凸を描かせます。同じ座標で描くので、外板の継ぎ目の線と鋲が、2枚でずれません。
        凹凸の画像は、灰色が平らな所、暗い所がへこみです。色ではなく高さを表すので、<code>NoColorSpace</code>を指定してsRGBからの変換を止めます。変わるのは光の当たり方だけで、形は平らなままです。
      </p>
      <CodeBlock language="javascript" title="空と海を、機体に映す" code={excerpt(SEA.model, "function updateEnvironment() {", "scene.environment = environment.texture;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        つやは、映る物があって初めて見えます。太陽の光だけで金属の球（粗さ0.12）を描くと、球の約8割がほぼ黒くなります。
        そこで、空と海の色を計算するシェーダー（GPUで動くプログラム）の<code>envPass</code>を使い、1枚の横長の画像<code>envImage</code>に描きます（<code>drawPass</code>）。それを<code>PMREMGenerator</code>（<code>pmrem</code>）で粗さごとにぼかした画像へ変えて、<code>scene.environment</code>（場面の物に映り込む景色）に入れます。空の色の求め方は、<Link href="/threejs/ocean/sky" className="text-primary underline mx-1">空と雲を計算で描く</Link>にまとめています。
        金属も塗装も、自分の粗さに合ったぼけ具合の空を映します。描き直すのは、天気か太陽の位置が変わったときだけです。
      </p>
      <CodeBlock language="javascript" title="風防のガラス" code={excerpt(FLIGHT.cockpit, "const glassy =", "});")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ふつうの半透明は、素材の色に<code>opacity</code>を掛けてから重ねるので、映り込みまで薄くなります。実物のガラスでは、向こうが透けて見える所でも、映り込みは明るいままです。
        そこで、素材の色を黒にして映り込みだけを残します。その映り込みはそのまま足し（<code>OneFactor</code>）、向こうの景色だけを<code>opacity</code>の16％分暗くします（<code>OneMinusSrcAlphaFactor</code>）。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        風防の奥の計器盤は、2Dのcanvasに目盛りと針を描き、平らな面に貼ったものです。このデモでは決まった値で止めてあります。
        <Link href="/threejs/game-dev/camera" className="text-primary underline mx-1">カメラ追従と視点切替</Link>
        のページで操縦席の視点を選ぶと、飛び方の計算から届く値で毎フレーム描き直します。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">舵とプロペラを動かす</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        舵は、翼の後ろにある動く部分です。翼の形から後ろだけを切り出し、蝶番（ちょうつがい）の端が原点に来るようにずらして、グループに入れます。グループを回すだけで、蝶番の軸の周りに動きます。
      </p>
      <CodeBlock language="javascript" title="舵を切り出し、蝶番の軸の周りに回す" code={excerpt(FLIGHT.plane, "const from = at(s0);", "return (angle) =>")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>at</code>は蝶番の線の上の点を返す関数、<code>s0</code>と<code>s1</code>は舵の両端、<code>cut</code>は蝶番の前後の位置です。<code>wingPiece</code>は、翼（<code>spec</code>）のうち指定した範囲だけの面を張り、<code>addTo</code>は、形と素材からメッシュを作って親に加えます。
        両端を結ぶ向きを、回転の軸にします。<code>side</code>は左の翼が1、右の翼が-1で、どちらの翼でも、角度の正が後ろの縁の上がる向きになります。
        翼は先へ行くほど細いので、主翼の蝶番は、左右の軸から約7度ずれています。x軸の周りに回すと、いっぱいに切ったときに、舵の外側の端が翼から約6cm離れます。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">操縦</th><th className="p-2 text-left">舵の動き（最大の角度）</th><th className="p-2 text-left">機体に起きること</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">機首を上げる</td><td className="p-2">水平尾翼の昇降舵が、左右とも上がる（約22度）</td><td className="p-2">尾部が押し下げられ、機首が上がる</td></tr>
            <tr className="border-t border-border"><td className="p-2">右へ傾ける</td><td className="p-2">主翼の補助翼が、右は上がり、左は下がる（約18度）</td><td className="p-2">右の揚力が減り、左の揚力が増える</td></tr>
            <tr className="border-t border-border"><td className="p-2">機首を左へ振る</td><td className="p-2">垂直尾翼の方向舵が、左へ出る（約24度）</td><td className="p-2">尾部が右へ押され、機首が左を向く</td></tr>
          </tbody>
        </table>
      </div>
      <CodeBlock language="javascript" title="操縦の量から、舵の角度を決める" code={excerpt(FLIGHT.plane, "function poseControls(", "turnPropeller(power, dt);") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>moveAileron</code>は補助翼（<code>[0]</code>が左、<code>[1]</code>が右）、<code>moveElevator</code>は左右の昇降舵、<code>moveRudder</code>は方向舵を動かします。どれも、1つ前のコードが最後に返す、角度を渡すと舵が回る関数です。
        <code>pitch</code>・<code>roll</code>・<code>yaw</code>は、上下・傾き・左右の操縦の量を-1〜1で表したもので、機首上げ・右への傾き・左への向きが正です。掛けている0.32などが最大の角度（ラジアン）で、動く向きは実物に合わせ、大きさは見た目で選んでいます。
        <Link href="/threejs/game-dev/physics" className="text-primary underline mx-1">飛行物理シミュレーション</Link>
        の計算は、舵の角度を使いません。舵は、いま機体をどう動かしているかを見せる表示です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        プロペラは、実物の速さで回すと、画面での見え方が変わります。実在する9気筒の星形エンジンR-985には、離陸のときに毎分2,300回転し、減速せずにプロペラを回す型があります。
      </p>
      <InfoBox type="info" title="計算では前へ、画面では逆へ回って見える">
        <p>
          仕様では毎分2,300回転で前へ回していても、1秒に60回描く画面では、1フレームに10度ずつ逆へ回って見えることがあります。
          理由は、画面が1/60秒ごとの姿だけを映し、羽根が3枚のプロペラは120度ごとに同じ形になるためです。1フレームに進む230度は、同じ形に戻る240度の10度手前です。
        </p>
      </InfoBox>
      <div className="overflow-x-auto mt-6 mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">毎分の回転数</th><th className="p-2 text-left">1フレームに進む角度（1秒に60回描くとき）</th><th className="p-2 text-left">羽根3枚をそのまま描いたとき</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">約229（デモの出力60％）</td><td className="p-2">約23度</td><td className="p-2">前へ回って見える</td></tr>
            <tr className="border-t border-border"><td className="p-2">約325（デモの出力100％）</td><td className="p-2">約32度</td><td className="p-2">前へ回って見える</td></tr>
            <tr className="border-t border-border"><td className="p-2">600</td><td className="p-2">60度</td><td className="p-2">前へも逆へも、同じだけ進んで見える</td></tr>
            <tr className="border-t border-border"><td className="p-2">2,300</td><td className="p-2">230度</td><td className="p-2">10度ずつ逆へ回って見える</td></tr>
            <tr className="border-t border-border"><td className="p-2">2,400</td><td className="p-2">240度</td><td className="p-2">止まって見える</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        デモでは、回転を実物の数分の1に抑えたうえで、速いときは羽根を薄い円盤に置き換えています。
      </p>
      <CodeBlock language="javascript" title="速さに合わせて、羽根と円盤を入れ替える" code={excerpt(FLIGHT.plane, "function turnPropeller(", "blades.visible = fast < 0.95;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>speed</code>は1秒に回る角度（ラジアン）です。<code>fast</code>は、<code>speed</code>が8から18へ上がる間に0から1になる値で、円盤（<code>blurDisc</code>）の濃さに使います。
        濃さが0.95を超えたら、羽根（<code>blades</code>）を消します。出力では約31％の所です。
        円盤が向こうの景色を隠す割合は、その半径で羽根3枚が占める割合をもとに決めています。付け根に近い半径0.4mでは約20％、先の1.18mでは約7％で、外側ほど薄くなります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">操縦のキーを、位置で受け取る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <Link href="/threejs/game-dev/hud-gameloop" className="text-primary underline mx-1">HUD・スコア・ゲームループ</Link>
        のページでは、矢印キーかWASDで操縦します。キーの判定には、入力される文字の<code>e.key</code>ではなく、キーの物理的な位置を表す<code>e.code</code>を使います。理由は2つあります。
      </p>
      <ul className="list-disc pl-6 mb-6 text-muted-foreground space-y-2 leading-relaxed">
        <li>
          配列が違っても、同じ位置で操縦できます。フランスなどで使われるAZERTY配列では、QWERTYのAの位置にQ、Wの位置にZがあります。
          <code>e.key</code>の文字で判定すると、AとWが別の段へ離れて、4つのキーの並びが崩れます。<code>e.code</code>なら、どちらの配列でも同じ位置のキーが<code>'KeyA'</code>と<code>'KeyW'</code>です
        </li>
        <li>
          Shiftと一緒に押せます。このゲームはShiftで加速します。加速しながらAを押すと、<code>e.key</code>は大文字の<code>'A'</code>に変わりますが、<code>e.code</code>は<code>'KeyA'</code>のままです
        </li>
      </ul>
      <CodeBlock
        language="javascript"
        title="押されているキーを集めておき、毎フレーム読む"
        code={[
          excerpt(FLIGHT.game, "const KEY = {", "const keys = new Set();"),
          excerpt(FLIGHT.game, "window.addEventListener('keyup'", "window.addEventListener('blur'"),
          excerpt(FLIGHT.game, "const want = {", "return want;") + "\n}",
        ].join("\n\n")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        canvasの<code>keydown</code>で<code>KEY[e.code]</code>が見つかったら、集合の<code>keys</code>に加え、<code>preventDefault</code>で矢印キーのスクロールを止めます。
        <code>keydown</code>のたびに機体を動かさないのは、押し続けたときに繰り返し届く間隔が、OSの設定で決まるためです。集合を毎フレーム読む形なら、どの環境でも同じ速さで傾きます。
        押したままページのボタンや別のウィンドウへ移ると<code>keyup</code>が届かないので、<code>blur</code>で集合を空にします。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>readInput</code>は、2つのキーの差から-1〜1の値を作ります。<code>held</code>は、そのキーが押されていれば1、いなければ0を返すので、両方を押すと打ち消し合います。<code>clamp</code>は、値を範囲の中に収めます。<code>stick</code>は、画面をドラッグした量です。
        掛けている1.2と0.55は、いっぱいに倒したときの傾き（約69度）と上昇の角度（約32度）をラジアンで表した値で、操縦しやすさから選んでいます。飛び方の計算は左への傾きを正にしているので、このページのデモとは符号が逆です。
      </p>
      <InfoBox type="info" title="スマートフォンの画面のキーボードでは、位置が分からないことがある">
        <p>
          仕様では、<code>e.code</code>は押したキーの位置を表します。実際には、AndroidのChromeとFirefoxで空文字になることがあります（MDNの互換性データによる）。
          理由は、画面に出るキーボードの並びが、実物のキーボードと対応するとは限らないためです。指で操縦する人のために、ドラッグのような別の操作を用意します。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">React Three Fiberで書くとき</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        このページのプレビューは、素のThree.jsで動いています。React Three Fiber（R3F）では、キーの受け取りをフックに、形をJSXに、毎フレームの動きを<code>useFrame</code>に分けます。まず、押されているキーを集めるフックです。
      </p>
      <CodeBlock
        language="tsx"
        title="useHeldKeys.ts"
        code={`import { useEffect, useRef } from "react";

// いま押されているキーの位置（KeyboardEvent.code）を集めておく
export function useHeldKeys() {
  const held = useRef(new Set<string>());
  useEffect(() => {
    const keys = held.current;
    const down = (event: KeyboardEvent) => keys.add(event.code);
    const up = (event: KeyboardEvent) => keys.delete(event.code);
    const clear = () => keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);
  return held;
}`}
      />
      <CodeBlock
        language="tsx"
        title="Aircraft.tsx（<Canvas>の中に置く）"
        code={`import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useHeldKeys } from "./useHeldKeys";

// 胴体の輪郭。[半径, 高さ]を尾部から機首へ並べ、曲線でつなぐ
const POINTS = [[0.02, -4.2], [0.36, -2], [0.6, 0], [0.62, 1.8], [0.4, 3.2], [0, 3.6]];
const OUTLINE = new THREE.SplineCurve(
  POINTS.map(([r, y]) => new THREE.Vector2(r, y)),
).getPoints(60);
const PAINT = { color: "#e9e7df", roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.06 };
// 2つのキーから、操縦の量（-1〜1）を求める。両方を押すと0
const lever = (keys: Set<string>, plus: string, minus: string) =>
  Number(keys.has(plus)) - Number(keys.has(minus));

export function Aircraft() {
  const craft = useRef<THREE.Group>(null);
  const held = useHeldKeys();

  useFrame((_, delta) => {
    if (!craft.current) return;
    const { rotation } = craft.current;
    const near = 1 - Math.exp(-delta * 5); // 0.2秒で、残りの差の約63％を縮める
    // Wで機首を上げ、Dで右へ傾ける
    rotation.x += (lever(held.current, "KeyS", "KeyW") * 0.4 - rotation.x) * near;
    rotation.z += (lever(held.current, "KeyD", "KeyA") * 0.9 - rotation.z) * near;
  });

  return (
    <group ref={craft} rotation-order="YXZ">
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <latheGeometry args={[OUTLINE, 48]} />
        <meshPhysicalMaterial {...PAINT} />
      </mesh>
      <mesh position={[0, -0.25, 0.7]} castShadow>
        <boxGeometry args={[9.6, 0.14, 1.5]} />
        <meshPhysicalMaterial {...PAINT} />
      </mesh>
    </group>
  );
}`}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>latheGeometry</code>は、輪郭の線をy軸の周りに回して面を作ります。円柱と同じく立った形でできるので、胴体のメッシュだけをX軸の周りに90度寝かせます。
        姿勢は外側の<code>group</code>に付け、<code>rotation-order</code>で回す順番を決めます。押されているキーを<code>useState</code>ではなく<code>useRef</code>に入れ、姿勢も<code>ref</code>から直接書き換えるのは、毎フレームの再レンダリングを避けるためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        断面が円ではない胴体は、<code>surface</code>と同じ関数で<code>BufferGeometry</code>を作ります。<code>useMemo</code>で1度だけ作り、<code>{"<mesh geometry={geometry}>"}</code>に渡します。
        この例は<code>window</code>でキーを受け取ります。ページに入力欄があるなら、ゲームと同じようにcanvasで受け取り、文字の入力と操縦を分けます。
      </p>

      <div className="mt-8">
        <CodingChallenge
          title="胴体を、機首の向きに寝かせる"
          description="胴体は、機首を上（+y）に向けて立てたまま組み立ててあります。いまはZ軸の周りに90度回しているので、翼と同じ左右の向きに寝ています。機首が滑走路の延びる向き（+z）へ倒れるように、1行を書き換えてください。"
          preview
          edits={["body.rotation.z = Math.PI / 2;"]}
          initialCode={`const { innerWidth: w, innerHeight: h } = window;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc3d3cf);
const camera = new THREE.PerspectiveCamera(30, w / h, 0.1, 200);
// 縦長の枠では、翼が入るまで離れる
camera.position.set(8.5, 8, 13).multiplyScalar(Math.max(1, (1.25 * h) / w));
camera.lookAt(0, -0.4, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(w, h);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x9aa59c, 1.8));   // 空と地面からの、やわらかい光
const sun = new THREE.DirectionalLight(0xfff0d8, 2);
sun.position.set(5, 12, 3);
sun.castShadow = true;
sun.shadow.radius = 4;   // 影の縁をぼかす
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
scene.add(sun);

const paint = (color) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 0.6 });
const white = paint(0xe9e7df), teal = paint(0x0b7f86), glass = paint(0x1d2b33);
const plane = new THREE.Group(), body = new THREE.Group();
plane.add(body);
scene.add(plane);
function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = parent !== scene;   // 地面は、影を受けるだけ
  mesh.receiveShadow = true;
  parent.add(mesh);
}
// 胴体：[半径, 高さ]を結んだ線を、y軸の周りに回して作る。機首が上（+y）を向いて立っている
const points = [
  [0.02, -4.2], [0.13, -4], [0.36, -2], [0.58, 0],
  [0.63, 1.8], [0.5, 3], [0.24, 3.45], [0, 3.6],
];
const line = new THREE.SplineCurve(
  points.map(([r, y]) => new THREE.Vector2(r, y)),
).getPoints(80);
add(body, new THREE.LatheGeometry(line.slice(0, 57), 48), white);
add(body, new THREE.LatheGeometry(line.slice(56), 48), teal);
add(body, new THREE.SphereGeometry(0.4, 32, 16).scale(1, 2.4, 1), glass, 0, 0.5, -0.42);
body.rotation.z = Math.PI / 2;   // 機首が前（+z）を向くように書き換える

add(plane, new THREE.BoxGeometry(9.6, 0.14, 1.5), white, 0, -0.25, 0.7);   // 主翼
add(plane, new THREE.BoxGeometry(3.4, 0.1, 0.8), teal, 0, 0.1, -3.6);      // 水平尾翼
add(plane, new THREE.BoxGeometry(0.1, 1.4, 0.9), teal, 0, 0.75, -3.6);     // 垂直尾翼
// 滑走路は、+zの向きに延びている
const flat = (wide, long) => new THREE.PlaneGeometry(wide, long).rotateX(-Math.PI / 2);
add(scene, flat(200, 200), new THREE.ShadowMaterial({ opacity: 0.2 }), 0, -1.9, 0);
add(scene, flat(13, 120), new THREE.MeshStandardMaterial({ color: 0x7f8b8e }), 0, -1.89, 0);
for (let z = -57; z < 60; z += 6) add(scene, flat(0.3, 3), white, 0, -1.88, z);
renderer.render(scene, camera);`}
          answer={`body.rotation.x = Math.PI / 2;`}
          keywords={["body.rotation.x = Math.PI / 2"]}
          hints={["立っている物を前へ倒すには、左右の軸の周りに回します。このゲームの左右の軸はxです"]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="真横（+x）を向いて飛んでいるときだけ、機首を上げる操作で機体が左右に傾いてしまいます。+zを向いている間は、正しく機首が上がります。いちばんありそうな原因はどれでしょうか？"
          options={[
            { label: "上下の角度の符号が逆になっている" },
            { label: "回す順番が、既定の'XYZ'のままになっている", correct: true },
            { label: "胴体の円柱を、Z軸の周りに寝かせている" },
          ]}
          explanation="既定の'XYZ'では、上下の回転が世界のx軸の周りに掛かります。+xを向いた機体は胴体がx軸に重なるので、機首は上がらず、胴体の周りに傾きます。順番を'YXZ'にすると、向きを変えた後の翼の軸で回ります。符号の間違いや、形の向きの間違いなら、どちらを向いていても同じように現れます。"
        />
      </div>
    </PageLayout>
  );
}
