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

const DEMO = flightDemo("physics");

interface Settings {
  /** エンジンの出力（％）。デモの中で0〜1に直す */
  thrust: number;
  /** 揚力係数 */
  lift: number;
  /** 重力加速度（m/s²） */
  gravity: number;
}

const CLIMBING: Settings = { thrust: 60, lift: 0.32, gravity: 9.8 };
const FLIGHTS: readonly { name: string; values: Settings }[] = [
  { name: "上っていく", values: CLIMBING },
  { name: "水平に飛ぶ", values: { thrust: 36, lift: 0.32, gravity: 9.8 } },
  { name: "滑空する", values: { thrust: 0, lift: 0.32, gravity: 9.8 } },
  { name: "波を打つ", values: { thrust: 25, lift: 0.5, gravity: 9.8 } },
];

const FIXED_STEP_CODE = `const STEP = 1 / 60; // 計算の刻み。描く回数が変わっても、この値は変えない
let rest = 0; // まだ計算に使っていない時間
onFrame.push((t, dt) => {
  rest += dt;
  while (rest >= STEP) {
    steer(flight, want, STEP);
    stepFlight(flight, STEP);
    rest -= STEP;
  }
});`;

const HOOKS_CODE = `import { useEffect, useRef, useState, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { LIFT_PER_RADIAN, steer, stepFlight, type Flight, type Want } from "./motion";

/** 機体を進めて、3Dの位置と向きに写す */
export function useFlight(flight: RefObject<Flight>, want: RefObject<Want>) {
  const plane = useRef<Group>(null);
  useFrame((_, delta) => {
    const f = flight.current;
    const dt = Math.min(delta, 0.1);
    steer(f, want.current, dt);
    stepFlight(f, dt);
    const attack = (f.lift - 0.25) / LIFT_PER_RADIAN;
    plane.current?.position.copy(f.p);
    plane.current?.rotation.set(-(f.climb + attack), f.heading, -f.bank, "YXZ");
  });
  return plane;
}

/** 画面に出す速さ（km/h）。1秒に5回だけ読み取る */
export function useSpeed(flight: RefObject<Flight>) {
  const [speed, setSpeed] = useState(0);
  useEffect(() => {
    const read = () => setSpeed(Math.round(flight.current.speed * 3.6));
    const timer = window.setInterval(read, 200);
    return () => window.clearInterval(timer);
  }, [flight]);
  return speed;
}`;

const COMPONENTS_CODE = `import { useRef, type RefObject } from "react";
import { Canvas } from "@react-three/fiber";
import { createFlight, type Flight, type Want } from "./motion";
import { useFlight, useSpeed } from "./useFlight";
import PlaneModel from "./PlaneModel";

interface PlaneProps {
  flight: RefObject<Flight>;
  want: RefObject<Want>;
}

function Plane({ flight, want }: PlaneProps) {
  const plane = useFlight(flight, want);
  return (
    <group ref={plane}>
      <PlaneModel />
    </group>
  );
}

function Speed({ flight }: Pick<PlaneProps, "flight">) {
  return <p>{useSpeed(flight)} km/h</p>;
}

export default function FlightGame() {
  const flight = useRef(createFlight());
  const want = useRef<Want>({ bank: 0, climb: 0 }); // キー入力の処理が書き換える
  return (
    <>
      <Canvas>
        <Plane flight={flight} want={want} />
      </Canvas>
      <Speed flight={flight} />
    </>
  );
}`;

interface TableProps {
  head: readonly string[];
  rows: readonly (readonly string[])[];
}

