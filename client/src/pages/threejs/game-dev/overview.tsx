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

const DEMO = flightDemo("overview");

interface Weather {
  /** 太陽の高さと方位（度）。方位は+xを0とし、+zへ回ると増える */
  sun: number;
  azimuth: number;
  /** 雲の量（％）。デモには0〜1に直して渡す */
  cover: number;
  /** もやの濃さ。1が晴れた日 */
  haze: number;
}

const NOON: Weather = { sun: 38, azimuth: 60, cover: 30, haze: 1 };
// 計器の方位では-zが北なので、朝は東寄り、夕方は西寄りから照らす
const WEATHERS: readonly { name: string; values: Weather }[] = [
  { name: "昼", values: NOON },
  { name: "朝", values: { sun: 11, azimuth: 12, cover: 20, haze: 2.6 } },
  { name: "夕方", values: { sun: 6, azimuth: 205, cover: 35, haze: 1.4 } },
];

const R3F_CODE = `import { useRef, type ReactNode, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { CatmullRomCurve3, Vector3, type Group } from "three";

// 島を一周する道筋（つなぐと輪になる）
const ROUTE = new CatmullRomCurve3(
  [
    new Vector3(900, 120, 0),
    new Vector3(0, 90, -900),
    new Vector3(-900, 140, 0),
    new Vector3(0, 60, 900),
  ],
  true,
);
const LENGTH = ROUTE.getLength();
const SPEED = 88; // 1秒に進む長さ（m）
const MAX_STEP = 0.1; // 1フレームで進める時間の上限（秒）

// 毎フレーム作り捨てずに、使い回すベクトル
const ahead = new Vector3();
const eye = new Vector3();

/** 時間 → 機体 → カメラの順を、1つのuseFrameの中で守る */
function useFlight(craft: RefObject<Group | null>) {
  const travelled = useRef(0);
  useFrame(({ camera }, delta) => {
    const plane = craft.current;
    if (!plane) return;
    const dt = Math.min(delta, MAX_STEP);
    travelled.current = (travelled.current + SPEED * dt) % LENGTH;

    // 機体を置き、1.3秒後に通る点へ機首（+z）を向ける
    ROUTE.getPointAt(travelled.current / LENGTH, plane.position);
    const next = (travelled.current + SPEED * 1.3) % LENGTH;
    plane.lookAt(ROUTE.getPointAt(next / LENGTH, ahead));

    // カメラを、いま置いた機体の後ろ13m・上3mに置く
    camera.position.copy(plane.localToWorld(eye.set(0, 3, -13)));
    camera.lookAt(plane.position);
  });
}

export function Aircraft({ children }: { children: ReactNode }) {
  const craft = useRef<Group>(null);
  useFlight(craft);
  return <group ref={craft}>{children}</group>;
}`;

