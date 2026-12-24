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

const DEMO = flightDemo("camera");

/** デモに渡す`mode`の番号の順（demos/camera.jsと同じ） */
const VIEWS = ["後ろから追う", "操縦席", "見送る"] as const;
const CHASE = 0;

const CHASE_HOOK = `import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

// 毎フレーム作り捨てずに、使い回すベクトル
const ahead = new THREE.Vector3();
const point = new THREE.Vector3();

const angleBetween = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

interface ChaseOptions {
  distance: number;
  height: number;
  /** 向きの変化に、何秒遅れて付いていくか（0より大きい値） */
  delay: number;
}

/** 機首が+zを向いた機体を、向きだけ遅らせて後ろから追う */
export function useChaseCamera(
  target: RefObject<THREE.Group | null>,
  { distance, height, delay }: ChaseOptions,
) {
  const heading = useRef<number | null>(null);

  useFrame(({ camera }, delta) => {
    const plane = target.current;
    if (!plane) return;
    plane.getWorldDirection(ahead);
    const goal = Math.atan2(ahead.x, ahead.z);
    const now = heading.current ?? goal; // 最初のフレームは、機体の向きにそろえる
    const rate = 1 - Math.exp(-Math.min(delta, 0.1) / delay);
    const angle = now + angleBetween(now, goal) * rate;
    heading.current = angle;

    ahead.set(Math.sin(angle), 0, Math.cos(angle));
    plane.getWorldPosition(point);
    camera.position.copy(point).addScaledVector(ahead, -distance);
    camera.position.y += height;
    camera.lookAt(point.addScaledVector(ahead, 14)); // 機体より、少し先を見る
  });
}`;

const CHASE_USAGE = `import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import AircraftModel from "./AircraftModel";
import { useChaseCamera } from "./useChaseCamera";

export function Aircraft() {
  const plane = useRef<Group>(null);

  // 先に機体を進め、その後でカメラを動かす
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    plane.current?.rotateY(0.2 * dt); // 1秒に約11度、左へ曲がる
    plane.current?.translateZ(72 * dt);
  });
  useChaseCamera(plane, { distance: 13, height: 2.8, delay: 0.35 });

  return (
    <group ref={plane}>
      <AircraftModel />
    </group>
  );
}`;