/** 1列目を行の見出しにした表 */
function Table({ head, rows }: TableProps) {
  return (
    <div className="overflow-x-auto mb-6">
      <table className="w-full text-sm border border-border">
        <thead className="bg-muted">
          <tr>{head.map((name) => <th key={name} scope="col" className="p-2 text-left">{name}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([name, ...cells]) => (
            <tr key={name} className="border-t border-border">
              <th scope="row" className="p-2 text-left font-normal">{name}</th>
              {cells.map((cell, index) => <td key={head[index + 1]} className="p-2">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function PhysicsPage() {
  const [settings, setSettings] = useState(CLIMBING);
  const change = (key: keyof Settings) => (value: number) => setSettings({ ...settings, [key]: value });

  return (
    <PageLayout>
      <h1 className="mb-6">飛行物理シミュレーション</h1>

      <WhyNowBox tags={["4つの力", "つり合う速さ", "旋回と失速", "計算の刻み"]}>
        <p>
          キーを押した分だけ位置をずらす書き方でも、機体は画面の中を動きます。ただし、上っても速さは変わらず、翼を傾けても曲がりません。速さ・高さ・向きの関係は、1つずつ自分で決めて書くことになります。
        </p>
        <p>
          推力・抗力・揚力・重力の4つの力から動きを求めると、上れば遅くなり、傾ければ曲がる、という関係が計算の結果として出てきます。
          このページでは、そのための短い計算と、プレイヤーの入力を物理につなぐ方法を、数値で確かめながら見ていきます。
        </p>
      </WhyNowBox>

      <Demo
        title="4つの力と、機体の動き"
        code={DEMO}
        height={460}
        params={{ ...settings }}
        controls={
          <>
            <div role="group" aria-label="飛び方" className="flex flex-wrap gap-2">
              {FLIGHTS.map(({ name, values }) => (
                // スライダーで値を動かすと、どのボタンも選ばれていない表示になる
                <Toggle key={name} label={name} value={settings === values} onChange={() => setSettings(values)} />
              ))}
            </div>
            <ParameterSlider label="出力" value={settings.thrust} min={0} max={100} step={1} unit="％" onChange={change("thrust")} />
            <ParameterSlider label="揚力係数" value={settings.lift} min={0} max={1.2} step={0.02} onChange={change("lift")} />
            <ParameterSlider label="重力" value={settings.gravity} min={1.6} max={15} step={0.1} unit="m/s²" onChange={change("gravity")} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        矢印の長さは力の大きさに比例し、機体の後ろに伸びる線は、通ってきた道筋です。「出力」はエンジンをどれだけ強く回すか、「揚力係数」は翼が空気からどれだけの揚力を引き出すかを表します。
        前へ引く力の「推力」は、出力が同じでも、速く飛ぶほど小さくなります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「水平に飛ぶ」を選ぶと、上下に揺れながら、画面の下の「1秒に」の値が0へ近づきます。そこから出力だけを上げると、落ち着いた後の速さはほとんど変わらず、1秒に上る高さが増えます。
        「上っていく」から重力だけを15m/s²へ上げると、機体は沈みながら速くなり、上下に揺れた後、約306km/hに落ち着きます。支える重さが増えた分、速く飛ばないと揚力が足りないためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「波を打つ」では、下って速くなり、上って遅くなる動きを、約25秒の周期で繰り返します。出力60％のまま揚力係数を1.0まで一気に上げると、宙返りを始めます。
        海に着くか、高さが1,500mを超えるか、約10km進むと、機体は初めの位置に戻ります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">4つの力を、速さから求める</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        機体に掛かる力は4つです。エンジンが前へ引く推力、空気が動きを妨げる抗力、翼が空気から受けて機体を支える揚力、そして重力です。
        揚力と抗力は速さの2乗に比例するので、速さが2倍になると4倍になります。
      </p>
      <Table
        head={["力", "大きさの式", "向き", "水平飛行のとき"]}
        rows={[
          ["揚力", "½ × 空気の密度 × 速さ² × 翼の面積 × 揚力係数", "進む向きと直角", "約12,250N"],
          ["重力", "質量 × 重力加速度", "真下", "12,250N"],
          ["推力", "6,400N × 出力 × (1 − 速さ ÷ 150m/s)", "進む向き", "約1,250N"],
          ["抗力", "½ × 空気の密度 × 速さ² × 翼の面積 × 抗力係数", "進む向きの反対", "約1,250N"],
        ]}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        右端の列は、出力36％・揚力係数0.32で飛ばし、248km/hで落ち着いたときの値です。N（ニュートン）は力の単位で、約100gの物に掛かる重力が1Nです。
        揚力は重力と、推力は抗力とつり合っています。重力の約10分の1の推力で、水平に飛び続けられることが分かります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        揚力係数は、迎え角（翼と空気の流れの角度）を大きくすると増えます。デモのスライダーは、迎え角ではなく、揚力係数を直接決めています。
      </p>
      <CodeBlock
        language="js"
        title="この機体の数値と、stepFlightの前半"
        code={[
          excerpt(FLIGHT.motion, "const CRAFT = {", "const AIR = 1.225"),
          excerpt(FLIGHT.motion, "// 力の大きさ。揚力と抗力は", "f.thrustForce = CRAFT.thrust"),
        ].join("\n\n")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>f</code>は、機体の位置・速さ・角度などを入れたオブジェクトです。<code>q</code>には、揚力と抗力の式に共通する部分をまとめています。
        抗力係数は2つの和です。<code>dragBase</code>は機体の形と表面の摩擦で決まり、<code>dragLift</code>の分は、揚力係数の2乗に比例して増えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        揚力・抗力・重力の式は、実際の飛行機にも当てはまる物理の式です。一方、<code>CRAFT</code>の数値は、小型のプロペラ機を想定して選びました。計算を短くするために、次の点は簡略にしています。
      </p>
      <Table
        head={["実際の飛行機", "この部品"]}
        rows={[
          ["舵が機体を回し、迎え角と翼の傾きが変わる", "機体を1つの点とみなし、揚力係数と傾きを直接決める。横滑りも起きない"],
          ["プロペラの推力は、速さ・出力・空気の密度で変わる", "速さに合わせて直線で減らす。180〜360km/hでは、出力を一定とみなした式（出力 ÷ 速さ）との差が約11％に収まる"],
          ["高く上るほど空気が薄くなり、力も小さくなる", "海面の高さの密度のまま変えない。高さ300mでの差は約3％"],
          ["迎え角が大きくなりすぎると、揚力が減る（失速）", "揚力係数を1.5で止める"],
        ]}
      />

      <h2 className="text-2xl font-bold mt-10 mb-4">力を、進む向きと直角の向きに分ける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        力を質量で割ると加速度になります。このとき、進む向きに沿った力と、進む向きと直角の力に分けて使います。沿った力は速さだけを変え、直角の力は向きだけを変えるからです。
      </p>
      <CodeBlock
        language="js"
        title="stepFlightの後半。速さ・向き・位置の順に進める"
        code={[
          excerpt(FLIGHT.motion, "// 進む向き。headingが0なら", "const ahead = V(0, 0, 0);"),
          excerpt(FLIGHT.motion, "// 進む向きの力で、速さが変わる", "f.p.addScaledVector(aheadOf"),
        ].join("\n\n")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>aheadOf</code>は、方角（<code>heading</code>）と上下の角度（<code>climb</code>）から、進む向きを表す長さ1のベクトルを求め、2つ目の引数に書き込みます。
        <code>V</code>は<code>new THREE.Vector3</code>を短く書くための関数です。<code>ahead</code>は、毎フレーム新しいベクトルを作らないように、1つを使い回しています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>push</code>は、進む向きの加速度です。推力から抗力を引き、上っているときは重力の一部も引きます。
        <code>up</code>は進む向きを上へ曲げる加速度、<code>side</code>は横へ曲げる加速度です。翼を傾けていなければ、<code>side</code>は0になります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        曲げる加速度を速さで割ると、1秒に変わる角度になります。同じ力でも、速いほど向きは変わりにくくなります。
        方角（<code>heading</code>）の式で<code>Math.cos(f.climb)</code>も掛けて割るのは、急な角度で上るほど水平に進む速さが小さくなり、方角が大きく変わるためです。
        <code>Math.max(15, …)</code>は、速さが0に近づいたときに、割り算の結果が大きくなりすぎるのを防ぐ下限です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        位置と速度をベクトルで持ち、4つの力を足した加速度で進める書き方もあります。表している物理は同じで、刻みを十分に細かくすると、20秒後の位置の差は1cmでした。違いは、刻みが粗いときに出ます。
        速度のベクトルに直角の加速度を足すと、その分だけ長さも伸びるので、機体のエネルギーが少しずつ増えます。
        60度に傾けた旋回を1秒に60回の計算で20秒進めると、高さのずれは、ベクトルの形で5.2m、角度の形で0.15mでした。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        一方、角度の形では、真上や真下に近い向きで<code>Math.cos(f.climb)</code>が0に近づき、方角が定まらなくなります。
        曲芸飛行を主役にするなら、速度はベクトルで、機体の姿勢はクォータニオン（回転を4つの数で表す方法）で持ちます。このゲームは、上る角度を約32度までに抑えているので、角度の形で足ります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        描くときは、進む向きから機体の姿勢を作ります。機首は、進む向きよりも迎え角の分だけ上を向きます。
      </p>
      <CodeBlock language="js" title="進む向きと揚力係数から、機体の姿勢を決める" code={excerpt(FLIGHT.motion, "const attack = (f.lift", "plane.rotation.set(")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>LIFT_PER_RADIAN</code>は、迎え角が1ラジアン（約57度）増えたときに揚力係数が増える量で、5.2にしています。0.25は、機首の向きと進む向きがそろうときの揚力係数です。
        どちらも、この機体のために決めた値です。揚力係数0.32では0.8度、1.0では8.3度だけ、機首が上がります。
        <code>'YXZ'</code>の意味は、<Link href="/threejs/game-dev/aircraft" className="text-primary underline mx-1">飛行機モデルと操作</Link>で説明しています。
      </p>
      <InfoBox type="warning" title="揚力の向きは「世界の上」ではない">
        <p>
          揚力をいつも真上へ足すと、上っている間は、揚力が機体を前へも押します。速くなると揚力が増え、さらに速くなる、という繰り返しが止まりません。
          出力60％・揚力係数0.5で試すと、252km/hで飛び始めた機体が、10秒あまりで1,000km/hを超えました。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">揚力係数で、つり合う速さが決まる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水平に飛び続けるのは、揚力と重力が同じ大きさのときです。揚力の式を速さについて解くと、揚力係数ごとに、つり合う速さが1つ決まります。
      </p>
      <p className="mb-4 p-3 rounded-md border border-border bg-muted text-sm text-foreground overflow-x-auto">
        つり合う速さ = √(2 × 質量 × 重力加速度 ÷ (空気の密度 × 翼の面積 × 揚力係数))
      </p>
      <Table
        head={["揚力係数", "つり合う速さ", "水平飛行に要る出力"]}
        rows={[
          ["0.20", "313km/h", "67％"],
          ["0.32", "248km/h", "36％"],
          ["0.50", "198km/h", "25％"],
          ["0.80", "157km/h", "21％"],
          ["1.20", "128km/h", "22％"],
        ]}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        揚力係数を大きくするほど、遅い速さでつり合います。0.8から1.2へ上げても要る出力が減らないのは、揚力係数の2乗に比例する抗力が増えるためです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        出力を上げても、落ち着く速さはほとんど変わりません。増えた推力は、機体を高い所へ運ぶ仕事に使われます。
        デモの出力を36％から100％へ上げると、落ち着いた後の速さは248km/hから246km/hとほぼ同じで、1秒に12.6mずつ上るようになります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        値を変えた直後は、つり合う速さを通り過ぎて揺れます。速さが余っていると、揚力が重力に勝って上ります。上ると遅くなり、揚力が減って下ります。下ると速くなり、また上ります。
        速さと高さを交換し続ける、この長い周期の揺れを、フゴイド運動と呼びます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        周期は「√2 × π × 速さ ÷ 重力加速度」という近似式で見積もれます。上の表のつり合う速さを入れた値と、部品のコードを動かして測った値を並べます。測った値は、速さがいちばん大きくなる時刻の間隔です。
      </p>
      <Table
        head={["揚力係数", "周期（測った値）", "周期（近似式）"]}
        rows={[
          ["0.20", "40.1秒", "39.5秒"],
          ["0.32", "31.4秒", "31.2秒"],
          ["0.50", "25.0秒", "25.0秒"],
          ["0.80", "19.8秒", "19.7秒"],
          ["1.20", "16.2秒", "16.1秒"],
        ]}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        実在の機体では、哨戒機P2V-7の改造機について、約320km/hでの周期が43.5秒と計算されています。近似式では約40秒です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        揺れは、抗力で少しずつ小さくなります。揚力係数0.32・出力60％では、揺れ幅が半分になるまで約35秒かかりました。
        揚力係数を一気に大きくすると、上る勢いのまま真上を越えて、宙返りになります。出力60％では、0.32から0.9前後まで上げたときが、その境目でした。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">翼を傾けると曲がり、失速に近づく</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        揚力は翼と直角に働くので、翼を傾けると、揚力の一部が横を向きます。飛行機は、この横向きの分で曲がります。
        その代わり、上向きの分は<code>cos(傾き)</code>倍に減ります。高さを保って曲がるには、揚力を<code>1 ÷ cos(傾き)</code>倍に増やします。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        高さを保って曲がるときの1秒に曲がる角度（ラジアン）は、「重力加速度 × tan(傾き) ÷ 速さ」です。<Link href="/threejs/game-dev/overview" className="text-primary underline mx-1">ゲーム設計の全体像</Link>で見た、旋回のつり合いの式を、角度について解いた形です。
        旋回の半径は「速さ² ÷ (重力加速度 × tan(傾き))」で、どちらの式にも質量は入りません。
        259km/h（72m/s）で曲がるときの値を、表にまとめます。
      </p>
      <Table
        head={["傾き", "要る揚力", "1秒に曲がる角度", "旋回の半径"]}
        rows={[
          ["0度", "1.00倍", "0度", "まっすぐ"],
          ["30度", "1.15倍", "4.5度", "916m"],
          ["45度", "1.41倍", "7.8度", "529m"],
          ["60度", "2.00倍", "13.5度", "305m"],
          ["69度（ゲームの最大）", "2.76倍", "20.1度", "206m"],
        ]}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        輪や障害物を並べるときは、旋回の半径より急な曲がりを作らないことが、無理なく飛べるコースの目安になります。
        実際の飛行機が着陸の進入や空中での待機に使う、標準の旋回は1秒に3度です。このゲームは、短い時間で向きを変えられるように、その約7倍の速さで曲がれる傾きまで許しています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        深く傾けるほど揚力が多く要るので、高さを保てる速さの下限も上がります。次の表は、揚力係数を上限の1.5まで使ったときの値です。
      </p>
      <Table
        head={["傾き", "高さを保てる、いちばん遅い速さ"]}
        rows={[
          ["0度", "114km/h"],
          ["30度", "123km/h"],
          ["45度", "136km/h"],
          ["60度", "162km/h"],
          ["69度（ゲームの最大）", "190km/h"],
        ]}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        揚力係数に上限があるのは、迎え角を大きくしすぎると、空気の流れが翼の上面からはがれるためです。実際の翼では、そこから揚力が減り始めます。これが失速です。
        この部品では、揚力係数を<code>liftMax</code>の1.5で止めるだけにして、その先で揚力が減る動きを省いています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        上限で止めるだけでも、遅すぎる飛行の影響は出ます。出力80％・332km/hの水平飛行から、31.5度で上り続けるように操縦すると、18秒で105km/hまで遅くなり、上限に届きました。
        その後は角度を保てず、約5秒で進む向きが下へ変わります。失速そのものを遊びの要素にするなら、上限を超えたら揚力係数を下げ、抗力を増やす式に替えます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">ほしい角度から、揚力係数を逆算する</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        上下のキーで揚力係数を直接変えると、フゴイド運動がそのまま操縦に出ます。
        248km/hの水平飛行で、揚力係数を2秒だけ0.5に上げて戻すと、進む向きは上へ8.5度まで曲がりました。その後も、16秒後に下へ6.7度、32秒後に上へ4.8度と、キーを離してからも揺れ続けます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        そこで、プレイヤーの入力を、ほしい上昇の角度と、ほしい翼の傾きとして受け取ります。必要な揚力係数は、コードの側で逆算します。
      </p>
      <CodeBlock language="js" title="入力から、必要な揚力係数を求める" code={excerpt(FLIGHT.motion, "function steer(f, want, dt) {", "f.lift = ease(f.lift") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>want</code>がプレイヤーの入力です。<code>turn</code>は、1秒に変えたい上下の角度で、ほしい角度との差に比例させています。<code>force</code>は、その曲げに要る力に、重力を支える分を足した値です。
        最後の<code>need</code>で、揚力の式を揚力係数について解いています。傾きの<code>cos</code>で割っているので、翼を傾けると揚力係数が増え、曲がっても高さが保たれます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>Math.max(0.35, …)</code>は、傾きが約70度を超えたときに、求める値が大きくなりすぎるのを防ぐ下限です。
        <code>clamp</code>は値を範囲に収める関数で、揚力係数を-0.6から<code>liftMax</code>の1.5までにします。負の値は、進む向きを急に下げるときに使う、下向きの揚力です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        同じ水平飛行から上昇の角度10度を頼むと、約1.2秒で9割まで近づき、行きすぎずに落ち着きました。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>ease</code>は、今の値を目標へ少しずつ近づける関数です。3つ目の引数が遅れの秒数で、1秒に描く回数が変わっても、同じ速さで近づきます。中身は<Link href="/threejs/game-dev/camera" className="text-primary underline mx-1">カメラ追従と視点切替</Link>で説明します。
        傾きの遅れ0.33秒、揚力係数の遅れ0.14秒、<code>turn</code>の1.7は、物理から決まる値ではなく、操縦しやすさで選んだ値です。遅れを大きくすると、キーを押してから曲がり始めるまでが長い、重そうな機体になります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>steer</code>が上昇の角度を保つと、推力の働きも変わります。揚力係数を固定したデモでは、出力を上げると上りました。<code>steer</code>で水平を保つと、増えた推力は速さになります。
        出力50％では284km/h、100％では353km/hで落ち着きます。出力を上げると速くなる、という分かりやすい操作は、この逆算の上に成り立っています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">計算の刻みで、結果が変わる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        1秒に描く回数は、<Link href="/threejs/game-dev/overview" className="text-primary underline mx-1">ゲーム設計の全体像</Link>で見たとおり、画面とそのときの負荷で変わります。
        <code>stepFlight</code>には、前のフレームからの経過時間<code>dt</code>（秒）を渡しているので、どの端末でもほぼ同じ速さで飛びます。ただし、着く位置は少し変わります。1回の計算の間は力が変わらないとみなして進めるので、刻みが粗いほど、本来の道筋から外れるためです。20秒飛ばしたときの、位置のずれを測りました。
      </p>
      <Table
        head={["1秒に計算する回数", "上下に揺れる飛行", "45度に傾けた旋回"]}
        rows={[
          ["30回", "2.3m", "5.0m"],
          ["60回", "1.1m", "2.5m"],
          ["120回", "0.6m", "1.3m"],
        ]}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        1秒に7,680回の細かい計算を基準にした値です。飛んだ道のりは、順に約1,060mと約1,580mです。刻みを半分にすると、ずれもほぼ半分になります。
        1人で島を巡る遊びでは、この大きさのずれは勝ち負けに関わらないので、このゲームは経過時間をそのまま渡しています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        通信対戦・リプレイ・記録の比べ合いのように、同じ入力から同じ結果を出したいときは、計算の刻みを固定します。描く間隔が変わっても、たまった時間の分だけ、同じ刻みで何回か計算します。
      </p>
      <CodeBlock language="js" title="描く回数が変わっても、同じ刻みで計算する（このデモでは使っていません）" code={FIXED_STEP_CODE} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>onFrame</code>は、このデモで毎フレーム呼ばれる処理の一覧です。1秒に30回・60回・120回描く場合と、間隔がばらばらの場合を試すと、同じ回数だけ計算した時点の位置は、どれも完全に一致しました。
        描く時刻と計算の時刻は、最大で1刻み分ずれます。動きが小刻みに揺れて見えるときは、1つ前と最新の状態を<code>rest / STEP</code>の割合で混ぜて描きます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        刻みを固定しても、別のブラウザや端末とは、まったく同じ値にならないことがあります。<code>Math.sin</code>などの精度が、実装に任されているためです。通信対戦では、位置を一定の間隔で送り合い、ずれを直す仕組みも組み合わせます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        経過時間には、上限も要ります。タブを1分離れて戻ったときに、その60秒をそのまま渡すと、機体は1回の計算で約4km先へ動きます。
        このデモの土台が、1フレームの経過時間を0.1秒までに抑えている理由は、<Link href="/threejs/game-dev/overview" className="text-primary underline mx-1">ゲーム設計の全体像</Link>で説明しています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">React Three Fiberで書くとき</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        このページのプレビューは、素のThree.jsで動いています。React Three Fiberでも、ここまでの計算はそのまま使えます。
        <code>motion.ts</code>に関数を移して型を付け、Reactの側では、状態の置き場所と、計算を呼び出す場所を決めます。
      </p>
      <CodeBlock language="tsx" title="useFlight.ts。機体を進めるフックと、速さを読み取るフック" code={HOOKS_CODE} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        機体の状態は<code>useRef</code>に入れ、<code>useFrame</code>の中で直接書き換えます。毎フレーム<code>setState</code>を呼ぶと、そのたびにReactがコンポーネントを計算し直すためです。
        <code>useFlight</code>が返すrefを<code>group</code>に付けると、位置と向きは、Reactの計算を通らずに3Dの物体へ届きます。
        <code>useFrame</code>に届く<code>delta</code>には上限が無いので、ここでも0.1秒で止めます。
      </p>
      <CodeBlock language="tsx" title="FlightGame.tsx。3Dと、数字の表示を分ける" code={COMPONENTS_CODE} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>createFlight</code>は機体の最初の状態を作る関数、<code>Want</code>はほしい角度の型、<code>PlaneModel</code>は機体の形を描く部品です。カメラと照明は省いています。
        数字の表示は、人が読み取れる間隔で更新すれば足ります。<code>useState</code>を持つのは小さな<code>Speed</code>だけなので、数字が変わっても、3Dの側は計算し直されません。
      </p>

      <div className="mt-8">
        <CodingChallenge
          title="揚力を、速さの2乗に比例させる"
          description="79km/hで放した機体の道筋を計算して、3Dで描いています。推力と抗力は、打ち消し合うものとして省きました。初期コードの揚力は速さに比例する式なので小さすぎて、約10秒で海に落ちます。速さの2乗（**で書きます）に比例する式に直し、下って速くなり、上って遅くなる道筋にしてください。丸い印は1秒ごとの位置です。"
          preview
          edits={["const lift = WING * speed;"]}
          initialCode={`const WING = 0.5 * 1.225 * 13.2 * 0.5;   // ½ × 空気の密度 × 翼の面積 × 揚力係数
let speed = 22, climb = 0, x = 0, y = 460;   // 速さ（m/秒）、進む向きの角度、位置（m）
const dt = 0.02, path = [];
for (let i = 0; i < 2400 && y > 0; i++) {   // 48秒先まで、または海に着くまで
  const lift = WING * speed;   // 揚力（N）。速さの2乗に比例する式に書き換える
  speed -= 9.8 * Math.sin(climb) * dt;
  climb += ((lift / 1250 - 9.8 * Math.cos(climb)) / speed) * dt;
  x += speed * Math.cos(climb) * dt;
  y += speed * Math.sin(climb) * dt;
  path.push(new THREE.Vector3(x / 100, y / 100, 0));   // 100mを1にして描く
}

const w = window.innerWidth, h = window.innerHeight, scene = new THREE.Scene();
scene.background = new THREE.Color(0xd6e4ea);
scene.fog = new THREE.Fog(0xd6e4ea, 18, 60);
// 縦長の画面でも道筋が入る画角
const fov = 2 * Math.atan(Math.max(0.36, 0.47 * h / w)) * 180 / Math.PI;
const camera = new THREE.PerspectiveCamera(fov, w / h, 0.1, 200);
camera.position.set(-5, 8, 9.5);
camera.lookAt(5.5, 2.1, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(w, h);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
const sun = new THREE.DirectionalLight(0xffecd0, 2.8);
sun.position.set(12, 20, -8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 18, bottom: -18, far: 60 });
scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x6aa3b5, 1.8));

const add = (geometry, color, to = scene) => {
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color, roughness: 0.5 }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  to.add(mesh);
  return mesh;
};
add(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), 0x3f8aa6);   // 海
// 道筋
add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 600, 0.045, 8), 0xe2583e);
const mark = new THREE.SphereGeometry(0.12);
for (let i = 0; i < path.length; i += 50) {   // 1秒ごとの位置
  add(mark, 0xe2583e).position.copy(path[i]);
}
const plane = new THREE.Group();
scene.add(plane);
// 胴体、主翼、尾翼
add(new THREE.CapsuleGeometry(0.14, 0.9, 6, 20).rotateZ(Math.PI / 2), 0xfbf8f1, plane);
add(new THREE.BoxGeometry(0.36, 0.04, 2), 0xfbf8f1, plane);
add(new THREE.BoxGeometry(0.22, 0.4, 0.05).translate(-0.5, 0.22, 0), 0x1f4f6b, plane);
renderer.setAnimationLoop((ms) => {
  const i = Math.floor(ms / 5) % (path.length - 1);   // 4倍の速さで見せる
  const from = path[i], to = path[i + 1];
  plane.position.copy(from);
  plane.rotation.z = Math.atan2(to.y - from.y, to.x - from.x);
  renderer.render(scene, camera);
});`}
          answer={`const lift = WING * speed ** 2;`}
          keywords={["speed ** 2"]}
          hints={["揚力は「½ × 空気の密度 × 速さ² × 翼の面積 × 揚力係数」です。速さ以外はWINGにまとめてあります。speedの2乗は、speed ** 2と書きます"]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="259km/hで水平に飛んでいる機体を、揚力係数を変えずに、翼だけ60度まで傾けました。機体はどう動くでしょうか？"
          options={[
            { label: "高さを保ったまま、曲がり続ける" },
            { label: "曲がりながら下がり、速くなる", correct: true },
            { label: "揚力の大きさが半分になり、まっすぐ落ちる" },
          ]}
          explanation="傾けた瞬間の揚力は、大きさが同じまま、向きだけが60度変わります。上向きの分は半分になるので、重力に負けて下がり、下がった分だけ速くなります。部品のコードで進めると、10秒で217m下がり、337km/hになりました。高さを保つには、揚力を1 ÷ cos(60度)の2倍に増やします。このゲームでは、steerがその分を逆算しています。"
        />
      </div>
    </PageLayout>
  );
}