export default function OverviewPage() {
  const [weather, setWeather] = useState(NOON);
  const change = (key: keyof Weather) => (value: number) => setWeather({ ...weather, [key]: value });

  return (
    <PageLayout>
      <h1 className="mb-6">ゲーム設計の全体像</h1>

      <WhyNowBox tags={["毎フレームの順番", "経過時間", "変わったときだけ描く", "自動操縦"]}>
        <p>
          開発編では、島の周りを飛んで輪をくぐるゲームを1本作ります。島・機体・飛び方・カメラ・計器は別々の部品で、1つずつなら、それぞれのページで動かせます。
          組み合わせたときに起きやすいのは、部品と部品の間の不具合です。カメラの中で機体が震える、画面の書き換えが速い端末だけゲームが速く進む、変わっていない影を毎フレーム描き直す、といったものです。
        </p>
        <p>
          どれも、1フレームの中で何を、どの順番で、どれだけの時間分進めるかを決めておくと防げます。このページでは、自動操縦で飛ぶデモを使って、その組み立て方を見ていきます。
        </p>
      </WhyNowBox>

      <Demo
        title="自動操縦で島を一周する"
        code={DEMO}
        height={460}
        params={{ ...weather, cover: weather.cover / 100 }}
        controls={
          <>
            <div role="group" aria-label="時刻" className="flex flex-wrap gap-2">
              {WEATHERS.map(({ name, values }) => (
                // スライダーで値を動かすと、どのボタンも選ばれていない表示になる
                <Toggle key={name} label={name} value={weather === values} onChange={() => setWeather(values)} />
              ))}
            </div>
            <ParameterSlider label="太陽の高さ" value={weather.sun} min={2} max={70} step={1} unit="度" onChange={change("sun")} />
            <ParameterSlider label="雲の量" value={weather.cover} min={0} max={100} step={5} unit="％" onChange={change("cover")} />
            <ParameterSlider label="もやの濃さ" value={weather.haze} min={0.3} max={5} step={0.1} unit="倍" onChange={change("haze")} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        自動操縦が、島の周りを約3分で一周します。時刻のボタンは、太陽の高さと方位・雲・もやをまとめて切り替えます。
        「夕方」では、太陽へ向かって飛ぶ間、海に光の道が伸びます。飛ぶ向きが変わると、太陽を背にした景色に入れ替わります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「太陽の高さ」を下げると、光が橙色を帯び、山の片側が影に入ります。「もやの濃さ」を上げると、遠い山ほど白くかすみます。
        ドラッグすると、機体の周りを回り込めます。右上の「止める」を押した後も、視点だけは動かせます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">ゲームを、部品に分ける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        コードは、受け持つ仕事ごとの部品に分かれています。上から順につなぐと1本のコードになり、後ろの部品は、前の部品で作った値を使います。
        このデモでつないでいるのは「カメラ」までで、上の「このデモの全コード」から部品ごとに読めます。計器とゲームは、最後のページで加わります。
        「全部をつないでコピー」を押すと、1本につないだコードが手に入ります。デモと同じThree.js 0.160.1を、<code>THREE</code>という名前で読み込んだページで動きます。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="部品の一覧">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">部品</th><th className="p-2 text-left">受け持つ仕事</th><th className="p-2 text-left">説明するページ</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">土台</td><td className="p-2">描く先、明るさと色の仕上げ、カメラを動かす操作</td><td className="p-2"><PageLink href="/threejs/ocean/hdr">HDRと後処理</PageLink></td></tr>
            <tr className="border-t border-border"><td className="p-2">空・雲・波・海面</td><td className="p-2">海のシェーダー編で作った部品を、そのまま使う</td><td className="p-2"><PageLink href="/threejs/ocean/sky">空と雲を計算で描く</PageLink>、<PageLink href="/threejs/ocean/fft">風から波を作る（FFT）</PageLink>、<PageLink href="/threejs/ocean/surface">海面の光</PageLink></td></tr>
            <tr className="border-t border-border"><td className="p-2">物を作る道具、日差しと影</td><td className="p-2">曲面の形、塗装の素材、物が落とす影、物に映る空</td><td className="p-2"><PageLink href="/threejs/ocean/voyage">船を浮かべて仕上げる</PageLink></td></tr>
            <tr className="border-t border-border"><td className="p-2">島</td><td className="p-2">山の形、岩・草・木・砂、波打ち際、地面の高さ</td><td className="p-2"><PageLink href="/threejs/game-dev/terrain">地形と空の環境</PageLink></td></tr>
            <tr className="border-t border-border"><td className="p-2">機体、操縦席と計器盤</td><td className="p-2">胴体と翼の形、塗装、プロペラ、舵（翼の後ろで動く面）</td><td className="p-2"><PageLink href="/threejs/game-dev/aircraft">飛行機モデルと操作</PageLink></td></tr>
            <tr className="border-t border-border"><td className="p-2">飛び方と操縦の助け</td><td className="p-2">推力（エンジンが前へ引く力）・抗力（空気の抵抗）・揚力（翼が機体を持ち上げる力）・重力から、速さと向きを求める計算</td><td className="p-2"><PageLink href="/threejs/game-dev/physics">飛行物理シミュレーション</PageLink></td></tr>
            <tr className="border-t border-border"><td className="p-2">世界</td><td className="p-2">天気・影・背景を進める順番、翼の先の渦</td><td className="p-2">このページ</td></tr>
            <tr className="border-t border-border"><td className="p-2">自動操縦</td><td className="p-2">島を一周する道筋と、そこへ向ける操縦</td><td className="p-2">このページ</td></tr>
            <tr className="border-t border-border"><td className="p-2">カメラ</td><td className="p-2">後ろから追う・操縦席・見送るの3つの視点</td><td className="p-2"><PageLink href="/threejs/game-dev/camera">カメラ追従と視点切替</PageLink></td></tr>
            <tr className="border-t border-border"><td className="p-2">計器、ゲーム</td><td className="p-2">速さと高さの表示、輪と得点、キーと指の入力</td><td className="p-2"><PageLink href="/threejs/game-dev/hud-gameloop">HUD・スコア・ゲームループ</PageLink></td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        部品の間でやり取りするのは、機体の状態を入れた<code>flight</code>という1つのオブジェクトです。位置・速さ・進む向き・翼の傾き・エンジンの出力などが入っています。
        書き換えるのは、操縦（自動操縦とゲーム）と飛び方の部品です。機体の3D・カメラ・計器は読むだけなので、増やしても飛び方は変わりません。
        自動操縦から人の操縦へ替わるときも、変わるのは「どれだけ傾け、どれだけ昇りたいか」とエンジンの出力を決める所だけです。その先は、同じコードが動きます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">1フレームの中の順番を決める</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        毎フレーム、次の関数が1回呼ばれます。<code>t</code>は場面の時刻、<code>dt</code>は今回のフレームで場面を進める時間、<code>real</code>は止めている間も進む実際の時間です。単位はどれも秒です。
      </p>
      <CodeBlock language="js" title="毎フレームの処理" code={excerpt(FLIGHT.overviewDemo, "onFrame.push((t, dt, real) => {", "});")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        並べ方の決まりは1つです。ある値を読む処理は、その値を書く処理の後に置きます。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">処理</th><th className="p-2 text-left">読む値</th><th className="p-2 text-left">書く値</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2"><code>prepareWorld</code>（世界の用意）</td><td className="p-2">時刻、天気</td><td className="p-2">空と波の画像、島の高さ、山の影</td></tr>
            <tr className="border-t border-border"><td className="p-2"><code>autopilot</code>（操縦の入力）</td><td className="p-2">機体の位置・速さ・向き、道筋</td><td className="p-2">翼の傾き、揚力係数（翼が機体を持ち上げる強さを表す数）</td></tr>
            <tr className="border-t border-border"><td className="p-2"><code>stepFlight</code>（飛び方）</td><td className="p-2">翼の傾き、揚力係数、エンジンの出力</td><td className="p-2">速さ、進む向き、位置</td></tr>
            <tr className="border-t border-border"><td className="p-2"><code>posePlane</code>（機体の姿勢）</td><td className="p-2">位置、進む向き、翼の傾き、揚力係数、エンジンの出力</td><td className="p-2">3Dの機体の位置と回転、舵の角度</td></tr>
            <tr className="border-t border-border"><td className="p-2"><code>placeRig</code>（カメラ）</td><td className="p-2">機体の位置・向き・速さ、地面の高さ</td><td className="p-2">カメラの位置と向き、画角（写る範囲の角度）</td></tr>
            <tr className="border-t border-border"><td className="p-2"><code>updateTrails</code>（翼の先の渦）</td><td className="p-2">機体の姿勢、揚力係数と速さ、カメラの位置</td><td className="p-2">筋の頂点の位置と濃さ</td></tr>
            <tr className="border-t border-border"><td className="p-2"><code>finishWorld</code>（影・地面・背景）</td><td className="p-2">機体とカメラの位置と向き</td><td className="p-2">機体に当たる光の強さ、影を落とす範囲、地面の細かさ、空の見える向き</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        カメラを機体より先に動かすと、カメラは1フレーム前の機体を追います。一周の平均の速さは時速約318kmなので、1秒に60回描く画面では、1フレームで約1.5m進みます。
        描く間隔が一定なら、機体がいつも1.5mだけ遠くに見えるだけで、おかしいとは気づきません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        表に出るのは、描く間隔が乱れたときです。5回に1回だけ間隔が2倍になる画面を計算で再現すると、カメラと機体の距離は14.6mと16.1mの間を行き来しました。高さ460pxの画面では、機体の映る位置が1フレームに最大約8px動きます。
        正しい順番なら、同じ乱れの中でも距離は13.2〜13.3mに収まります。間隔の安定した端末では見つからないので、機体が震えると報告されたら、まず順番を確かめます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        背景も、カメラの後に置きます。空は、カメラの向きから画面の各点の方角を求めて描くためです。先に計算すると、旋回の間、空だけが海や島から遅れます。
        1秒に60回描く画面では、カメラの向きは1フレームに最大約0.2度変わり、高さ460pxの画面で約1.7pxのずれにあたります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        操縦の入力と飛び方は、互いの値を使います。自動操縦は機体の位置を読み、飛び方は翼の傾きを読むので、どちらを先に置いても、片方は1つ前のフレームの値を読みます。
        入力を先に置くのは、操作をそのフレームのうちに効かせるためです。後に置くと、1フレーム分（1秒に60回なら約17ミリ秒）遅れて効きます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">経過時間で動かし、長すぎる分は切り捨てる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        仕様では、<code>requestAnimationFrame</code>に渡した関数は、次に画面を書き換える前に呼ばれます。実測では、呼ばれる間隔がそろわないことがあります。
        1秒に60回の画面も120回の画面もあり、描画が間に合わなければ間隔は伸び、タブを離れている間は多くのブラウザで止まります。理由は、間隔が画面の周波数・そのときの負荷・タブの状態で決まるためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        そこで、1フレームに進む量は「1秒あたりの量×経過時間」で求めます。1フレームごとに決まった量を足すと、1秒に120回描く端末では、60回の端末の2倍の速さで進みます。
        カメラの遅れのように、残りの差を少しずつ縮める処理は、経過時間を掛けるだけではそろいません。式は
        <Link href="/threejs/game-dev/camera" className="text-primary underline mx-1">カメラ追従と視点切替</Link>
        で説明します。
      </p>
      <CodeBlock language="js" title="毎フレームの処理を呼ぶ側" code={excerpt(SEA.stage, "renderer.setAnimationLoop((ms) => {", "keepSmooth(real);") + "\n});"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>setAnimationLoop</code>は、毎フレーム呼ぶ関数を登録するThree.jsの命令で、<code>ms</code>に時刻がミリ秒で届きます。<code>last</code>は前のフレームの時刻、<code>time</code>は場面の時刻です。
        <code>onFrame</code>は毎フレーム呼ぶ関数の並びで、前の節の関数もここに入っています。<code>drawToScreen</code>は、場面を描いて明るさを整え、画面に出します。
        <code>keepSmooth</code>は、間隔の長い状態が続くと、描く画素を減らします。中身は<Link href="/threejs/ocean/voyage" className="text-primary underline mx-1">船を浮かべて仕上げる</Link>にあります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>dt</code>には、0.1秒の上限があります。上限が無いと、タブを1分離れて戻ったときに、60秒分を1回で進めることになります。
        飛び方の計算は、1回の間は力が変わらないとみなし、向きを一度に変えてから、まっすぐ進めます。刻みが長いと、弧を描くはずの曲がり角を、1本の直線で進むことになります。
        いちばんきつい曲がり角で、1回に進める時間だけを変えると、次のようになりました。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">1回に進めた時間</th><th className="p-2 text-left">1/60秒ずつ進めたときとの、位置の差</th><th className="p-2 text-left">機体の高さ（1/60秒ずつのとき）</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">0.1秒</td><td className="p-2">0.1m</td><td className="p-2">140m（140m）</td></tr>
            <tr className="border-t border-border"><td className="p-2">1秒</td><td className="p-2">9m</td><td className="p-2">139m（141m）</td></tr>
            <tr className="border-t border-border"><td className="p-2">5秒</td><td className="p-2">240m</td><td className="p-2">72m（128m）</td></tr>
            <tr className="border-t border-border"><td className="p-2">10秒</td><td className="p-2">1,157m</td><td className="p-2">海面の145m下（102m）</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        0.1秒は、このデモのために選んだ値です。平均の速さなら、進むのは約9m、機体の長さほどで済みます。1秒に10回しか計算しなくても、一周にかかる時間は同じ187.5秒です。道筋からのずれも最大8.5mで、1秒に60回のとき（7.8m）とほとんど変わりません。
        代わりに、1秒に10回も描けない端末では、ゲームの中の時間が実際の時間より遅く進みます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        見えていない間の止まり方は2通りあります。スクロールしてデモが画面の外へ出ると、IntersectionObserver（要素が画面の中に見えているかを知らせるブラウザの機能）が<code>visible</code>を<code>false</code>にします。
        関数は呼ばれ続けますが、<code>last</code>を<code>null</code>に戻して、すぐ終わります。再び見えた最初のフレームは、1/60秒だけ進みます。
        タブを離れたときは、関数そのものが呼ばれず、<code>last</code>は古いまま残ります。こちらは0.1秒の上限が受け止めます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「止める」を押すと<code>paused</code>が<code>true</code>になり、<code>dt</code>は0、<code>real</code>は進み続けます。場面を進める計算には<code>dt</code>を、視点の回り込みには<code>real</code>を渡しておくと、止めた景色を見回せます。<code>idle</code>は、止めてから絵が落ち着くまでの進み具合です。1になったら描くのをやめます。<code>stale</code>は、描く画素の数が変わったことを覚えておく印で、描く直前に画像の大きさを作り直します。
        <code>dt</code>が0になる作りでは、割り算に気をつけます。<code>posePlane</code>は舵の動きを「傾きの変化÷<code>dt</code>」から求めるので、<code>dt</code>が0より大きいときだけ割っています。
      </p>
      <InfoBox type="info" title="計算の刻みを固定する方法は、このデモでは使っていない">
        <p>
          計算の刻みを1/60秒などに固定する方法もあります。経過時間を変数（accumulatorと呼びます）にためておき、刻みの分がたまるたびに1回計算します。描く回数の違う端末でも、同じ計算を同じ回数だけ行います。
          このデモでは、1秒に10回から240回のどれで計算しても、ほぼ同じ所を飛ぶことを確かめたので、使っていません。
          コードは<Link href="/threejs/game-dev/physics" className="text-primary underline mx-1">飛行物理シミュレーション</Link>にあります。要るのは、硬いばねや積み重なった物の衝突のように、刻みが長いと揺れが大きくなっていく計算をするときや、操作の記録から同じ飛行を再現するとき、通信で対戦するときです。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">毎フレームの処理を、変わる物だけに絞る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        答えが変わらない計算は、1回だけ行って画像に残し、次からはその画像を引きます。<code>prepareWorld</code>は、その切り分けを受け持ちます。
      </p>
      <CodeBlock language="js" title="世界を用意する" code={excerpt(FLIGHT.world, "function prepareWorld(t, dt) {", "skyChanged = false;") + "\n  }\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>updateSea</code>は、空と波を1フレーム分進めます。<code>buildLand</code>は島の形、<code>lightLand</code>は山の影、<code>updateEnvironment</code>は機体に映り込む空を作ります。
        <code>landReady</code>・<code>landLit</code>・<code>skyChanged</code>は、作り終えたか、変わったかを覚えておく印です。
        <code>readGround</code>は、島の高さをGPUの画像からJavaScriptへ写します。カメラが地面にもぐらないようにするときなどに使います。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">作る物</th><th className="p-2 text-left">いつ作るか</th><th className="p-2 text-left">理由</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">波</td><td className="p-2">毎フレーム</td><td className="p-2">形が時刻で変わる</td></tr>
            <tr className="border-t border-border"><td className="p-2">空と雲</td><td className="p-2">毎フレーム、画像の1区画だけ</td><td className="p-2">雲はゆっくり流れるので、少しずつ描き直せば足りる</td></tr>
            <tr className="border-t border-border"><td className="p-2">島の形</td><td className="p-2">最初の1回だけ</td><td className="p-2">飛んでいる間、形は変わらない</td></tr>
            <tr className="border-t border-border"><td className="p-2">山の影</td><td className="p-2">天気の値が変わったとき</td><td className="p-2">影の向きは、太陽の向きで決まる</td></tr>
            <tr className="border-t border-border"><td className="p-2">機体に映り込む空</td><td className="p-2">天気の値が変わったとき</td><td className="p-2">空の色と明るさは、天気で決まる</td></tr>
            <tr className="border-t border-border"><td className="p-2">機体の影、地面の細かさ、背景</td><td className="p-2">毎フレーム</td><td className="p-2">機体とカメラが動く</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        山の影は、パソコンでは1024×1024の画像です。1画素ごとに、太陽の方へ最大56回、周りの8方向へ9回ずつ、その場所で1回の、合わせて最大129回、島の高さを調べます。1枚で約1億3500万回になり、太陽が動かなければ、答えは毎回同じです。
        描く命令を数えて確かめると、太陽を1度動かしたフレームだけ、空全体の粗い絵・山の影・映り込みを描き直し、次のフレームからは空の1区画と波だけに戻りました。空は、続く64フレームで1区画ずつ細かくなります。
        空の画像を区画に分けて描く方法は、<Link href="/threejs/ocean/sky" className="text-primary underline mx-1">空と雲を計算で描く</Link>で扱っています。
      </p>
      <CodeBlock language="js" title="天気の値が届いたとき" code={excerpt(FLIGHT.world, "function setFlightWeather(values) {", "landLit = false;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>setWeather</code>は、太陽・雲・もや・風の値をまとめて前回と比べ、同じなら<code>false</code>を返します。そのときは、ここで処理を終えます。操作の値は、天気と関係の無い物まで、まとめて1か所に届くためです。
        「カメラ追従と視点切替」のページでは、カメラの距離や遅れも、天気と一緒に届きます。ここで終えないと、距離のスライダーを動かしている間、変わっていない山の影を描き直し続けます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>sunLamp</code>は機体を照らす光です。<code>uSunColor</code>には、太陽の色に明るさ<code>SUN_POWER</code>を掛けた値が入っているので、割って色だけを取り出します。明るさは<code>finishWorld</code>が決めます。機体が山の影に入ると、暗くするためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この関数は<code>landLit</code>の印を下ろすだけで、描き直しは<code>prepareWorld</code>に任せています。1フレームの間に値が何度変わっても、描き直しは1回で済みます。
        天気の値は1つずつ見分けていないので、雲の量だけを変えたときも、山の影を描き直します。スライダーを動かした間だけの分なので、まとめて扱っています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">自動操縦は、少し先の点へ向ける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        道筋は、島の周りに置いた点をなめらかな曲線でつなぎ、等間隔に分けた点の並びです。自動操縦は、いちばん近い点を探し、その少し先の点へ向かって翼を傾けます。
      </p>
      <CodeBlock language="js" title="道筋に沿って飛ばす" code={excerpt(FLIGHT.route, "let routeAt = 0;", "  );") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>f</code>は機体の状態<code>flight</code>、<code>routePoint(i)</code>は道筋の<code>i</code>番目の点、<code>ROUTE_STEP</code>は点の間隔です。<code>near</code>は点までの距離の2乗で、次の点の方が近い間は番号<code>routeAt</code>を進めます。<code>aim</code>は1.3秒後に通る点です。
        <code>headingTo</code>は2点を結ぶ方角、<code>angleBetween</code>は2つの方角の差を返します。<code>off</code>はいまの向きと<code>aim</code>の方角のずれ、<code>rise</code>は<code>aim</code>を見上げる角度です。
        <code>clamp</code>は、値を範囲の中に収める関数です。最後の<code>steer</code>は、ほしい傾きと上昇の角度を受け取り、翼の傾きと揚力係数を少しずつ近づけます。人が操縦するときも、同じ<code>steer</code>に渡します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        1秒に曲がりたい角度<code>turn</code>を、翼の傾きに直すのが、<code>Math.atan</code>の行です。飛行機は翼を傾け、揚力の一部を横へ向けて曲がります。高さを保って曲がるときのつり合いは、次の2つです。
      </p>
      <CodeBlock
        language="text"
        title="旋回のつり合い（角度はラジアン）"
        code={`上下: 揚力 × cos(傾き) = 質量 × 重力加速度
左右: 揚力 × sin(傾き) = 質量 × 速さ × 1秒に曲がる角度

左右を上下で割ると、揚力と質量が消える
tan(傾き) = 速さ × 1秒に曲がる角度 ÷ 重力加速度`}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ここまでは物理の式です。時速318kmで1秒に10度曲がるなら、傾きは約58度になります。
        一方、1.3秒先を見ること、0.6と1.1の重み、<code>rise</code>に掛ける1.3は、この道筋に合わせて選んだ値です。傾きを1.2ラジアン（約69度）まで、上昇と降下の角度を0.4ラジアン（約23度）までとする上限も、同じように選びました。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>bend</code>は、少し先の道筋の曲がり方です。先の3点<code>a</code>・<code>b</code>・<code>c</code>から、いまの速さで道筋どおりに飛ぶと、1秒に向きが何ラジアン変わるかを求めます。<code>off</code>だけで曲がると、ずれが生まれてから傾き始めるので、曲がり角で外へふくらみます。<code>bend</code>を足すと、ずれる前に傾きます。
        値を変えて一周させると、次の違いが出ました。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">変え方</th><th className="p-2 text-left">いちばんきつい曲がり角でのずれ</th><th className="p-2 text-left">一周で、翼が揺れ戻った回数</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">そのまま</td><td className="p-2">内側へ7m、続けて外側へ3m</td><td className="p-2">22回</td></tr>
            <tr className="border-t border-border"><td className="p-2"><code>bend</code>を使わない</td><td className="p-2">外側へ15m</td><td className="p-2">20回</td></tr>
            <tr className="border-t border-border"><td className="p-2">0.3秒先を見る</td><td className="p-2">外側へ17m</td><td className="p-2">87回</td></tr>
            <tr className="border-t border-border"><td className="p-2">4秒先を見る</td><td className="p-2">内側へ68m</td><td className="p-2">26回</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        揺れ戻りは、傾きが2度以上動いてから反対へ動いた回数です。近すぎる点を見ると、わずかなずれでも方角の差が大きくなり、翼が左右に揺れ続けます。遠すぎる点を見ると、曲がり角の内側を突っ切ります。
        ゲームの輪は、この道筋の上にあり、半径は24mです。4秒先を見る設定では、いくつかの輪の外を通りました。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">翼の先の渦は、点と配列を使い回す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        揚力を生んでいる翼の先では、空気が渦を巻きます。湿った日には、渦の中心で水蒸気が水の粒になり、白い筋に見えます。このデモの筋は、揚力が大きいときほど濃くなります。
        自動操縦の曲がり方では、ほとんど見えません。最後のゲームで、機首を上げながら強く曲がると現れます。
      </p>
      <CodeBlock language="js" title="筋の先頭に、いまの翼の先を足す" code={excerpt(FLIGHT.world, "// いまの翼の先を先頭に足す", "points.unshift(head);")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>points</code>は筋をつくる点の並び、<code>TRAIL</code>はその上限の数、<code>strength</code>は筋の濃さ、<code>V</code>は<code>Vector3</code>を作る関数です。<code>tip</code>は機体から見た翼の先の位置で、<code>localToWorld</code>が世界の位置に直します。
        点が上限まで増えた後は、末尾の点を取り出し、いまの位置を書き込んで先頭に戻します。新しいオブジェクトは増えません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        頂点の位置と濃さをGPUへ渡す配列も、最初に1回だけ作り、毎フレーム中身を書き換えて<code>needsUpdate</code>を<code>true</code>にします。
        毎フレーム新しく作ると、使い終わった物を片付ける処理（ガベージコレクション）が飛んでいる途中に入り、そのフレームの間隔が伸びることがあります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">React Three Fiberで書くとき</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        上のプレビューは、素のThree.jsで動いています。React Three Fiber（R3F）では、<code>setAnimationLoop</code>の代わりに<code>useFrame</code>で毎フレームの処理を登録します。登録した関数が順に呼ばれた後、R3Fが場面を1回描きます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        気をつけるのは、呼ばれる順番です。優先度を指定しなければ、<code>useFrame</code>は登録した順に呼ばれます。登録されるのはコンポーネントが画面に加わったときで、子は親より先になり、後から加わったコンポーネントは、JSXのどこに書いても最後になります。
        機体とカメラを別々のコンポーネントで動かすと、順番がJSXの書き方しだいで変わるので、順番が大切な処理は1つの<code>useFrame</code>にまとめます。
      </p>
      <CodeBlock language="tsx" title="機体とカメラを、1つのuseFrameで順に動かす" code={R3F_CODE} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>delta</code>は前のフレームからの秒数で、上限はありません。タブに戻った直後の大きな値は、自分で抑えます。進んだ長さは<code>useRef</code>に入れます。<code>useState</code>に入れると、毎フレーム再レンダリングが起きます。
        <code>getPointAt</code>の2つ目の引数に<code>Vector3</code>を渡すと、結果がそこに書き込まれ、新しいベクトルを作らずに済みます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        コンポーネントを分けたまま順番を決めたいときは、<code>useFrame</code>の2つ目の引数に優先度を渡します。小さい数から先に呼ばれます。
        0より大きい数を渡すと自動の描画が止まり、描く命令を自分で呼ぶことになるので、順番を決めるだけなら負の数を使います。
      </p>

      <div className="mt-8">
        <CodingChallenge
          title="描く回数が違っても、同じ時刻に着くようにする"
          description="3機の紙飛行機は、1秒に60回・30回・10回描く端末を、1つの画面で真似たものです。出発から1.2秒後に、3機がそろって右の線に着くように、1回に進む長さを、速さと経過時間から求めてください。"
          preview
          edits={["plane.position.x += 0.1;"]}
          initialCode={`const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9cc6d0);
const tall = 4.9 * window.innerHeight / window.innerWidth;
const camera = new THREE.OrthographicCamera(-4.9, 4.9, tall, -tall, 0, 60);
camera.position.set(0, 24, 15);
camera.lookAt(0, 0, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
const sun = new THREE.DirectionalLight(0xfff1dc, 2);
sun.position.set(-5, 9, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8fb4bf, 1.5));

// 床：1秒に描く回数と、通り道と、出発・到着の線を、2Dのcanvasに描いて貼る
const RATES = [60, 30, 10];
const sheet = document.createElement('canvas');
sheet.width = 940;
sheet.height = 620;
const pen = sheet.getContext('2d');
pen.fillStyle = '#c9e2e7';
pen.fillRect(0, 0, 940, 620);
pen.font = 'bold 40px sans-serif';
RATES.forEach((rate, i) => {
  pen.fillStyle = '#24505d';
  pen.fillText('1秒に' + rate + '回', 30, 52 + i * 200);
  pen.fillStyle = '#e4f1f3';
  pen.fillRect(30, 70 + i * 200, 880, 120);
  pen.fillStyle = '#ffffff';
  for (const x of [178, 898]) pen.fillRect(x, 70 + i * 200, 5, 120);
});
const map = new THREE.CanvasTexture(sheet);
map.colorSpace = THREE.SRGBColorSpace;
const floorPaint = new THREE.MeshStandardMaterial({ map });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 6.2), floorPaint);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const SPEED = 6;   // 1秒に進ませたい長さ
function move(plane, dt) {
  plane.position.x += 0.1;   // 速さ×経過時間に書き換える
}

// 紙飛行機。機首の先が原点で、+xを向く
const paper = new THREE.BufferGeometry();
paper.setAttribute('position', new THREE.Float32BufferAttribute([
  0, 0, 0, -1.5, 0.12, -0.55, -1.5, 0, -0.06,
  0, 0, 0, -1.5, 0, 0.06, -1.5, 0.12, 0.55,
  0, 0, 0, -1.5, 0, -0.06, -1.5, -0.3, 0,
  0, 0, 0, -1.5, -0.3, 0, -1.5, 0, 0.06,
], 3));
paper.computeVertexNormals();
const planes = [0xffffff, 0xffd58a, 0xf5a88c].map((color, i) => {
  const material = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide });
  const plane = new THREE.Mesh(paper, material);
  plane.castShadow = true;
  plane.position.set(-2.9, 0.4, -1.55 + i * 2);
  scene.add(plane);
  return plane;
});

// 1秒に描く回数の違う端末を、1つの画面で真似る
renderer.setAnimationLoop((ms) => {
  const now = Math.min((ms / 1000) % 2.4, 1.2);   // 1.2秒飛び、1.2秒止まってから、最初に戻る
  planes.forEach((plane, i) => {
    plane.position.x = -2.9;
    // その時刻までに描いた回数だけ、進める
    for (let n = Math.floor(now * RATES[i]); n > 0; n--) move(plane, 1 / RATES[i]);
  });
  renderer.render(scene, camera);
});`}
          answer={`plane.position.x += SPEED * dt;`}
          keywords={["SPEED * dt"]}
          hints={["進む長さは「速さ×時間」です。moveの2つ目の引数dtに、前に描いてからの秒数が入っています"]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="後ろから追うカメラを付けたら、ときどき機体が前後に細かく震えて見えます。描く間隔が一定の端末では起きません。いちばんありそうな原因はどれでしょうか？"
          options={[
            { label: "カメラの位置を決めた後で、機体を動かしている", correct: true },
            { label: "経過時間に上限を付けている" },
            { label: "機体の三角形が多すぎる" },
          ]}
          explanation="カメラが1フレーム前の機体を追うと、距離は「速さ×そのフレームの経過時間」だけ伸びます。間隔が一定ならずれも一定で気づきませんが、間隔が乱れるとずれも変わり、機体が前後に動いて見えます。機体を動かしてから、カメラを置きます。"
        />
      </div>
    </PageLayout>
  );
}

/** 表の中に置く、別のページへのリンク */
function PageLink({ href, children }: { href: string; children: string }) {
  return <Link href={href} className="text-primary underline">{children}</Link>;
}