export default function GameCameraPage() {
  const [mode, setMode] = useState(CHASE);
  const [distance, setDistance] = useState(13);
  const [height, setHeight] = useState(2.8);
  const [delay, setDelay] = useState(0.35);

  return (
    <PageLayout>
      <h1 className="mb-6">カメラ追従と視点切替</h1>

      <WhyNowBox tags={["向きを遅らせる", "経過時間から求める", "傾きと画角", "操縦席と見送り"]}>
        <p>
          カメラを機体の子にするだけでも、機体を追うことはできます。ただしその作りでは、機体が画面の同じ場所に固定され、翼を傾けても、傾いて見えるのは景色のほうです。
          カメラに小さな遅れ・傾き・画角（写る範囲の角度）の変化を加えると、同じ飛行でも、速さと旋回が画面から伝わります。
        </p>
        <p>このページでは、後ろから追う・操縦席から見る・通り過ぎるのを見送る、の3つのカメラを作ります。</p>
      </WhyNowBox>

      <Demo
        title="同じ飛行を、3つのカメラで見比べる"
        code={DEMO}
        height={460}
        params={{ mode, distance, height, delay }}
        controls={
          <>
            <div role="group" aria-label="視点" className="flex flex-wrap gap-2">
              {VIEWS.map((label, index) => (
                <Toggle key={label} label={label} value={mode === index} onChange={() => setMode(index)} />
              ))}
            </div>
            {mode === CHASE && (
              <>
                <ParameterSlider label="距離" value={distance} min={6} max={30} step={1} unit="m" onChange={setDistance} />
                <ParameterSlider label="高さ" value={height} min={0} max={8} step={0.2} unit="m" onChange={setHeight} />
                <ParameterSlider label="遅れ" value={delay} min={0} max={1.5} step={0.05} unit="秒" onChange={setDelay} />
              </>
            )}
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「後ろから追う」で遅れを1.5秒にすると、旋回のたびにカメラが機体の斜め後ろへずれ、傾いた翼の上面が見えます。0秒にすると、旋回中も真後ろから動きません。距離・高さ・遅れのスライダーが出るのは、この視点を選んでいる間だけです。
        この視点では、3Dの表示をドラッグすると、機体の周りを回り込めます。キーボードでは、Tabキーで3Dの表示へ移り、矢印キーを押します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「操縦席」では計器盤と傾く水平線が、「見送る」では近づいて通り過ぎる機体が見えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3つの視点は、カメラを置く所も、伝わることも違います。画角は、<Link href="/threejs/basics/camera" className="text-primary underline mx-1">カメラを理解する</Link>で説明した<code>fov</code>のことです。縦の角度で表し、小さくするほど望遠になります。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">視点</th><th className="p-2 text-left">カメラを置く所</th><th className="p-2 text-left">画角</th><th className="p-2 text-left">伝わること</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">後ろから追う</td><td className="p-2">機体の13m後ろ、2.8m上（既定の値）</td><td className="p-2">50〜64度</td><td className="p-2">機体の傾きと、周りの岩や山との間隔</td></tr>
            <tr className="border-t border-border"><td className="p-2">操縦席</td><td className="p-2">機体の中の、パイロットの目の位置</td><td className="p-2">66度</td><td className="p-2">計器の値と、これから進む方向</td></tr>
            <tr className="border-t border-border"><td className="p-2">見送る</td><td className="p-2">通り道の横。置いたら動かさない</td><td className="p-2">9〜55度</td><td className="p-2">機体の姿と、横を抜ける速さ</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        操縦に使うのは、前の2つです。見送る視点は、機体がこちらへ向かってくる間、画面の左右と操縦の左右が逆になるので、リプレイや紹介の映像に向きます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">遅らせるのは、位置ではなく向き</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        カメラの追い方を少し遅らせると、どれだけ急に曲がっているかが、機体の見える角度に現れます。このとき遅らせるのは、カメラの位置ではなく、機体を追う向きです。位置を遅らせると、機体が速いほど、カメラは後ろに取り残されます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        取り残される距離は、速さ×遅れの秒数です。このデモの機体は72m/s（時速約259km）で飛び始めるので、0.35秒遅れると72×0.35で約25m、いちばん速い97m/sでは約34m離れます。
        もとの距離の13mにこの分が加わり、速さが変わるたびに、画面の中の機体の大きさも変わります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        向きを遅らせる作りなら、機体との距離は保たれます。変わるのは、どちら側から見るかです。左へ旋回すると、カメラは少し前の向きのまま残るので、機体を左の斜め後ろから見ることになります。
        傾いた機体の上面と横腹が写り、曲がる方向が伝わります。ずれる角度は、1秒に曲がる角度×遅れの秒数です。1秒に12度曲がる旋回なら、0.35秒の遅れで約4度になります。
      </p>
      <CodeBlock language="js" title="向きを遅らせて、機体の後ろに置く" code={excerpt(FLIGHT.rig, "const r = rig;", "look.y += r.height * 0.35;")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>f</code>は機体の状態で、<code>f.p</code>が位置、<code>f.heading</code>が進む方角、<code>f.climb</code>が上下の角度、<code>f.bank</code>が翼の傾きです。
        <code>r</code>には、カメラの設定と、遅れて付いていく値が入っています。<code>easeAngle</code>と<code>ease</code>は、値を少しずつ近づける関数で、次の節で中身を見ます。
        翼の傾きだけは、遅れを7割に縮めて早めに追います。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>eased.theta</code>と<code>eased.phi</code>は、ドラッグや矢印キーで見回した角度です。<code>LEVEL</code>は、見回していないときの<code>eased.phi</code>（90度）です。
        遅れて付いていく向きに、この見回した角度を足した方角が<code>a</code>、上下の角度が<code>b</code>です。<code>eased.r</code>は、ホイールなどで近づいた分・離れた分で、距離と高さに掛ける倍率です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>back</code>は、その2つの角度から作る、機体から後ろへ伸びる長さ1のベクトルです。距離を掛けて機体の位置に足すと、カメラの位置（<code>eye</code>）になります。
        見る場所（<code>look</code>）は機体より14m先で、カメラの高さの35％だけ上に置きます。機体は画面の中央より少し下に写り、進む先が広く見えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        遅れの0.35秒と距離の13mは、操縦しやすさで選んだ値で、物理の式から出てくるものではありません。このデモの1周で測ると、向きのずれは最大で、0.35秒なら約4度、1.5秒なら約16度でした。
        機体との距離は、どちらも13.0〜13.5mの間に収まります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">1秒に描く回数が変わっても、同じ速さで近づける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        1秒に描く回数は、<Link href="/threejs/game-dev/overview" className="text-primary underline mx-1">ゲーム設計の全体像</Link>で見たとおり、画面とそのときの負荷で変わります。そのため、1回に縮める割合を固定すると、カメラの遅れが端末によって変わります。
        <code>lerp(now, goal, 0.1)</code>は、残りの差を1回に1割ずつ縮める書き方です。
        1秒に120回呼ばれる端末では、60回の端末の2倍の回数だけ縮むので、カメラは早く追いつきます。縮める割合を、前のフレームからの経過時間（<code>dt</code>）から求めると、この違いが消えます。
      </p>
      <CodeBlock language="js" title="近づける式と、角度の差" code={excerpt(FLIGHT.motion, "const ease = (now, goal, delay, dt)", "const easeAngle =")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>1 - Math.exp(-dt / delay)</code>は、<code>dt</code>秒の間に縮める割合です。<code>delay</code>秒たつと、残りの差の約63％が縮みます。
        <code>dt</code>が半分なら1回に縮む割合も小さくなり、2回重ねると元の1回と同じ結果になります。<code>Math.max</code>は、遅れを0秒にしたときに0で割らないための下限です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        1回に1割ずつ縮める書き方と、経過時間から求める式（遅れは0.35秒）を計算して比べると、次のようになります。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted">
            <tr><th className="p-2 text-left">割合の決め方</th><th className="p-2 text-left">1秒に描く回数</th><th className="p-2 text-left">1秒後に残る差</th><th className="p-2 text-left">動く目標への遅れ</th></tr>
          </thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">1割ずつ縮める</td><td className="p-2">30回</td><td className="p-2">4.2％</td><td className="p-2">0.30秒</td></tr>
            <tr className="border-t border-border"><td className="p-2">1割ずつ縮める</td><td className="p-2">60回</td><td className="p-2">0.18％</td><td className="p-2">0.15秒</td></tr>
            <tr className="border-t border-border"><td className="p-2">1割ずつ縮める</td><td className="p-2">120回</td><td className="p-2">0.0003％</td><td className="p-2">0.075秒</td></tr>
            <tr className="border-t border-border"><td className="p-2">経過時間から求める</td><td className="p-2">30回</td><td className="p-2">5.7％</td><td className="p-2">0.33秒</td></tr>
            <tr className="border-t border-border"><td className="p-2">経過時間から求める</td><td className="p-2">60回</td><td className="p-2">5.7％</td><td className="p-2">0.34秒</td></tr>
            <tr className="border-t border-border"><td className="p-2">経過時間から求める</td><td className="p-2">120回</td><td className="p-2">5.7％</td><td className="p-2">0.35秒</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        1割ずつ縮める書き方では、30回の端末と120回の端末で、遅れが4倍違います。手元の画面で調整した付いていき方が、ほかの画面では再現されません。
        経過時間から求めると、止まった目標に残る差は同じになります。動く目標への遅れは、目標が1フレームに進む分だけ変わりますが、違いは約0.01秒です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        Three.jsにも、同じ式の<code>THREE.MathUtils.damp</code>があります。<code>THREE.MathUtils.damp(now, goal, 1 / delay, dt)</code>は、<code>ease</code>と同じ値を返します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        方角を近づけるときは、もう1つ手当てが要ります。方角は1周すると元に戻るので、350度から10度へ向かうとき、そのまま引き算をすると-340度になり、カメラは遠回りをします。
        <code>angleBetween</code>は、差の<code>sin</code>と<code>cos</code>を<code>Math.atan2</code>に渡して、差を-180度から180度の間に直します。この例では20度になり、近い方から回ります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">傾きと画角で、旋回と速さを伝える</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        後ろから追うカメラには、さらに2つの変化を加えます。旋回では、カメラを翼の傾きの35％だけ傾けます。速いときは、画角を50度から最大64度まで広げます。
        どちらも、旋回と速さの感じ方を見ながら選んだ値で、物理の式ではありません。
      </p>
      <CodeBlock
        language="js"
        title="カメラの傾きと、速さで広がる画角"
        code={excerpt(FLIGHT.rig, "const CALM") + "\n\n" + excerpt(FLIGHT.rig, "// 旋回では、カメラも少しだけ傾ける", "return 50 + (CALM")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>up</code>は、カメラの上の向きを決めるベクトルです。これを横へ倒すと、<code>lookAt</code>で向けたカメラが、その分だけ傾きます。
        機体と同じだけ傾けると、機体は画面の中で水平のままになり、傾きが見えません。35％なら水平線と機体の両方が傾き、機体のほうに大きな傾きが残ります。
        翼が67度まで傾く急旋回で、カメラの傾きは約23.5度です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        画角を広げると、機体は小さく写り、画面の端を流れる景色は速くなります。どちらも、画角の半分の<code>tan</code>の比で決まります。
        50度から58度に広げると、機体は約0.84倍の大きさになり、横に同じだけ離れた景色が画面の端を通り過ぎる速さは、約1.2倍になります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        広げる量は、速さが60m/sを超えた分に0.22を掛けた値です。<code>clamp</code>は値を範囲に収める関数で、ここでは14度を上限にしています。64度に届くのは約124m/sです。このデモの飛行は72〜97m/sなので、画角はおよそ53〜58度の間で変わります。
      </p>
      <InfoBox type="info" title="動きを減らす設定では、カメラの演出を止める">
        <p>
          画面全体が大きく動く演出は、内耳の平衡感覚に障害がある人に、めまいや吐き気を起こすことがあります。カメラの傾き・揺れ・画角の変化も、これに当たります。
          このデモは、OSで動きを減らす設定にしているかを、読み込んだときに1回だけ調べて<code>CALM</code>に入れます。真のときは、カメラの揺れを止め、後ろから追うカメラの傾きと画角を固定します。
          設定が途中で変わったときにも合わせる書き方は、<Link href="/threejs/ocean/finish" className="text-primary underline mx-1">細部と仕上げ</Link>にまとめています。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">操縦席から見る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        操縦席の視点では、カメラを機体の中の決まった位置に置きます。位置は機体から見た座標で書いておき、毎フレーム、世界の座標に直します。
      </p>
      <CodeBlock language="js" title="目の位置を、世界の位置に直す" code={excerpt(FLIGHT.rig, "plane.localToWorld(eye.set(", "up.set(0, 1, 0).applyQuaternion(plane.quaternion);")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>localToWorld</code>は、物の中の座標を、その物の位置と向きに合わせて世界の座標に直すメソッドです。目の位置は、機体の中心から1.0m上、0.26m後ろです。
        <code>up</code>にも機体の回転（<code>quaternion</code>）を掛けるので、機体が左へ傾くと、水平線は右下がりに見えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この視点には、遅れを付けません。計器盤は目の0.92m前にあるので、カメラだけが遅れると、計器盤が画面の中で動いてしまいます。
        パイロットの模型は、この視点のときだけ隠します。目の位置が、ヘルメットの中に入るためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        もう1つ決めるのが、<code>near</code>です。カメラは、<code>near</code>より手前にある物を描きません。このデモは0.35mにしています。1mに変えて描くと、0.92m前の計器盤が丸ごと消えました。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        小さくし過ぎると、今度は遠くが乱れます。奥行きを記録する深度バッファは、手前を細かく、遠くを粗く刻みます。<code>near</code>を小さくすると、遠くの刻みがさらに粗くなり、刻みの幅より近い2つの面は、どちらが手前か決まらずにちらつきます。
        このデモの深度は24ビットで、刻みを対数にして遠くの粗さを抑える設定（<code>logarithmicDepthBuffer</code>）は使っていません。描く範囲の奥の端（<code>far</code>）が200kmのとき、刻みの幅を計算すると次のようになります。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">near</th><th className="p-2 text-left">1km先の刻み</th><th className="p-2 text-left">3km先の刻み</th><th className="p-2 text-left">9km先の刻み</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">1m（計器盤が消える）</td><td className="p-2">0.06m</td><td className="p-2">0.5m</td><td className="p-2">4.8m</td></tr>
            <tr className="border-t border-border"><td className="p-2">0.35m（このデモ）</td><td className="p-2">0.17m</td><td className="p-2">1.5m</td><td className="p-2">14m</td></tr>
            <tr className="border-t border-border"><td className="p-2">0.035m</td><td className="p-2">1.7m</td><td className="p-2">15m</td><td className="p-2">138m</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        刻みの幅は、およそ「距離の2乗÷（<code>near</code>×2の24乗）」で、<code>near</code>に反比例します。<code>far</code>を200kmから20kmに縮めても、1km先の刻みは0.17mのままです。
        遠くのちらつきを減らしたいときは、<code>far</code>を縮めるより、手前の物が欠けない範囲で<code>near</code>を大きくするほうが効きます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">通り過ぎるのを見送る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        見送るカメラは、機体を追いかけずに、通り道の横で待ちます。場所は変えず、機体のほうへ向きだけを変えるので、横を抜ける瞬間に背景が速く流れ、機体の速さが伝わります。
      </p>
      <CodeBlock language="js" title="通り道の横に置き、望遠で追う" code={excerpt(FLIGHT.rig, "function flyby(f, dt)", "return THREE.MathUtils.clamp(1100") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        置く場所は、2.2秒後に機体が通る所の近くです。旋回中は進む向きが変わり続けるので、2.2秒の平均にあたる、1.1秒後の向きを使います。
        <code>turnRate(f)</code>は1秒に曲がる角度で、揚力を横へ向けた分を、質量と速さで割って求めます。
        <code>aheadOf</code>は、その向きを長さ1のベクトルにして<code>back</code>に入れます。2.2秒で進む距離を掛けて機体の位置に足し、そこから横へ16m、上へ2mずらした所が、カメラの場所（<code>shot</code>）です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        横の向きは、進む向きを水平に90度回して作ります。x成分に<code>back.z</code>、z成分に<code>-back.x</code>を使っているのが、その計算です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        5.5秒たつか、機体が420mより遠くなったら、反対側に置き直します。左右は、<code>side</code>の符号を毎回入れ替えて決めます。
        このデモの1周で測ると、いちばん近づいたときの距離は、約12mから22mの間でした。曲がる分を見込まずに計算すると、約3mから49mまで開きます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        画角は、1100を距離（m）で割った値を、9度から55度の間に収めたものです。距離が20mから122mまでの間は、機体の周りの約19〜21mの範囲が、いつも画面の縦に写ります。翼の幅が約10mの機体は、その半分ほどの大きさで写り続けます。
        画角を55度に固定すると、80m先では縦に約83mの範囲が写り、同じ機体は12％ほどの大きさになります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">視点を切り替え、共通の処理で仕上げる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        視点ごとの関数は、カメラの位置（<code>eye</code>）・見る場所（<code>look</code>）・上の向き（<code>up</code>）に書き込み、画角を返すだけです。
        視点の切り替えは、どの関数を呼ぶかを選ぶ1行で済み、その後の処理は1か所にまとまります。視点によって違う所だけを、<code>r.mode</code>で分けています。
      </p>
      <CodeBlock language="js" title="視点を選び、カメラに渡す" code={excerpt(FLIGHT.rig, "const cut = ", "camera.updateMatrixWorld();")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        視点を切り替えた瞬間（<code>cut</code>）だけは、遅れを付けずに合わせます。ほかの視点を見ている間も、機体は曲がり続けています。
        前の向きから追い始めると、カメラが機体の周りを大きく回り込み、しばらく機体を見失います。望遠だった画角も、その場で切り替えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        揺れ（<code>shake</code>）は、速さが70m/sを超えたときと、揚力係数（翼が揚力を生む度合い）が1.1を超えたときに加わります。<code>smooth</code>は、1つ目の値が2つ目から3つ目へ増える間に、0から1へなめらかに変わる関数です。
        揺れの幅は、合わせても約4cmまでで、このデモの自動操縦では1cmに届きません。場面の時刻<code>t</code>から求める波の周期を、3つの方向で変えてあるので、決まった向きの往復にはなりません。
        見送るカメラは機体に付いていないので、揺れを加えません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        次に、高さを確かめます。後ろから追うカメラは、機体が上昇すると、機体より低い所へ下がります。距離13m・高さ2.8mでは、上昇の角度が約12度を超えたところからです。低空で機首を上げると、カメラが地面や海の中に入ります。
        そこで、カメラの真下にある地面の高さを<code>groundAt</code>で調べ、地面の3m上と海面の2.5m上の、高いほうより下へは行かせません。<code>groundAt</code>は、
        <Link href="/threejs/game-dev/terrain" className="text-primary underline mx-1">地形と空の環境</Link>
        で作った島の、指定した場所の高さを返します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この処理が要るのは、自分で低く飛ぶゲームや、下から見上げる向きで遠ざけたときです。このデモの自動操縦では、見回さなければ、カメラは地面や海から約30m以上離れています。
        操縦席のカメラは機体の中にあるので、この処理から外します。カメラだけを持ち上げると、機体の外へ出てしまいます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        画角も、<code>ease</code>で少しずつ近づけます。遅れは、後ろから追うときが0.5秒で、ほかの2つは、決めた画角にすぐ合うように0.02秒です。<code>camera.fov</code>は、変えただけでは描画に反映されません。<code>updateProjectionMatrix()</code>を呼んで、投影の行列を作り直します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        このコードを含む関数<code>placeRig</code>は、機体を進めて、模型の姿勢を合わせた後に呼びます。先に呼ぶと、カメラは1フレーム前の機体を追います。並べ方の決まりは、<Link href="/threejs/game-dev/overview" className="text-primary underline mx-1">ゲーム設計の全体像</Link>で説明しています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>placeRig</code>には、時間を2つ渡しています。場面を進める時間の<code>dt</code>は、止めている間は0になります。<code>real</code>は、止めている間も進む実際の時間です。
        機体を追う遅れには<code>dt</code>を、ドラッグの見回しと画角には<code>real</code>を使うので、止めた場面も好きな向きから眺められます。どちらも、1フレームに0.1秒までです。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">React Three Fiberで書くとき</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        このページのプレビューは、素のThree.jsで動いています。React Three Fiber（R3F）では、カメラの動きをカスタムフックに切り出し、<code>useFrame</code>の中で動かします。
        遅れの式は同じで、経過時間は<code>useFrame</code>の2つ目の引数から受け取ります。
      </p>
      <CodeBlock language="tsx" title="useChaseCamera.ts" code={CHASE_HOOK} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        遅れて付いていく向きは<code>useRef</code>に、計算に使うベクトルは関数の外の定数に置きます。毎フレームの<code>setState</code>は、そのたびに再レンダリングを起こします。
        毎フレームの<code>new THREE.Vector3()</code>は、使い捨てのオブジェクトを増やし、メモリを片付ける処理（ガベージコレクション）を招きます。上下の角度と翼の傾きは省いてあり、同じ形で足せます。
      </p>
      <CodeBlock language="tsx" title="機体のコンポーネントで使う" code={CHASE_USAGE} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>AircraftModel</code>は、自分の機体のコンポーネントに置き換えてください。優先度が同じ<code>useFrame</code>は、登録した順に呼ばれます。機体より先にカメラを動かすと、カメラは1フレーム前の位置を追います。72m/sで1秒に60回描くときは、1.2mのずれです。
        1フレームの長さがばらつくと、ずれの大きさも変わり、機体が画面の中で前後に揺れます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>OrbitControls</code>とは、同時に使いません。どちらも毎フレーム、同じカメラの位置と向きを書き込むので、後から書いたほうだけが残ります。
        このコードにdreiの<code>OrbitControls</code>を足して動かすと、ドラッグしても画面は変わりませんでした。見回しを付けたいときは、このページのデモと同じように、ドラッグした角度を、遅れて付いていく向きに足します。
      </p>

      <div className="mt-8">
        <CodingChallenge
          title="動かす回数が違う2台のカメラを、そろえる"
          description="路面の数字は、カメラを1秒に動かす回数です。2台とも、同じ0.4秒の間に、機体の後ろの白い線へ近づきます。いまは1回に1割ずつ縮めているので、回数の少ない右のカメラが遅れます。先頭のrateを、経過時間のdtとMath.expから割合を求める式にして、2台の位置をそろえてください。"
          preview
          edits={["return 0.1;"]}
          initialCode={`// カメラが1回に縮める割合。dtは、前に動かしてからの秒数
function rate(dt) {
  return 0.1;   // dtを使う式に書き換える
}

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc3d2cf, 20, 75);
scene.background = scene.fog.color;
const aspect = window.innerWidth / window.innerHeight;
const view = new THREE.PerspectiveCamera(Math.max(30, 18 / aspect), aspect, 0.1, 200);
view.position.set(0, 14, 14.5);
view.lookAt(0, 0, 0.2);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
const sun = new THREE.DirectionalLight(0xfff0d8, 2.6);
sun.position.set(-6, 12, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
scene.add(sun, new THREE.HemisphereLight(0xe4eeff, 0x8a948c, 1.8));

const add = (parent, geometry, look, x, y, z) => {
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ roughness: 0.6, ...look }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
};
const white = { color: 0xf7f8f7 };
add(
  scene,
  new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2),
  { color: 0x8aa88f }, 0, 0, 0,
);

const START = 6, GOAL = -1.8, TIME = 0.4;   // 0.4秒の間、機体の後ろの白い線へ近づく
const lanes = [[60, -1.5, 0xf26b3a], [15, 1.5, 0x3d8fe0]].map(([fps, x, color]) => {
  add(scene, new THREE.BoxGeometry(2.7, 0.06, 90), { color: 0x56626b }, x, 0, -25);
  add(scene, new THREE.BoxGeometry(2.7, 0.02, 0.1), white, x, 0.04, GOAL);
  // 路面の数字は、1秒に動かす回数
  const ink = document.createElement('canvas').getContext('2d');
  Object.assign(ink, { font: 'bold 150px sans-serif', textAlign: 'center', fillStyle: '#fff' })
    .fillText(fps, 150, 130);
  const number = { map: new THREE.CanvasTexture(ink.canvas), transparent: true };
  add(scene, new THREE.PlaneGeometry(3, 2.6).rotateX(-Math.PI / 2), number, x, 0.05, -7.6);
  const body = add(
    scene,
    new THREE.CapsuleGeometry(0.22, 1.4, 8, 24).rotateX(Math.PI / 2),
    white, x, 0.7, GOAL - 2.2,
  );
  add(body, new THREE.BoxGeometry(2.3, 0.07, 0.5), white, 0, 0, -0.15);
  add(body, new THREE.BoxGeometry(0.07, 0.5, 0.3), { color }, 0, 0.25, 0.75);
  const rig = add(scene, new THREE.BoxGeometry(0.6, 0.5, 0.75), { color }, x, 0.6, START);
  add(
    rig,
    new THREE.CylinderGeometry(0.17, 0.21, 0.3, 24).rotateX(Math.PI / 2),
    { color: 0x23292e }, 0, 0, -0.5,
  );
  const track = [START];
  for (let i = 1; i <= fps * TIME; i++) {
    track.push(track[i - 1] + (GOAL - track[i - 1]) * rate(1 / fps));
    if (i % (fps / 15) === 0) {   // 1/15秒ごとの印
      add(scene, new THREE.SphereGeometry(0.14), { color }, x + 0.9, 0.17, track[i]);
    }
  }
  return { fps, rig, track };
});

renderer.setAnimationLoop((ms) => {
  const t = Math.min((ms / 1000 % 4) / 5, TIME);   // 5倍ゆっくり見せる
  for (const { fps, rig, track } of lanes) rig.position.z = track[Math.floor(t * fps + 1e-6)];
  renderer.render(scene, view);
});`}
          answer={`return 1 - Math.exp(-6 * dt);`}
          keywords={["1 - Math.exp("]}
          hints={["1から、Math.expの値を引いて返します。Math.expには、近づく速さの数（6くらい）とdtを掛けた値を、マイナスを付けて渡します"]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="機体を後ろから追うカメラで、カメラの位置そのものを0.35秒遅らせました。機体が40m/sから80m/sに加速すると、画面はどう変わるでしょうか？"
          options={[
            { label: "カメラが機体から離れ、機体が小さくなる", correct: true },
            { label: "機体の大きさは変わらず、機体の横腹が見えるようになる" },
            { label: "機体の大きさは変わらず、水平線が傾く" },
          ]}
          explanation="位置を遅らせると、カメラは「速さ×遅れ」の分だけ後ろに離れます。40m/sでは14m、80m/sでは28mです。向きだけを遅らせる作りにすると、速さが変わっても距離は保たれ、旋回したときにだけ、見る角度が変わります。"
        />
      </div>
    </PageLayout>
  );
}
