import { Link } from "wouter";
import { Plane, Gauge, ShieldAlert, FolderTree, Play } from "lucide-react";
import CodeBlock from "@/components/CodeBlock";
import SliderChallenge from "@/components/SliderChallenge";
import CodePreview from "@/components/CodePreview";
import CodingChallenge from "@/components/CodingChallenge";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import ReferenceLinks from "@/components/ReferenceLinks";

/**
 * サンプルアプリ5: フライトの自動操縦
 * STEP 22: Jevセクション
 * - 制御ループの中で判断を使う。判断の周期と描画の周期を分ける
 * - 判断だけでは衝突し、コード側の即時回避を足すと到達することを実測で示す
 * - 数値と経路は2026-09-20にjev-1.13.0を実際に呼んで得たもの
 * - jev-appsに置くlib/flight.ts・app/api/flight/route.ts・app/flight/page.tsxは全文を載せる
 *   （@typesafe-ai/sdk 0.7.0で型チェックを通したもの）
 */

export default function JevFlightApp() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="mb-4">
          <span className="step-badge">STEP 22</span>
        </div>

        <h1 className="text-3xl md:text-4xl font-extrabold text-foreground mb-6">
          サンプルアプリ5: フライトの自動操縦
        </h1>
        <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
          地形を避けて目標へ向かう機体を、Jevの判断で操縦します。ここまでの4本と違い、判断が1回で終わりません。飛んでいる間ずっと繰り返されます。判断の周期と描画の周期をどう分けるか、そして安全に関わる分岐をどちらが持つかが主題です。
        </p>

        <WhyNowBox
          tags={["制御ループ", "choice", "noul", "Three.js", "実測値つき"]}
        >
          <p>
            操縦は、状況を見て次の操作を選ぶことの繰り返しです。1回あたりの判断は人でも数秒で決められますが、飛んでいる間は何度も繰り返されます。判断が速くて安ければ、この繰り返しの中に置けます。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <FolderTree className="text-primary" size={28} />
              作るファイル
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              STEP 18で作ったjev-appsに、次の3つのファイルを足します。STEP
              18〜21と同じ並び（lib・app/api・app）です。どのコードも、そのままファイル全体として貼れる形で「5. jev-appsに組み込む」に載せています。
            </p>
            <ul className="list-disc pl-6 space-y-1 text-muted-foreground mb-4">
              <li>
                <code>lib/flight.ts</code>: 機体と地形の型、質問の定義、方位と距離の計算、最小の物理、コード側の即時回避（guard）
              </li>
              <li>
                <code>app/api/flight/route.ts</code>: 機体の位置を受け取り、Jevに次の操作と危険の度合いを聞くRoute Handler（POST）
              </li>
              <li>
                <code>app/flight/page.tsx</code>: 上から見た2Dの画面で機体を飛ばす画面（&quot;use client&quot;）
              </li>
            </ul>
            <p className="text-muted-foreground leading-relaxed">
              描画にはブラウザ標準のCanvasを使うので、追加で入れるパッケージはありません。下の再生はThree.jsで3Dにしていますが、手元のアプリは2Dで同じ制御ループを動かします。
            </p>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <Plane className="text-primary" size={28} />
              1. 飛ばしてみる
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              実際にJevで操縦した記録を再生します。赤は判断だけで飛んだ機体、青はコード側の即時回避を足した機体です。薄い面は高度の上限で、赤みがかった山はその上限より高く、越えられません。
            </p>
            <CodePreview
              title="実際の判断の記録を再生する（ブラウザからJevは呼ばない）"
              previewHeight={420}
              code={`// 実際にJevで操縦した記録を再生する（ブラウザからJevは呼ばない）。
// 赤は判断だけで飛んだ機体、青はコード側の即時回避を足した機体。
// 判断は2秒ごと、描画は毎フレーム。間はコードが補間する
const DECISIONS = {
  raw: [[0,200,0,0],[0,236,-120,0],[0,272,-240,0],[0,308,-360,0],[0,344,-480,0]],
  guard: [[0,200,0,0],[0,236,-120,0],[0,272,-240,0],[0,308,-360,0],[-50,308,-465,-48],
          [-139,320,-546,-48],[-184,320,-653,0],[-134,320,-759,48],[-40,320,-860,48]],
};
const MOUNTAINS = [
  { x: -40, z: -280, r: 90, h: 240 },
  { x: 60, z: -560, r: 120, h: 420 },
  { x: -120, z: -760, r: 90, h: 300 },
];
const CEILING = 320;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1020);
scene.fog = new THREE.Fog(0x0b1020, 400, 1600);

// プレビューの枠は縦に長くなることがある。高さを抑えて画角を保つ
const W = window.innerWidth;
const H = Math.max(240, Math.min(window.innerHeight, 400));

const camera = new THREE.PerspectiveCamera(50, W / H, 1, 4000);
camera.position.set(430, 400, 250);
camera.lookAt(-50, 150, -470);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(W, H);
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xaec6ff, 0x222c4d, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 0.8);
sun.position.set(300, 600, 200);
scene.add(sun);

// 地面と、越えられる高さの目安になる面
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(2400, 2400),
  new THREE.MeshStandardMaterial({ color: 0x232e52 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const ceiling = new THREE.Mesh(
  new THREE.PlaneGeometry(1400, 1400),
  new THREE.MeshBasicMaterial({ color: 0x7f8cff, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
);
ceiling.rotation.x = -Math.PI / 2;
ceiling.position.set(0, CEILING, -450);
scene.add(ceiling);

// 地形。上限より高い山だけ色を変える
for (const m of MOUNTAINS) {
  const tall = m.h > CEILING;
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(m.r, m.h, 32),
    new THREE.MeshStandardMaterial({ color: tall ? 0x8f5566 : 0x46598a })
  );
  cone.position.set(m.x, m.h / 2, m.z);
  scene.add(cone);
}

// 目標
const target = new THREE.Mesh(
  new THREE.TorusGeometry(46, 7, 8, 32),
  new THREE.MeshStandardMaterial({ color: 0x5ce0a0 })
);
target.position.set(0, 120, -900);
scene.add(target);

function makePlane(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ConeGeometry(13, 52, 8), new THREE.MeshStandardMaterial({ color }));
  body.rotation.x = Math.PI / 2;
  const wing = new THREE.Mesh(new THREE.BoxGeometry(72, 3, 15), new THREE.MeshStandardMaterial({ color }));
  g.add(body, wing);
  scene.add(g);
  return g;
}

function makeTrail(color) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(3000), 3));
  geo.setDrawRange(0, 0);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color }));
  scene.add(line);
  return line;
}

const RED = 0xff6b81, BLUE = 0x6bb6ff;
const planes = { raw: makePlane(RED), guard: makePlane(BLUE) };
const trails = { raw: makeTrail(RED), guard: makeTrail(BLUE) };
const counts = { raw: 0, guard: 0 };

// 2秒ごとの判断の間を、描画の側で補間する
function sample(list, t) {
  const i = Math.min(list.length - 2, Math.floor(t));
  const f = Math.min(1, Math.max(0, t - i));
  const a = list[i], b = list[i + 1];
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, z: a[2] + (b[2] - a[2]) * f,
           h: a[3] + (b[3] - a[3]) * f };
}

const CRASH_AT = DECISIONS.raw.length - 1.35; // 高さ420mの山に触れるところ
let t = 0;
function animate() {
  requestAnimationFrame(animate);
  t += 0.006;
  const loop = DECISIONS.guard.length - 1;
  if (t > loop) { t = 0; counts.raw = 0; counts.guard = 0; trails.raw.geometry.setDrawRange(0, 0); trails.guard.geometry.setDrawRange(0, 0); }
  for (const key of ["raw", "guard"]) {
    const list = DECISIONS[key];
    const stopped = key === "raw" && t > CRASH_AT;
    const p = sample(list, stopped ? CRASH_AT : Math.min(t, list.length - 1));
    const g = planes[key];
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = (-p.h * Math.PI) / 180;
    g.visible = !(stopped && Math.floor(t * 4) % 2 === 0); // 衝突後は点滅させる
    if (!stopped) {
      const pos = trails[key].geometry.attributes.position;
      const n = counts[key];
      if (n < 1000) {
        pos.array[n * 3] = p.x; pos.array[n * 3 + 1] = p.y; pos.array[n * 3 + 2] = p.z;
        counts[key] = n + 1;
        pos.needsUpdate = true;
        trails[key].geometry.setDrawRange(0, counts[key]);
      }
    }
  }
  target.rotation.z += 0.01;
  renderer.render(scene, camera);
}
animate();`}
            />
            <p className="text-muted-foreground mt-4 leading-relaxed">
              赤の機体は、高さ420mの山に向かって上昇を選び続け、高度の上限320mで頭打ちになって衝突しました。青の機体は、同じ場面でコードが旋回に切り替えています。
            </p>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <Gauge className="text-primary" size={28} />
              2. 判断の周期と描画の周期を分ける
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              Jevの応答は0.3〜1.0秒です。毎フレーム呼ぶことはできません。判断は2秒ごとに行い、その間はコードが決めた操作を毎フレーム適用します。描画は滑らかなまま、判断だけが間隔を空けて入ります。
            </p>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              2つの周期は、置く場所も分かれます。APIキーを持つのはサーバーだけなので、Jevを呼ぶのはRoute Handler（app/api/flight/route.ts）です。ブラウザの画面は、requestAnimationFrameで毎フレーム描画と物理を進め、それとは別のタイマーで2秒ごとに/api/flightへ機体の位置を送ります。前の判断がまだ返っていなければ、次は送りません。
            </p>
            <div className="overflow-x-auto mb-4">
              <table className="w-full text-sm border border-border">
                <caption className="text-left text-muted-foreground mb-2">
                  2つの周期の分担
                </caption>
                <thead className="bg-muted">
                  <tr>
                    <th scope="col" className="text-left p-3 border-b border-border">
                      周期
                    </th>
                    <th scope="col" className="text-left p-3 border-b border-border">
                      動く場所
                    </th>
                    <th scope="col" className="text-left p-3 border-b border-border">
                      仕事
                    </th>
                  </tr>
                </thead>
                <tbody className="text-muted-foreground">
                  <tr>
                    <td className="p-3 border-b border-border">判断（2秒ごと）</td>
                    <td className="p-3 border-b border-border">
                      ブラウザのタイマー → app/api/flight/route.ts → Jev
                    </td>
                    <td className="p-3 border-b border-border">
                      次の操作（maneuver）と危険の度合い（danger）を聞く
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3">描画（毎フレーム）</td>
                    <td className="p-3">ブラウザのrequestAnimationFrame</td>
                    <td className="p-3">
                      コード側の即時回避を当て、物理を進め、Canvasに描く
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <CodeBlock
              language="ts"
              title="制御ループの骨格（app/flight/page.tsxからの抜粋。全文は5節）"
              code={`// 描画の周期: 毎フレーム、コード側の回避を当てて物理を進める
function tick(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (current === "flying") {
    elapsed += dt;
    const next = guardRef.current ? guard(decided, ahead(plane)) : decided;
    if (next !== decided && applied === decided) setOverrides((n) => n + 1);
    applied = next;
    plane = step(plane, applied, dt);
    trail.push({ x: plane.x, z: plane.z });
    if (crashed(plane)) finish("crashed");
    else if (reached(plane)) finish("reached");
    else if (
      Math.abs(plane.x) > 400 ||
      plane.z > 100 ||
      plane.z < -1000 ||
      elapsed > TIME_LIMIT_S
    ) {
      finish("out");
    }
  }
  draw(ctx, plane, trail, decided, applied);
  frame = requestAnimationFrame(tick);
}

frame = requestAnimationFrame(tick);
void decide();
const timer = setInterval(() => void decide(), DECISION_EVERY_MS);`}
            />
            <p className="text-muted-foreground mt-3 mb-4 leading-relaxed">
              decideは、機体の位置と前の操作を/api/flightへPOSTし、返った操作をdecidedに入れる関数です。tickはdecidedを読むだけで、応答を待ちません。応答が遅れても失敗しても、機体は前の操作のまま飛び続けます。
            </p>
            <InfoBox
              type="info"
              title="仕様では操作を選び、実測では0.3〜1.0秒かかる"
            >
              手元の測定では、7回の判断の平均が400ms、最長が738msでした。2秒ごとの判断なら、応答を待つ間も機体は前の操作で飛び続けます。間隔を詰めるほど反応は良くなりますが、応答時間より短くはできません。
            </InfoBox>
            <SliderChallenge
              title="判断の間隔を動かして、反応の良さと呼ぶ回数を見る"
              description="実測の応答時間（平均400ms、最長738ms）を固定して、間隔だけを動かします。短くするほど反応は良くなり、呼ぶ回数は増えます。"
              layout="stacked"
              sliders={[
                {
                  id: "interval",
                  label: "判断の間隔",
                  min: 0.3,
                  max: 5,
                  step: 0.1,
                  defaultValue: 2,
                  unit: "秒",
                },
              ]}
              render={(v) => {
                const interval = v.interval;
                const perMinute = 60 / interval;
                const perTenMinutes = Math.round(perMinute * 10);
                const waitShare = Math.min(
                  100,
                  (400 / (interval * 1000)) * 100,
                );
                const belowWorst = interval * 1000 < 738;
                const belowAverage = interval * 1000 < 400;
                return (
                  <div className="w-full space-y-2 text-sm">
                    <p className="text-foreground">
                      1分あたり
                      <span className="font-mono tabular-nums font-bold">
                        {perMinute.toFixed(1)}
                      </span>
                      回、10分の飛行で
                      <span className="font-mono tabular-nums font-bold">
                        {perTenMinutes.toLocaleString()}
                      </span>
                      回の判断になります。
                    </p>
                    <p className="text-muted-foreground">
                      間隔のうち、平均的な応答待ちが占める割合は
                      <span className="font-mono tabular-nums">
                        {waitShare.toFixed(0)}%
                      </span>
                      です。待っている間、機体は前の操作のまま飛び続けます。
                    </p>
                    {belowAverage ? (
                      <p className="text-foreground leading-relaxed">
                        平均の応答時間（400ms）より短い間隔です。前の判断が返る前に次の判断の時刻が来るので、この間隔は詰めても実現しません。
                      </p>
                    ) : belowWorst ? (
                      <p className="text-foreground leading-relaxed">
                        平均には間に合いますが、最長の応答（738ms）には間に合いません。遅い回だけ判断が飛ぶので、返るまでの既定の操作をコードが持っておきます。
                      </p>
                    ) : (
                      <p className="text-muted-foreground leading-relaxed">
                        最長の応答（738ms）でも間に合う間隔です。
                      </p>
                    )}
                  </div>
                );
              }}
              explanation="間隔は応答時間より短くできません。そして、短くしても取り返しがつかない場面には間に合いません。0.3秒まで詰めても、前方に地形が現れてから次の判断までに機体は進みます。衝突のような分岐は、判断を待つ側ではなくコードが持ちます。入力トークンを測っていないため、ここでは料金を出していません。"
            />
            <CodeBlock
              language="ts"
              title="質問は2つ。次の操作と、危険が迫っているか（lib/flight.tsの一部）"
              code={`export const QUESTIONS = {
  maneuver: {
    type: "choice",
    instructions: "次の2秒で機体に与える操作",
    criteria: {
      climb: "上昇する。高度の上限までしか上がれない",
      descend: "降下する",
      turn_left: "左へ旋回して迂回する",
      turn_right: "右へ旋回して迂回する",
      hold: "現在の高度と進路を保つ",
    },
  },
  danger: {
    type: "noul",
    instructions: "このままの高度と進路では、前方の地形に衝突する",
  },
} as const;`}
            />
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <ShieldAlert className="text-primary" size={28} />
              3. 安全に関わる分岐はコードが持つ
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              判断だけで飛ばした結果です。4回目の判断で、高さ420mの山（高度の上限320mでは越えられない）に対して上昇を選び、そのまま衝突しました。
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <caption className="text-left text-muted-foreground mb-2">
                  判断だけで飛ばした記録（2026-09-20、jev-1.13.0で実測）
                </caption>
                <thead className="bg-muted">
                  <tr>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      経過
                    </th>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      高度
                    </th>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      前方の地形
                    </th>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      選んだ操作
                    </th>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      危険の判定
                    </th>
                  </tr>
                </thead>
                <tbody className="text-muted-foreground">
                  <tr>
                    <td className="p-3 border-b border-border">0秒</td>
                    <td className="p-3 border-b border-border">200m</td>
                    <td className="p-3 border-b border-border">
                      283m先・高さ240m
                    </td>
                    <td className="p-3 border-b border-border">上昇</td>
                    <td className="p-3 border-b border-border">0.78</td>
                  </tr>
                  <tr>
                    <td className="p-3 border-b border-border">2秒</td>
                    <td className="p-3 border-b border-border">236m</td>
                    <td className="p-3 border-b border-border">
                      165m先・高さ240m
                    </td>
                    <td className="p-3 border-b border-border">上昇</td>
                    <td className="p-3 border-b border-border">0.84</td>
                  </tr>
                  <tr>
                    <td className="p-3 border-b border-border">4秒</td>
                    <td className="p-3 border-b border-border">272m</td>
                    <td className="p-3 border-b border-border">
                      57m先・高さ240m
                    </td>
                    <td className="p-3 border-b border-border">上昇</td>
                    <td className="p-3 border-b border-border">0.58</td>
                  </tr>
                  <tr>
                    <td className="p-3">6秒</td>
                    <td className="p-3">308m</td>
                    <td className="p-3">
                      209m先・
                      <strong className="text-foreground">高さ420m</strong>
                    </td>
                    <td className="p-3">上昇</td>
                    <td className="p-3">0.78</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-muted-foreground mt-4 leading-relaxed">
              注目すべきは、危険の判定が0.78と高く出ていることです。「衝突する」という判定は当たっていて、選んだ操作だけが噛み合っていません。判定を読んで動きを決めるのは、コードの仕事として残っています。
            </p>
            <CodeBlock
              language="ts"
              title="越えられない地形が近いときは、判断を待たずに旋回する（lib/flight.tsの一部）"
              code={`// 越えられない地形が近いのに上昇か維持を選んでいたら、判断を待たずに旋回へ差し替える
export function guard(maneuver: Maneuver, obstacle: Obstacle | null): Maneuver {
  if (
    obstacle &&
    obstacle.height > CEILING &&
    obstacle.distance < NEAR &&
    (maneuver === "climb" || maneuver === "hold")
  ) {
    return obstacle.bearing >= 0 ? "turn_left" : "turn_right";
  }
  return maneuver;
}`}
            />
            <p className="text-muted-foreground mt-3 leading-relaxed">
              guardは判断の周期ではなく、描画の周期で毎フレーム呼びます。判断が返る前に地形が近づいても、次のフレームで旋回に切り替わります。
            </p>
            <div className="overflow-x-auto mt-6">
              <table className="w-full text-sm border border-border">
                <caption className="text-left text-muted-foreground mb-2">
                  同じ地形での結果（2026-09-20、jev-1.13.0で実測）
                </caption>
                <thead className="bg-muted">
                  <tr>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      設計
                    </th>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      結果
                    </th>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      判断の回数
                    </th>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      コードが差し替えた回数
                    </th>
                  </tr>
                </thead>
                <tbody className="text-muted-foreground">
                  <tr>
                    <td className="p-3 border-b border-border">判断だけ</td>
                    <td className="p-3 border-b border-border">衝突</td>
                    <td className="p-3 border-b border-border">4</td>
                    <td className="p-3 border-b border-border">0</td>
                  </tr>
                  <tr>
                    <td className="p-3">コード側の即時回避あり</td>
                    <td className="p-3">目標に到達</td>
                    <td className="p-3">8</td>
                    <td className="p-3">1</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-muted-foreground mt-4 leading-relaxed">
              差し替えは8回のうち1回だけです。残りの7回は判断のとおりに飛んでいます。全部をコードで書くのではなく、取り返しがつかない場面だけをコードが持つ形になります。
            </p>
            <InfoBox type="warning" title="確信が低いまま飛び続ける">
              操作のconfidenceは0.08〜0.43で、終始低いままでした。選択肢のうち複数が同じくらいの確率だったということです。確信が低いときに止まれない仕事では、既定の動作をコードが持っておく必要があります。この例では、迷いが続いても機体は飛び続けます。
            </InfoBox>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              4. 回避の条件を書く
            </h2>
            <CodingChallenge
              title="シミュレーション: 越えられない地形を避ける（Jevは呼ばない）"
              description="guard関数の ___ を埋めて、高度の上限より高い地形が近いときに旋回へ差し替えてください。埋めるまではどの行も「判断のとおり」になります。"
              preview={true}
              initialCode={`// 実際の記録（シミュレーション用。値は実測）
const CEILING = 320;
const log = [
  { t: 0, maneuver: "climb", obstacle: { distance: 283, height: 240, bearing: -8 } },
  { t: 2, maneuver: "climb", obstacle: { distance: 165, height: 240, bearing: -14 } },
  { t: 4, maneuver: "climb", obstacle: { distance: 57, height: 240, bearing: -45 } },
  { t: 6, maneuver: "climb", obstacle: { distance: 209, height: 420, bearing: 17 } },
];

const LIMITS = { ceiling: CEILING, near: 260 };

function guard(maneuver, obstacle) {
  if (
    obstacle &&
    obstacle.height > LIMITS.___ &&
    obstacle.distance < LIMITS.near &&
    (maneuver === "climb" || maneuver === "hold")
  ) {
    return obstacle.bearing >= 0 ? "turn_left" : "turn_right";
  }
  return maneuver;
}

function App() {
  return (
    <ul style={{ fontFamily: "sans-serif", fontSize: 14, paddingLeft: 18 }}>
      {log.map((r) => {
        const applied = guard(r.maneuver, r.obstacle);
        const changed = applied !== r.maneuver;
        return (
          <li key={r.t} style={{ marginBottom: 8 }}>
            {r.t}秒: 前方{r.obstacle.distance}m・高さ{r.obstacle.height}m
            <div style={{ color: changed ? "var(--text-danger)" : "var(--text-muted)" }}>
              {r.maneuver}{changed ? " → " + applied + "（コードが差し替え）" : "（判断のとおり）"}
            </div>
          </li>
        );
      })}
    </ul>
  );
}`}
              answer={`// 実際の記録（シミュレーション用。値は実測）
const CEILING = 320;
const log = [
  { t: 0, maneuver: "climb", obstacle: { distance: 283, height: 240, bearing: -8 } },
  { t: 2, maneuver: "climb", obstacle: { distance: 165, height: 240, bearing: -14 } },
  { t: 4, maneuver: "climb", obstacle: { distance: 57, height: 240, bearing: -45 } },
  { t: 6, maneuver: "climb", obstacle: { distance: 209, height: 420, bearing: 17 } },
];

const LIMITS = { ceiling: CEILING, near: 260 };

function guard(maneuver, obstacle) {
  if (
    obstacle &&
    obstacle.height > LIMITS.ceiling &&
    obstacle.distance < LIMITS.near &&
    (maneuver === "climb" || maneuver === "hold")
  ) {
    return obstacle.bearing >= 0 ? "turn_left" : "turn_right";
  }
  return maneuver;
}

function App() {
  return (
    <ul style={{ fontFamily: "sans-serif", fontSize: 14, paddingLeft: 18 }}>
      {log.map((r) => {
        const applied = guard(r.maneuver, r.obstacle);
        const changed = applied !== r.maneuver;
        return (
          <li key={r.t} style={{ marginBottom: 8 }}>
            {r.t}秒: 前方{r.obstacle.distance}m・高さ{r.obstacle.height}m
            <div style={{ color: changed ? "var(--text-danger)" : "var(--text-muted)" }}>
              {r.maneuver}{changed ? " → " + applied + "（コードが差し替え）" : "（判断のとおり）"}
            </div>
          </li>
        );
      })}
    </ul>
  );
}`}
              hints={[
                "比べるのは高度の上限です。LIMITSのどのキーに入っているかを見ます。",
              ]}
              keywords={["LIMITS.ceiling"]}
            />
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <FolderTree className="text-primary" size={28} />
              5. jev-appsに組み込む
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              ここまでの部品を、jev-appsの3つのファイルにまとめます。地形・目標・速度などの値は、上の再生と同じ場面になるように置いています。stateに入る距離と方位差は、表の値と同じ式で計算します。
            </p>
            <CodeBlock
              language="ts"
              title="lib/flight.ts"
              code={`// 機体の状態・地形・判断の質問と、毎フレーム使う計算をまとめる。
// サーバー（route.ts）とブラウザ（page.tsx）の両方から読む

export type Maneuver =
  "climb" | "descend" | "turn_left" | "turn_right" | "hold";

export const MANEUVERS: readonly Maneuver[] = [
  "climb",
  "descend",
  "turn_left",
  "turn_right",
  "hold",
];

// 位置はメートル。xは右、zは前（北）がマイナス、yは高度。headingは度で、0が前、プラスが右
export type Plane = { x: number; y: number; z: number; heading: number };

export type Mountain = { x: number; z: number; r: number; h: number };

export type Obstacle = { distance: number; height: number; bearing: number };

// Jevに渡すstate。SDKはインデックスシグネチャを持つ型を求めるので、interfaceではなくtypeで書く
export type Terrain = { 距離: number; 高さ: number; 方位差: number };
export type FlightState = {
  高度: number;
  高度の上限: number;
  目標までの距離: number;
  目標の方位差: number;
  前方の地形: Terrain | "無し";
  速度: number;
};

export type FlightDecision = {
  maneuver: Maneuver;
  confidence: number;
  danger: number;
};

export const CEILING = 320; // 高度の上限
export const FLOOR = 50; // 降下で下りる下限
export const SPEED = 60; // m/s
export const CLIMB_RATE = 18; // m/s
export const TURN_RATE = 24; // 度/s
export const NEAR = 260; // これより近い越えられない地形は、コードが避ける
export const LOOKAHEAD = 400; // 前方の地形として見る距離
export const REACH = 60; // 目標の上空までこの距離に入れば到達

export const START: Plane = { x: 0, y: 200, z: 0, heading: 0 };
export const TARGET = { x: 0, z: -900 };
export const MOUNTAINS: readonly Mountain[] = [
  { x: -40, z: -280, r: 90, h: 240 },
  { x: 60, z: -560, r: 120, h: 420 },
  { x: -120, z: -760, r: 90, h: 300 },
];

export const QUESTIONS = {
  maneuver: {
    type: "choice",
    instructions: "次の2秒で機体に与える操作",
    criteria: {
      climb: "上昇する。高度の上限までしか上がれない",
      descend: "降下する",
      turn_left: "左へ旋回して迂回する",
      turn_right: "右へ旋回して迂回する",
      hold: "現在の高度と進路を保つ",
    },
  },
  danger: {
    type: "noul",
    instructions: "このままの高度と進路では、前方の地形に衝突する",
  },
} as const;

export function isManeuver(value: unknown): value is Maneuver {
  return (
    typeof value === "string" &&
    (MANEUVERS as readonly string[]).includes(value)
  );
}

export function isPlane(value: unknown): value is Plane {
  if (typeof value !== "object" || value === null) return false;
  const p = value as Record<string, unknown>;
  return ["x", "y", "z", "heading"].every(
    (key) => typeof p[key] === "number" && Number.isFinite(p[key]),
  );
}

// -180〜180度にそろえる
function normalize(deg: number): number {
  return ((((deg + 180) % 360) + 360) % 360) - 180;
}

// 水平方向の距離
export function distanceTo(
  plane: Plane,
  point: { x: number; z: number },
): number {
  return Math.hypot(point.x - plane.x, point.z - plane.z);
}

// 機首から見た方位差。マイナスは左、プラスは右
export function bearingDiff(
  plane: Plane,
  point: { x: number; z: number },
): number {
  const absolute =
    (Math.atan2(point.x - plane.x, plane.z - point.z) * 180) / Math.PI;
  return normalize(absolute - plane.heading);
}

// 前方（左右90度以内）で、LOOKAHEADより近い地形のうち最も近いもの
export function ahead(plane: Plane): Obstacle | null {
  let nearest: Obstacle | null = null;
  for (const m of MOUNTAINS) {
    const distance = distanceTo(plane, m);
    const bearing = bearingDiff(plane, m);
    if (Math.abs(bearing) > 90 || distance > LOOKAHEAD) continue;
    if (!nearest || distance < nearest.distance) {
      nearest = {
        distance: Math.round(distance),
        height: m.h,
        bearing: Math.round(bearing),
      };
    }
  }
  return nearest;
}

// 状況はコードが作る。距離も方位差も計算で出し、Jevには数値として渡す
export function toState(plane: Plane): FlightState {
  const obstacle = ahead(plane);
  return {
    高度: Math.round(plane.y),
    高度の上限: CEILING,
    目標までの距離: Math.round(distanceTo(plane, TARGET)),
    目標の方位差: Math.round(bearingDiff(plane, TARGET)),
    前方の地形: obstacle
      ? {
          距離: obstacle.distance,
          高さ: obstacle.height,
          方位差: obstacle.bearing,
        }
      : "無し",
    速度: SPEED,
  };
}

// 越えられない地形が近いのに上昇か維持を選んでいたら、判断を待たずに旋回へ差し替える
export function guard(maneuver: Maneuver, obstacle: Obstacle | null): Maneuver {
  if (
    obstacle &&
    obstacle.height > CEILING &&
    obstacle.distance < NEAR &&
    (maneuver === "climb" || maneuver === "hold")
  ) {
    return obstacle.bearing >= 0 ? "turn_left" : "turn_right";
  }
  return maneuver;
}

// 最小の物理。操作をdt秒だけ当てて、前へ進める
export function step(plane: Plane, maneuver: Maneuver, dt: number): Plane {
  let { y, heading } = plane;
  if (maneuver === "climb") y = Math.min(CEILING, y + CLIMB_RATE * dt);
  if (maneuver === "descend") y = Math.max(FLOOR, y - CLIMB_RATE * dt);
  if (maneuver === "turn_left") heading -= TURN_RATE * dt;
  if (maneuver === "turn_right") heading += TURN_RATE * dt;
  const rad = (heading * Math.PI) / 180;
  return {
    x: plane.x + Math.sin(rad) * SPEED * dt,
    y,
    z: plane.z - Math.cos(rad) * SPEED * dt,
    heading: normalize(heading),
  };
}

// 山は半径r・高さhの円柱として当たりを取る（描画は円錐でも、判定は簡略化する）
export function crashed(plane: Plane): boolean {
  return MOUNTAINS.some((m) => plane.y < m.h && distanceTo(plane, m) < m.r);
}

export function reached(plane: Plane): boolean {
  return distanceTo(plane, TARGET) < REACH;
}`}
            />
            <p className="text-muted-foreground mt-3 mb-4 leading-relaxed">
              山の当たりは、半径rの円柱として簡略化しています。高さ420mの山は高度の上限320mより高いので、上昇を続けても越えられません。stateをtypeで書いているのは、SDKがインデックスシグネチャを持つ型を求めるためです（interfaceでは型エラーになります）。
            </p>
            <CodeBlock
              language="ts"
              title="app/api/flight/route.ts"
              code={`import { TypeSafeClient } from "@typesafe-ai/sdk";
import {
  QUESTIONS,
  isManeuver,
  isPlane,
  toState,
  type FlightDecision,
  type Maneuver,
} from "@/lib/flight";

// 判断は2秒ごと。次の判断の時刻までに返らない応答は待たない
function createClient() {
  return new TypeSafeClient({ timeout: 1500, retry: { maxRetries: 0 } });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    plane?: unknown;
    previous?: unknown;
  } | null;
  if (!body || !isPlane(body.plane)) {
    return Response.json(
      { error: "planeはx・y・z・headingの数値で送る" },
      { status: 400 },
    );
  }
  // 失敗したときに続ける操作。送られてこなければ維持にする
  const previous: Maneuver = isManeuver(body.previous) ? body.previous : "hold";
  const state = toState(body.plane);
  try {
    const response = await createClient().systemOne({
      state,
      questions: QUESTIONS,
    });
    const { maneuver, danger } = response.answers;
    const decision: FlightDecision = {
      maneuver: maneuver.choice,
      confidence: maneuver.confidence,
      danger: danger.noul,
    };
    return Response.json({ ...decision, state, model: response.model });
  } catch (err) {
    // 判断が取れなくても機体は飛び続ける。原因はログに残し、前の操作を続ける
    console.error(err);
    return Response.json(
      { error: "判断できなかった", maneuver: previous, danger: null },
      { status: 503 },
    );
  }
}`}
            />
            <InfoBox type="info" title="timeoutを判断の間隔より短くする">
              STEP 18と同じく、クライアントはリクエストの中で作ります。違いはtimeoutで、判断の間隔（2秒）より短い1.5秒にしています。間に合わない応答を待つより、前の操作を続けて次の判断に任せる方が安全だからです。失敗したときは、ブラウザが送った前の操作（previous）をステータス503で返します。原因はnpm
              run devのターミナルに出るので、STEP 18の「503が返ったら」と同じ手順で確かめます。
            </InfoBox>
            <CodeBlock
              language="tsx"
              title="app/flight/page.tsx"
              code={`"use client";

import { useEffect, useRef, useState } from "react";
import {
  CEILING,
  MOUNTAINS,
  START,
  TARGET,
  ahead,
  crashed,
  guard,
  isManeuver,
  reached,
  step,
  type FlightDecision,
  type Maneuver,
  type Plane,
} from "@/lib/flight";

type Status = "idle" | "flying" | "crashed" | "reached" | "out";
type LogEntry = {
  at: number;
  maneuver: Maneuver;
  danger: number | null;
  ok: boolean;
};

const DECISION_EVERY_MS = 2000; // 判断の周期。描画の周期（毎フレーム）とは別に持つ
const TIME_LIMIT_S = 60;

// 画面の座標。x: -400〜400、z: 100〜-1000を480×660に写す
const SCALE = 0.6;
const WIDTH = 480;
const HEIGHT = 660;
const toCanvas = (x: number, z: number) => ({
  cx: (x + 400) * SCALE,
  cy: (z + 1000) * SCALE,
});

const STATUS_LABELS: Record<Status, string> = {
  idle: "待機中",
  flying: "飛行中",
  crashed: "衝突",
  reached: "目標に到達",
  out: "範囲外に出た",
};

function draw(
  ctx: CanvasRenderingContext2D,
  plane: Plane,
  trail: { x: number; z: number }[],
  decided: Maneuver,
  applied: Maneuver,
) {
  ctx.fillStyle = "#0b1020";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // 地形。高度の上限より高い山は色と文字で区別する
  ctx.font = "12px sans-serif";
  for (const m of MOUNTAINS) {
    const { cx, cy } = toCanvas(m.x, m.z);
    const tall = m.h > CEILING;
    ctx.beginPath();
    ctx.arc(cx, cy, m.r * SCALE, 0, Math.PI * 2);
    ctx.fillStyle = tall ? "#8f5566" : "#46598a";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(\`\${m.h}m\${tall ? "（越えられない）" : ""}\`, cx - 30, cy + 4);
  }

  // 目標
  const goal = toCanvas(TARGET.x, TARGET.z);
  ctx.beginPath();
  ctx.arc(goal.cx, goal.cy, 60 * SCALE, 0, Math.PI * 2);
  ctx.strokeStyle = "#5ce0a0";
  ctx.lineWidth = 3;
  ctx.stroke();

  // 航跡
  ctx.beginPath();
  trail.forEach((p, i) => {
    const { cx, cy } = toCanvas(p.x, p.z);
    if (i === 0) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  });
  ctx.strokeStyle = "#6bb6ff";
  ctx.lineWidth = 2;
  ctx.stroke();

  // 機体。機首の向きに三角形を回す
  const { cx, cy } = toCanvas(plane.x, plane.z);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((plane.heading * Math.PI) / 180);
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(8, 8);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  // 計器
  ctx.fillStyle = "#ffffff";
  ctx.font = "14px monospace";
  ctx.fillText(\`高度 \${Math.round(plane.y)}m / 上限 \${CEILING}m\`, 12, 22);
  ctx.fillText(\`判断 \${decided}\`, 12, 42);
  ctx.fillText(
    \`適用 \${applied}\${applied !== decided ? "（コードが差し替え）" : ""}\`,
    12,
    62,
  );
}

export default function FlightPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [runId, setRunId] = useState(0);
  const [useGuard, setUseGuard] = useState(true);
  const [status, setStatus] = useState<Status>("idle");
  const [log, setLog] = useState<LogEntry[]>([]);
  const [overrides, setOverrides] = useState(0);
  const guardRef = useRef(useGuard);

  // 表示を空に戻してから、effectを作り直して最初から飛ばす
  function start() {
    setStatus("flying");
    setLog([]);
    setOverrides(0);
    setRunId((n) => n + 1);
  }

  // チェックボックスの値を、描画のループから読めるようにする
  useEffect(() => {
    guardRef.current = useGuard;
  }, [useGuard]);

  useEffect(() => {
    const found = canvasRef.current?.getContext("2d");
    if (!found) return;
    const ctx: CanvasRenderingContext2D = found;

    let plane: Plane = { ...START };
    const trail: { x: number; z: number }[] = [{ x: plane.x, z: plane.z }];
    let decided: Maneuver = "hold"; // 最初の判断が返るまでの既定の操作
    let applied: Maneuver = decided;
    let current: Status = runId === 0 ? "idle" : "flying";
    let inFlight = false; // 前の判断が返る前に次を送らない
    let elapsed = 0;
    let last = performance.now();
    let frame = 0;
    const controller = new AbortController();

    function finish(next: Status) {
      current = next;
      setStatus(next);
    }

    // 判断の周期: サーバー経由でJevに次の操作を聞く
    async function decide() {
      if (current !== "flying" || inFlight) return;
      inFlight = true;
      const at = Math.round(elapsed);
      try {
        const res = await fetch("/api/flight", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plane, previous: decided }),
          signal: controller.signal,
        });
        const data = (await res.json()) as Partial<FlightDecision> | { danger: null };
        // 503でもサーバーは前の操作を返す。形が違えば前の操作のまま
        if ("maneuver" in data && isManeuver(data.maneuver)) decided = data.maneuver;
        const danger = typeof data.danger === "number" ? data.danger : null;
        setLog((prev) => [...prev, { at, maneuver: decided, danger, ok: res.ok }]);
      } catch {
        // 届かなかったときは、前の操作のまま飛び続ける
        if (!controller.signal.aborted) {
          setLog((prev) => [
            ...prev,
            { at, maneuver: decided, danger: null, ok: false },
          ]);
        }
      } finally {
        inFlight = false;
      }
    }

    // 描画の周期: 毎フレーム、コード側の回避を当てて物理を進める
    function tick(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (current === "flying") {
        elapsed += dt;
        const next = guardRef.current ? guard(decided, ahead(plane)) : decided;
        if (next !== decided && applied === decided) setOverrides((n) => n + 1);
        applied = next;
        plane = step(plane, applied, dt);
        trail.push({ x: plane.x, z: plane.z });
        if (crashed(plane)) finish("crashed");
        else if (reached(plane)) finish("reached");
        else if (
          Math.abs(plane.x) > 400 ||
          plane.z > 100 ||
          plane.z < -1000 ||
          elapsed > TIME_LIMIT_S
        ) {
          finish("out");
        }
      }
      draw(ctx, plane, trail, decided, applied);
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    void decide();
    const timer = setInterval(() => void decide(), DECISION_EVERY_MS);

    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
      controller.abort();
    };
  }, [runId]);

  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="mb-4 text-2xl font-bold">フライトの自動操縦</h1>
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={start}
          className="rounded bg-foreground px-4 py-2 text-background"
        >
          {runId === 0 ? "飛ばす" : "最初から飛ばす"}
        </button>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={useGuard}
            onChange={(event) => setUseGuard(event.target.checked)}
          />
          コード側の即時回避を使う
        </label>
      </div>
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        aria-label="上から見た機体と地形"
        className="w-full rounded border border-foreground/20"
      />
      <div aria-live="polite" className="mt-4 space-y-1 text-sm">
        <p className="font-bold">状態: {STATUS_LABELS[status]}</p>
        <p>
          判断の回数: {log.length} / コードが差し替えた回数: {overrides}
        </p>
      </div>
      <ol className="mt-4 space-y-1 font-mono text-sm">
        {log.map((entry, i) => (
          <li key={i}>
            {entry.at}秒: {entry.maneuver}
            {entry.danger === null ? "" : \` 危険 \${entry.danger.toFixed(2)}\`}
            {entry.ok ? "" : "（判断できず、前の操作を継続）"}
          </li>
        ))}
      </ol>
    </main>
  );
}`}
            />
            <p className="text-muted-foreground mt-3 leading-relaxed">
              「コード側の即時回避を使う」を外すと、guardを通さずに判断のとおり飛びます。上の表の2つの設計を、手元で見比べられます。Canvasの中の色は再生と同じ固定の色で、画面の枠とボタンはSTEP
              18と同じくbackgroundとforegroundだけを使っています。
            </p>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <Play className="text-primary" size={28} />
              6. 実行して確認する
            </h2>
            <CodeBlock
              language="bash"
              title="開発サーバーを起動"
              code={`npm run dev`}
            />
            <p className="text-muted-foreground mt-3 mb-4 leading-relaxed">
              ブラウザでhttp://localhost:3000/flightを開き、「飛ばす」を押します。トップページのSTEP
              22のリンクからもたどれます。判断は2秒ごとに下の一覧へ並び、コードが旋回に差し替えると、Canvasの「適用」の行に「コードが差し替え」と出ます。APIだけを確かめるときは、curlで送ります。
            </p>
            <CodeBlock
              language="bash"
              title="表の6秒の場面（高度308m、前方209mに高さ420mの山）をPOSTする"
              code={`curl -sS http://localhost:3000/api/flight \\
  -H "Content-Type: application/json" \\
  -d '{"plane":{"x":0,"y":308,"z":-360,"heading":0},"previous":"climb"}'`}
            />
            <CodeBlock
              language="ts"
              title="返ってくる応答の形"
              code={`type FlightResponse = {
  maneuver: "climb" | "descend" | "turn_left" | "turn_right" | "hold";
  confidence: number; // 選んだ操作の確信。0〜1
  danger: number; // 衝突するかの確率。0〜1
  state: {
    高度: number;
    高度の上限: number;
    目標までの距離: number;
    目標の方位差: number;
    前方の地形: { 距離: number; 高さ: number; 方位差: number } | "無し";
    速度: number;
  };
  model: string; // 実際に使われたバージョンのID
};`}
            />
            <p className="text-muted-foreground mt-3 leading-relaxed">
              stateはコードの計算なので、この入力なら毎回
              <code>{`{"高度":308,"高度の上限":320,"目標までの距離":540,"目標の方位差":0,"前方の地形":{"距離":209,"高さ":420,"方位差":17},"速度":60}`}</code>
              になります。maneuver・confidence・dangerはJevの答えなので、呼ぶたびに変わります。記録では、この場面で上昇が選ばれ、危険の判定は0.78でした。Jevを呼べなかったときは、ステータス503で
              <code>{`{"error":"判断できなかった","maneuver":"climb","danger":null}`}</code>
              が返ります（maneuverは送ったpreviousのまま）。
            </p>
            <InfoBox type="info" title="Three.jsのシーンにつなぐ">
              制御ループは、描画の方法に依存しません。tickの中のdraw(...)を、Three.jsのシーンで機体の位置と向きを更新する処理に置き換えれば、同じ判断と回避で3Dの機体が飛びます。機体と操作は
              <Link href="/threejs/game-dev/aircraft" className="text-primary underline">
                飛行機モデルと操作
              </Link>
              、物理は
              <Link href="/threejs/game-dev/physics" className="text-primary underline">
                飛行物理シミュレーション
              </Link>
              、フレームごとの更新は
              <Link href="/threejs/game-dev/hud-gameloop" className="text-primary underline">
                HUD・スコア・ゲームループ
              </Link>
              で扱っています。Reactの中で描くなら、jev-appsで<code>npm install three @react-three/fiber</code>を実行し、
              <Link href="/threejs/practical/r3f-basics" className="text-primary underline">
                React Three Fiber入門
              </Link>
              の書き方でシーンを置きます。どちらの場合も、Jevを呼ぶのはapp/api/flight/route.tsのままです。
            </InfoBox>
            <InfoBox type="info" title="STEP 17のコラムとの関係">
              <Link href="/ai-ml/jev/jev-app-ideas" className="text-primary underline">
                STEP 17
              </Link>
              のコラムにあるフライトの例は、質問の立て方が違う別の設計例です。jev-appsのapp/api/flight/route.tsには、このページのファイルを置きます。
            </InfoBox>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-6">
              確認クイズ
            </h2>
            <Quiz
              question="自動操縦で、危険の判定が0.78と高いのに、選ばれた操作は「上昇」のままで衝突しました。最初に直すのはどこですか？"
              options={[
                { label: "確信度のしきい値を上げて、低い判断を捨てる" },
                {
                  label:
                    "越えられない地形が近いときは、判断を待たずにコードが旋回へ差し替える",
                  correct: true,
                },
                { label: "判断の間隔を0.5秒に縮める" },
                { label: "選択肢からclimbを外す" },
              ]}
              explanation="取り返しがつかない場面の分岐は、判断の結果を待つ側ではなくコードが持ちます。実測では、差し替えを1回入れるだけで目標に到達しました。判断の間隔を縮めても応答時間より短くはできず、climbを外すと越えられる地形も迂回することになります。"
            />
          </section>

          <section>
            <ReferenceLinks
              links={[
                {
                  title: "TypeSafe AI Docs — Confidence",
                  url: "https://docs.typesafe.ai/confidence",
                  description: "確信が低いときに何に任せるかの考え方。",
                },
                {
                  title: "TypeSafe AI Docs — Intent routing",
                  url: "https://docs.typesafe.ai/patterns/probability-routing",
                  description: "判断の結果で処理の行き先を分ける組み立て方。",
                },
                {
                  title: "Three.jsドキュメント",
                  url: "https://threejs.org/docs/",
                  description: "このページの再生に使っている描画ライブラリ。",
                },
              ]}
            />
            <PageSources path="/ai-ml/jev/jev-flight-app" />
          </section>
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
