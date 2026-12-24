import { useState } from "react";
import { Link } from "wouter";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import CodingChallenge from "@/components/CodingChallenge";
import Quiz from "@/components/Quiz";
import Demo, { Toggle } from "@/features/threejs/Demo";
import { excerpt } from "@/features/threejs/excerpt";
import { FLIGHT, flightDemo } from "@/features/threejs/flight";

const DEMO = flightDemo("hud-gameloop");

interface Daylight {
  /** 太陽の高さと方位（度） */
  sun: number;
  azimuth: number;
  /** 雲の量（0〜1）と、もやの濃さ */
  cover: number;
  haze: number;
}

const NOON: Daylight = { sun: 34, azimuth: 60, cover: 0.3, haze: 1 };
const TIMES: readonly { name: string; values: Daylight }[] = [
  { name: "昼", values: NOON },
  { name: "朝", values: { sun: 9, azimuth: 335, cover: 0.2, haze: 2.2 } },
  { name: "夕方", values: { sun: 5, azimuth: 205, cover: 0.35, haze: 1.3 } },
];

export default function HudGameloopPage() {
  const [daylight, setDaylight] = useState(NOON);

  return (
    <PageLayout>
      <h1 className="mb-6">HUD・スコア・ゲームループ</h1>

      <WhyNowBox tags={["状態の切り替え", "通過の判定", "2Dの計器", "入力と読み上げ"]}>
        <p>
          空・海・島・機体・飛び方・カメラがそろいました。最後に、目標・得点・操作を足して、遊べる1本のゲームにします。
          このページのデモが、その完成した形です。
        </p>
        <p>
          眺める3Dを遊べる3Dに変えるのは、状態の持ち方、通過や接触の判定、HUD（景色に重ねて出す計器や得点の表示）、入力の受け取り方です。
          どれもThree.jsの機能には含まれず、自分で設計する部分です。飛行機以外の題材でも、同じ考え方で組み立てます。
        </p>
      </WhyNowBox>

      <Demo
        title="輪をくぐって、島の周りを飛ぶ"
        code={DEMO}
        height={490}
        params={{ ...daylight }}
        controls={
          <>
            <p className="text-sm text-muted-foreground">
              3Dの表示を1回押すと始まります。矢印キーか、押さえたままのドラッグで操縦して、光る輪を順にくぐります。Escでやめられます。
            </p>
            <div role="group" aria-label="時刻" className="flex flex-wrap gap-2">
              {TIMES.map(({ name, values }) => (
                <Toggle key={name} label={name} value={daylight === values} onChange={() => setDaylight(values)} />
              ))}
            </div>
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        始めるまでは自動操縦で飛び続け、ドラッグすると機体の周りを見回せます。「夕方」を選ぶと、西へ向かう区間で低い太陽が正面に入り、海面に反射が伸びます。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <caption className="text-left text-muted-foreground mb-2">遊び方</caption>
          <thead className="bg-muted"><tr><th className="p-2 text-left">操作</th><th className="p-2 text-left">キー</th><th className="p-2 text-left">マウス・指</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">始める</td><td className="p-2">Tabで3Dの表示へ移り、スペースかEnter</td><td className="p-2">押して、動かさずに離す</td></tr>
            <tr className="border-t border-border"><td className="p-2">左右へ曲がる</td><td className="p-2">←と→、またはAとD</td><td className="p-2">押さえたまま左右へ動かす</td></tr>
            <tr className="border-t border-border"><td className="p-2">上昇・降下する</td><td className="p-2">↑と↓、またはWとS</td><td className="p-2">押さえたまま上下へ動かす</td></tr>
            <tr className="border-t border-border"><td className="p-2">加速する</td><td className="p-2">Shiftを押し続ける</td><td className="p-2">なし</td></tr>
            <tr className="border-t border-border"><td className="p-2">やめて、自動操縦に戻す</td><td className="p-2">Esc</td><td className="p-2">触れずに25秒待つ</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        次の輪には、ひし形の印と距離が付きます。輪の中央の近くを抜けると300点、それ以外は100点です。
        地面か海に触れると5秒が足され、直前にくぐった輪から続きます。最後の輪を抜けると、かかった時間と得点が出ます。途中で休むときは、表示の上の「止める」を押します。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">状態を1つの変数で持ち、決まった順番で進める</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        このゲームの状態は、自動操縦（<code>demo</code>）・操縦中（<code>play</code>）・終わり（<code>done</code>）の3つです。
        <code>game.state</code>という1つの文字列に入れ、だれが操縦するか、時間を数えるか、どの案内を出すかを、すべてこの値から決めます。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">状態</th><th className="p-2 text-left">操縦するもの</th><th className="p-2 text-left">次の状態へ移るきっかけ</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2"><code>demo</code></td><td className="p-2">自動操縦</td><td className="p-2">始める操作をすると<code>play</code>へ</td></tr>
            <tr className="border-t border-border"><td className="p-2"><code>play</code></td><td className="p-2">遊ぶ人</td><td className="p-2">最後の輪を抜けると<code>done</code>へ。Escを押すか、25秒間操作が無いと<code>demo</code>へ</td></tr>
            <tr className="border-t border-border"><td className="p-2"><code>done</code></td><td className="p-2">自動操縦</td><td className="p-2">始める操作をすると<code>play</code>へ</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「操縦中か」と「終わったか」を2つの真偽値で持つと、組み合わせは4通りになります。その中には、操縦中なのに終わっているという、起こってはいけない組み合わせも入っています。
        片方の書き換えを忘れると、その組み合わせで動き続けます。1つの文字列なら、値はいつも3つのうちのどれかです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        一時停止だけは、別の変数（<code>paused</code>）にしています。どの状態でも止められ、動かしたときに元の状態から続けるためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        毎フレームの処理は、いつも同じ順番で呼びます。入力を受け取って少しだけ進め、描く、というこの繰り返しをゲームループと呼びます。
      </p>
      <CodeBlock language="js" title="毎フレーム呼ぶ処理と、その順番" code={excerpt(FLIGHT.gameDemo, "onFrame.push((t, dt, real) => {", "onScreen.push(")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>onFrame</code>には3Dを描く前の処理を、<code>onScreen</code>には描いた後の処理を並べます。ゲームを進め（<code>updateGame</code>）、機体の姿勢（<code>posePlane</code>）とカメラ（<code>placeRig</code>）を決め、3Dを描いてから計器（<code>drawGameHud</code>）を重ねます。
        計器を最後にするのは、次の輪が画面のどこにあるかを、動かし終えたカメラで求めるためです。先に描くと、印が1フレーム遅れます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>updateGame</code>の中は、入力を読み（<code>readInput</code>）、1フレーム分だけ飛び（<code>stepFlight</code>）、輪（<code>updateRings</code>）と地面を調べる、という順番です。
      </p>
      <CodeBlock language="js" title="ゲームを1フレーム分進める" code={excerpt(FLIGHT.game, "const before = V(0, 0, 0);", "game.messageTime -= dt;") + "\n}"} />
      <ul className="list-disc pl-6 mb-6 text-muted-foreground space-y-2 leading-relaxed">
        <li><code>f</code>は機体の状態（<code>flight</code>）で、<code>p</code>が位置、<code>power</code>がエンジンの出力です。<code>dt</code>は今回のフレームで場面を進める時間（秒）、<code>t</code>は場面の時刻です</li>
        <li>
          <code>steer</code>は、渡した傾きと上昇の角度に近づくように、翼の傾きと揚力係数を変えます。<code>stepFlight</code>は、その値で1フレーム分だけ飛ばします。説明は
          <Link href="/threejs/game-dev/physics" className="text-primary underline mx-1">飛行物理シミュレーション</Link>
          にあります
        </li>
        <li>
          <code>ease</code>は、値を目標へ少しずつ近づけます。説明は
          <Link href="/threejs/game-dev/camera" className="text-primary underline mx-1">カメラ追従と視点切替</Link>
          にあります
        </li>
        <li>出力の目標は、ふだんが0.8、Shiftキー（<code>boost</code>）を押している間が1.25です。1は、エンジンの推力の式で最大にあたる値です。それを超える1.25は、加速の手応えのために選んだ値で、実物の性能ではありません</li>
        <li>
          <code>autopilot</code>は、決めた道筋に沿って操縦します。空・海・影を進める<code>prepareWorld</code>と<code>finishWorld</code>、翼の先の渦を描く<code>updateTrails</code>と合わせて、説明は
          <Link href="/threejs/game-dev/overview" className="text-primary underline mx-1">ゲーム設計の全体像</Link>
          にあります
        </li>
        <li>
          <code>groundAt</code>は、その場所の地面の高さを返します。中身は
          <Link href="/threejs/game-dev/terrain" className="text-primary underline mx-1">地形と空の環境</Link>
          にあります。機体との差が2.2mより小さくなると、接触とみなします
        </li>
        <li><code>quiet</code>は操作の無い時間、<code>crash</code>は接触したときに画面を暗くする濃さ、<code>messageTime</code>は知らせを出しておく残りの時間です。<code>leaveGame</code>は、操縦をやめて指定した状態へ移します。やり直しの<code>retry</code>と、知らせを出す<code>say</code>の中身は、後の節で見ます</li>
      </ul>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        飛ぶ前の位置を<code>before</code>に取っておくのは、次の節で説明する輪の判定に、動く前と後の両方の位置が要るためです。<code>V</code>は、<code>new THREE.Vector3</code>を短く書くための関数です。
        <code>before</code>は最初に1つだけ作って使い回し、毎フレーム新しいベクトルを作らないようにしています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">輪の面を横切ったかで、通過を調べる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        輪をくぐったかは、1つ前の位置と今の位置を結ぶ線が、輪の面を手前から奥へ横切ったかで調べます。
        機体の位置はフレームごとに飛び飛びで、輪の面の上にちょうど来ることは、ほとんど無いためです。1フレームで進む距離は、速さに経過時間を掛けて求まります。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <caption className="text-left text-muted-foreground mb-2">1フレームで進む距離</caption>
          <thead className="bg-muted"><tr><th className="p-2 text-left">速さ</th><th className="p-2 text-left">60分の1秒</th><th className="p-2 text-left">30分の1秒</th><th className="p-2 text-left">0.1秒</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">時速259km（始めた直後）</td><td className="p-2">1.2m</td><td className="p-2">2.4m</td><td className="p-2">7.2m</td></tr>
            <tr className="border-t border-border"><td className="p-2">時速332km（水平に飛び続けたとき）</td><td className="p-2">1.5m</td><td className="p-2">3.1m</td><td className="p-2">9.2m</td></tr>
            <tr className="border-t border-border"><td className="p-2">時速374km（Shiftを押し続けたとき）</td><td className="p-2">1.7m</td><td className="p-2">3.5m</td><td className="p-2">10.4m</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        輪の中心までの距離が半径より小さいか、という判定なら、式はもっと短くなります。ただしこれは、輪と同じ大きさの球に入ったかを調べる判定です。次の2つが起こります。
      </p>
      <ul className="list-disc pl-6 mb-6 text-muted-foreground space-y-2 leading-relaxed">
        <li>輪の手前を横切っただけでも、裏側から入っても、くぐったことになります。輪のどこを抜けたかも分からないので、中央に近いほど高い得点、という決まりを作れません</li>
        <li>小さい輪や速い物では、1フレームで球を通り過ぎることがあります。半径3mの輪の中央を時速259kmで抜けると、球の中を通るのは6mの間だけです。0.1秒かかったフレームでは7.2m進むので、計算では約17％の割合で見落とします</li>
      </ul>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        このゲームの輪は半径24mあり、見落とすのは縁のすぐ内側を抜けたときくらいです。それでも線で調べるのは、1つ目の理由が大きいためです。小さい的に速い弾が当たったかを調べるときは、2つ目が主な理由になります。
        フレームとフレームの間の動きまで含めて調べる方法は、連続衝突判定（continuous collision detection）と呼ばれます。
      </p>
      <CodeBlock language="js" title="抜けた点と、輪の中心の距離を求める" code={excerpt(FLIGHT.game, "const gap = V(0, 0, 0);", "return gap.copy(from).lerp(") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>ring.p</code>は輪の中心、<code>ring.way</code>はくぐる向きを表す長さ1のベクトルです。中心から見た位置と<code>way</code>の内積（<code>dot</code>）を取ると、輪の面からの距離になります。
        手前なら負、奥なら正なので、<code>a</code>が負で<code>b</code>が0以上になったフレームが、面を横切ったフレームです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>a / (a - b)</code>は、線のどこで横切ったかを0〜1で表した割合です。<code>lerp</code>でその点を求め、中心からの距離を返します。
        24mより小さければ通過、8.4mより小さければ中央とみなします。<code>gap</code>も、使い回すためのベクトルです。
      </p>
      <InfoBox type="info" title="1フレームの長さは、そのときの処理で変わる">
        <p>
          仕様では、<code>requestAnimationFrame</code>は画面の更新に合わせて呼ばれ、60Hzの画面なら間隔は約16.7ミリ秒です。実測では、1フレームの処理に50ミリ秒かけると、次までの間隔も50ミリ秒になりました。
          理由は、その処理が終わるまで、次のフレームを始められないためです。
        </p>
        <p className="mt-2">
          上の表の0.1秒は、このデモが1フレームで進める時間の上限です。上限を付ける理由は、<Link href="/threejs/game-dev/overview" className="text-primary underline mx-1">ゲーム設計の全体像</Link>で説明しています。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">計器を、3Dに重ねた2Dの画面に描く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        速度や高度は、3Dとは別の<code>canvas</code>に2Dの命令で描き、CSSで3Dの上に重ねています。1つの<code>canvas</code>から取り出せる描画の道具は1種類で、WebGLで使っている<code>canvas</code>に2Dの命令は使えないためです。
        分けておくと、3Dに掛ける露出の調整や、明るい所のにじみ（<Link href="/threejs/ocean/hdr" className="text-primary underline mx-1">HDRと後処理</Link>で扱っています）が、文字に掛かりません。重ねた側には<code>pointer-events: none</code>を付け、押した操作を下の3Dへ通します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>canvas</code>の大きさは2つあります。画素の数（<code>width</code>と<code>height</code>）と、CSSで決まる表示の大きさです。画素の細かい画面で2つを同じ値にすると、少ない画素が引き伸ばされて、文字がにじみます。
        毎フレームの最初に呼ぶ<code>beginHud</code>で、表示の大きさに<code>devicePixelRatio</code>（CSSの1pxを何画素で表すか）を掛けた数にそろえます。
      </p>
      <CodeBlock language="js" title="画素の数をそろえて、前の絵を消す" code={excerpt(FLIGHT.hud, "function beginHud() {", "return { w, h, small,") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>hud</code>は重ねた<code>canvas</code>、<code>pen</code>はそこから取り出した2Dの描画の道具です。<code>setTransform</code>で倍率を掛けておくと、この後はCSSのpxのまま座標を書けます。
        大きさが変わったときだけ<code>width</code>を書き換えるのは、同じ値を入れても、絵と設定がすべて消えるためです。倍率を2までにして塗る画素の数を抑えます。幅が560pxより狭い画面（<code>small</code>）では、計器を細くし、下に並ぶ水平儀と地図を出しません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        計器は、文字を書く<code>label</code>、角の丸い四角を塗る<code>box</code>、線を引く<code>line</code>の、3つの短い関数を組み合わせて描きます。
        <code>label</code>には文字・位置・大きさ・色・そろえ方を、<code>line</code>には色・太さ・つなぐ点の並びを渡します。色は、文字の<code>INK</code>、控えめな文字と線の<code>SOFT</code>、目立たせる所の<code>MINT</code>、枠の下地の<code>GLASS</code>に名前を付け、どの計器でも同じ役割で使います。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        縦の目盛り（<code>tape</code>）は、今の値を枠の中央に置き、見えている範囲の目盛りだけを、今の値との差に応じた高さに描きます。値が変わると、目盛りの方が流れます。
      </p>
      <CodeBlock language="js" title="見えている範囲の目盛りだけを描く" code={excerpt(FLIGHT.hud, "const reach = tall / 2 / TICK;", "label(String(v), near") + "\n  }\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>value</code>は今の値、<code>tall</code>は枠の高さ、<code>y</code>は枠の中央、<code>TICK</code>は値の1を何pxで表すかです。<code>reach</code>は、枠の中央から端までに入る値の幅になります。<code>near</code>は目盛りを並べる側のx座標で、<code>side</code>は左の計器なら-1、右なら1です。
        方位（<code>compass</code>）は、同じ作りを横に並べたものです。目盛りに東西南北の文字を添え、次の輪の向きに三角の印を出します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水平儀（<code>horizon</code>）は、機体の傾きと上下の向きを示す計器です。機体の印を中央に固定し、水平線の方を動かします。欧米の計器で使われている方式です。
        操縦席から見ると、機体が左へ傾いたとき、外の水平線は右回りに傾きます。計器の水平線も同じように、機体の傾きとは逆に回します。
      </p>
      <CodeBlock language="js" title="水平線を、機体の傾きと逆に回す" code={excerpt(FLIGHT.hud, "function horizon(x, y, f) {", "line(MINT, 2, x - 20") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>f.bank</code>は、左への傾きが正です。<code>canvas</code>の<code>rotate</code>は正の値で右回りに回るので、<code>f.bank</code>をそのまま渡すと、機体と逆の回転になります。
        <code>f.climb</code>は、上昇が正です。<code>canvas</code>のyは下へ向かって増えるので、正の値だけ動かすと水平線が下がり、機首が水平線より上を向いた見え方になります。60は1ラジアンを何pxで表すかで、10度は約10.5pxです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>arc</code>の最後の7は終わりの角度で、1周の約6.28ラジアンを超えているので、円が閉じます。続く<code>clip</code>は、この円の外へはみ出した分を描かないための指定です。
        <code>restore</code>で、切り抜きと回転を元に戻してから機体の印を描くので、印は傾きません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        右下の地図は、島の高さから最初に1回だけ描いた画像です。毎フレームは、その上に機体と、残っている輪の印だけを重ねます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">画面の外にある輪の方向を示す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        次の輪が画面の外にあるときは、その方向の端に三角の印を出します。3Dの位置を画面の位置に直すのは、<code>Vector3</code>の<code>project</code>です。カメラに写る範囲の左右と上下を、-1〜1で返します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        気をつけるのは、輪がカメラの後ろにあるときです。<code>project</code>は、遠い物ほど小さくするために、奥行きで割って位置を求めます。後ろの点は奥行きが負になるので、右後ろの輪が左に、上の輪が下に出ます。
        このとき、返ってくる<code>z</code>は1より大きくなります。それで前後を見分け、後ろなら左右と上下の符号を戻します。
      </p>
      <CodeBlock language="js" title="後ろの点を直し、画面の端へ寄せる" code={excerpt(FLIGHT.gamehud, "// projectは、カメラに写る範囲の", "y *= k;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>spot</code>は使い回すベクトルです。左右が0.86、上下が0.72を超えたら画面の外とみなし、<code>x</code>と<code>y</code>に同じ割合<code>k</code>を掛けて寄せます。同じ割合なら、画面の中央から見た向きは変わりません。<code>1e-3</code>（0.001）は、0で割らないための下限です。
        左右は計器に重ならない所（<code>reach</code>）まで、上下は中央と端の中間までにしています。<code>edge</code>は画面の端と計器の間、<code>wide</code>は計器の幅です。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">キーと指の入力を、同じ値にそろえる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        キーは、押されている間だけ集合（<code>Set</code>）に入れておき、毎フレームその中身を読みます。作り方は、<Link href="/threejs/game-dev/aircraft" className="text-primary underline mx-1">飛行機モデルと操作</Link>で説明しています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        指とマウスは、押さえ始めた所からの距離を、操縦桿の倒し具合に見立てます。80px動かすと、いっぱいに倒したことになります。
        指には1本ずつ番号（<code>pointerId</code>）が付いています。操縦を始めた指の番号を覚えておくと、2本目の指が画面に触れても、操縦は乱れません。
      </p>
      <CodeBlock language="js" title="指の動きを-1〜1に直し、キーと足し合わせる" code={excerpt(FLIGHT.game, "if (e.pointerId !== stick.id) return;", "stick.y = THREE.MathUtils.clamp(") + "\n\n" + excerpt(FLIGHT.game, "const want = { bank: 0, climb: 0 };", "return want;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>stick.from</code>は押さえ始めた位置、<code>keys</code>は押されているキーの集合、<code>want</code>はほしい傾きと上昇の角度です。<code>held</code>は、そのキーが押されていれば1を返します。
        1.2と0.55はラジアンで、傾きは最大で約69度、上昇と降下は約32度になります。実物の性能ではなく、遊びやすさのために選んだ値です。離すと0に戻るので、機体も水平に戻ります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        始める前のドラッグは、視点を回す操作です。縦に払ったときはページが動くように、3Dの<code>canvas</code>に<code>touch-action: pan-y</code>を付けています。操縦が始まると<code>none</code>に変え、指の動きをすべて操縦に使います。
        指を置いた後にこの指定を変えても、その指の動きには効きません。そこで、動かさずに離したときに始め、次に触れた指から操縦に使います。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">失敗しても、続きから遊べるようにする</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        地面か海に触れたら、5秒を足して、直前にくぐった輪からやり直します。最初へ戻す作りでは、後ろの輪ほど試す機会が減ります。直前から続けると、難しい所だけを何度も試せます。
      </p>
      <CodeBlock language="js" title="直前の輪へ、向きと速さもそろえて戻す" code={excerpt(FLIGHT.game, "function retry(f) {", "say(`接触。5秒を足して") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>game.next</code>は、次にくぐる輪の番号です。位置だけを戻すと、地面へ向かう向きが残り、続けて触れやすくなります。
        そこで、輪をくぐる向き（<code>way</code>）から方角（<code>heading</code>）と上下の角度（<code>climb</code>）を求め、傾き・揚力係数・速さは、始めたときと同じ値に戻します。
        まだ1つもくぐっていなければ、<code>startOnRoute</code>で、ゲームを始めた所へ戻します。最初の輪の場所から続けると、輪の面を横切らないので、いつまでも通過になりません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>rig.ready</code>を<code>false</code>にすると、カメラは遅れて追いかけずに、すぐ機体の後ろへ移ります。場所が急に変わる瞬間は、画面を暗くしてつなぎます。
        25秒間操作が無いときに自動操縦へ戻すのも、同じ考え方です。途中で席を離れても、失敗を繰り返す画面が残りません。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">出来事を文でも伝え、いつでもやめられるようにする</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>canvas</code>に描いた文字は絵の一部なので、読み上げソフト（画面の内容を声で伝えるソフト）には伝わりません。通過・接触・ゴールの知らせは、画面に見えない文にも書き込みます。
      </p>
      <CodeBlock language="js" title="画面の知らせと同じ文を、読み上げソフトにも渡す" code={excerpt(FLIGHT.game, "const voice = document.createElement('p');", "game.messageTime = seconds;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>role=&quot;status&quot;</code>を付けた要素は、中の文が変わったことを、フォーカス（キー操作の対象）を動かさずに伝えられます。読み上げソフトが先に要素を見つけておけるように、空のまま置いておき、後から文を入れます。
        計器の<code>canvas</code>には<code>aria-hidden</code>を付けて、読み上げの対象から外しています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        動き続ける画面やキー操作のある画面には、WCAG（障害のある人も使えるウェブにするための、国際的な指針）にも決まりがあります。このゲームに関わるのは、次の3つです。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="ゲームに関わる達成基準">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">達成基準</th><th className="p-2 text-left">何のためか</th><th className="p-2 text-left">このゲームの作り</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">キーボードトラップなし（2.1.2）</td><td className="p-2">キーで入った所から、キーだけで出られる</td><td className="p-2">Tabは操縦に使わず、いつでも次の部品へ移れる。Escで操縦をやめる</td></tr>
            <tr className="border-t border-border"><td className="p-2">一時停止、停止、非表示（2.2.2）</td><td className="p-2">自動で始まり5秒より長く動く物を、利用者が止められる</td><td className="p-2">「止める」ボタンを置く。OSで動きを減らす設定にしていれば、止めた状態から始める</td></tr>
            <tr className="border-t border-border"><td className="p-2">ステータスメッセージ（4.1.3）</td><td className="p-2">フォーカスを移さずに、状況の変化を読み上げソフトなどへ伝える</td><td className="p-2"><code>role=&quot;status&quot;</code>の文に、出来事を書く</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        動きを減らす設定の読み方と、途中で変えられたときに合わせる書き方は、<Link href="/threejs/ocean/finish" className="text-primary underline mx-1">細部と仕上げ</Link>にまとめています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">React Three Fiberで書くとき</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        このページのデモは、素のThree.jsで動いています。React Three Fiberで書くときは、変わる頻度で値の置き場所を分けます。
        速度や高度のように毎フレーム変わる値は、<code>useRef</code>で受け取った要素の文字を直接書き換えます。得点や状態のように、ときどき変わる値だけを<code>useState</code>に置きます。
      </p>
      <CodeBlock
        language="tsx"
        title="機体の側。毎フレームの処理は、stateを変えずに済ませる"
        code={`import { useRef, useState, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { passes } from "./passes";

const before = new THREE.Vector3(); // 使い回して、毎フレーム作らない

interface PlaneProps {
  ring: { p: THREE.Vector3; way: THREE.Vector3; radius: number };
  speedText: RefObject<HTMLSpanElement | null>;
  onPass: (points: number) => void;
}

function Plane({ ring, speedText, onPass }: PlaneProps) {
  const body = useRef<THREE.Group>(null);
  const speed = useRef(72); // m/秒

  useFrame((_, delta) => {
    if (!body.current) return;
    const { position } = body.current;
    before.copy(position);
    // 飛び方の計算の代わりに、くぐる向きへまっすぐ進める
    position.addScaledVector(ring.way, speed.current * Math.min(delta, 0.1));

    const text = speedText.current;
    if (text) text.textContent = (speed.current * 3.6).toFixed(0);
    const off = passes(ring, before, position);
    if (off !== null && off < ring.radius) onPass(off < ring.radius * 0.35 ? 300 : 100);
  });

  return <group ref={body}>{/* 機体の形 */}</group>;
}`}
      />
      <CodeBlock
        language="tsx"
        title="画面の側。同じファイルの続きで、得点だけをstateに置く"
        code={`export function FlightGame({ ring }: Pick<PlaneProps, "ring">) {
  const speedText = useRef<HTMLSpanElement>(null);
  const [score, setScore] = useState(0);

  return (
    <div className="relative h-[480px]">
      <Canvas>
        <Plane
          ring={ring}
          speedText={speedText}
          onPass={(points) => setScore((now) => now + points)}
        />
      </Canvas>
      <div className="absolute inset-0 pointer-events-none">
        <p>速度 <span ref={speedText} />km/h</p>
        <p role="status">得点 {score}</p>
      </div>
    </div>
  );
}`}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>passes</code>は、輪の判定に使った関数に型を付けたものです。<code>useState</code>の値を変えると、そのコンポーネントの描画処理がもう一度走ります（再レンダリング）。
        この例を約250フレーム動かして数えると、描画処理は3回でした。速度も<code>useState</code>に入れた形では、約250回になりました。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        目盛りや方位のように描く物が多いときは、文字を書き換える代わりに2Dの<code>canvas</code>を1枚重ね、<code>useFrame</code>の中で描きます。
        押しているキーの集合は<code>useRef</code>に置き、イベントの登録と後始末は<code>useEffect</code>に分けます。
      </p>

      <div className="mt-8">
        <CodingChallenge
          title="1フレームで輪を通り過ぎる球を、見落とさずに数える"
          description="落ちていく球の位置を、1フレームごとに並べて描いています。今の位置と輪の中心の距離だけで調べているので、球が速くなった後の輪は、くぐっても光りません。関数passedの最後の行を、1つ前の位置と今の位置を結ぶ線が、輪の内側で面を横切ったかを調べる式に直してください。球が外を通る輪は、直した後も灰色のままです。"
          preview
          edits={["return to.distanceTo(ring) < R;"]}
          initialCode={`const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1c2c3a);
scene.fog = new THREE.Fog(0x1c2c3a, 26, 60);
const camera = new THREE.PerspectiveCamera(
  32, window.innerWidth / window.innerHeight, 0.1, 100,
);
camera.position.set(-5, 15, 24);
camera.lookAt(0.75, 6.3, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
Object.assign(renderer.shadowMap, { enabled: true, type: THREE.PCFSoftShadowMap });
document.body.appendChild(renderer.domElement);

const sun = new THREE.DirectionalLight(0xfff0d8, 2.4);
sun.position.set(-2, 14, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
scene.add(sun, new THREE.HemisphereLight(0xc4ddff, 0x223344, 1.2));
function add(geometry, look, x, y, turn = 0) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial(look));
  mesh.position.set(x, y, 0);
  mesh.rotation.x = turn;
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
}
add(new THREE.CircleGeometry(60, 64), { color: 0x4a6377 }, 0, 0, -Math.PI / 2);

// 落ちていく球の、1フレームごとの位置。落ちるほど速くなり、間が開く
const frames = [0, 1, 2, 3, 4, 5, 6].map((i) => new THREE.Vector3(0, 12 - 0.3 * i * i, 0));
for (const p of frames) {
  add(new THREE.SphereGeometry(0.26, 48, 24), { color: 0xffa94d, roughness: 0.4 }, p.x, p.y);
}

const R = 1; // 輪の半径
// 1つ前の位置fromから今の位置toへ動く間に、輪をくぐったか
function passed(ring, from, to) {
  const a = ring.y - from.y; // 輪の面より上（手前）なら負、下（奥）なら正
  const b = ring.y - to.y;
  const hit = from.clone().lerp(to, a / (a - b)); // fromとtoを結ぶ線が、輪の面と交わる点
  // 今は距離だけで調べている。面を手前から奥へ越えたか、
  // hitが輪の内側にあるか、の両方を調べる
  return to.distanceTo(ring) < R; // この行を、その式に書き換える
}
// 輪を4つ置く。上から2つ目は横にずれていて、球は外を通る
for (const [x, y] of [[0, 10.2], [1.6, 8.2], [0, 5.85], [0, 2.9]]) {
  const ring = new THREE.Vector3(x, y, 0);
  const lit = frames.some((to, i) => i > 0 && passed(ring, frames[i - 1], to));
  const look = lit ? { color: 0x5ff0cf, emissive: 0x178a70 } : { color: 0x93a2b0 };
  add(new THREE.TorusGeometry(R, 0.08, 24, 96), look, x, y, Math.PI / 2);
  if (lit) scene.add(new THREE.PointLight(0x5ff0cf, 6, 5).translateY(y));
}
renderer.render(scene, camera);`}
          answer={`return a < 0 && b >= 0 && hit.distanceTo(ring) < R;`}
          keywords={["b >= 0", "hit.distanceTo(ring) < R"]}
          hints={[
            "面より手前は負、奥は0以上です。手前から奥へ移ったフレームでは、a < 0とb >= 0の両方が成り立ちます",
            "線が面と交わる点は、hitに入っています。hitから輪の中心ringまでの距離をdistanceToで求めて、半径Rと比べます",
          ]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="React Three Fiberで、速度・高度・得点を画面に出します。速度と高度は毎フレーム、得点は輪をくぐったときだけ変わります。値の置き場所として、向いている組み合わせはどれでしょうか？"
          options={[
            { label: "3つともuseStateに置き、useFrameの中で毎フレーム更新する" },
            { label: "速度と高度はrefで受け取った要素の文字を書き換え、得点はuseStateに置く", correct: true },
            { label: "速度と高度はuseStateに置き、得点はrefに置く" },
          ]}
          explanation="useStateの値を変えると、そのコンポーネントの描画処理がもう一度走ります。毎フレーム変わる値を入れると、描画処理も毎フレーム走ります。毎フレーム変わる値は文字だけを直接書き換え、ときどき変わる得点をuseStateに置くと、描画処理は得点が変わったときだけになります。"
        />
      </div>
    </PageLayout>
  );
}
