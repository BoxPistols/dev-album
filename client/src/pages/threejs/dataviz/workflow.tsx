import { useState } from "react";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import Quiz from "@/components/Quiz";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import Demo from "@/features/threejs/Demo";
import { STAGE, HARBOR_DATA, BUILD_TERRAIN, LIGHTS } from "./snippets";

const VIEWER_DEMO = "https://harbor-depth-3d-threejs.netlify.app/";
const VIEWER_GUIDE = "https://harbor-depth-3d-threejs.netlify.app/#/guide";

const fusion = (days: number) => `${STAGE}${HARBOR_DATA}${BUILD_TERRAIN}${LIGHTS}
const DAYS = ${days};   // 漁船が計測した日数

// ---- 2つのデータ源 ----
// 測量船：港の中と航路だけ、昨年度に正確に測った（その後たまった土砂は反映されていない）
const surveyed = new Uint8Array(N * N);
for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
  const x = ix / (N - 1), z = iz / (N - 1);
  if (x > 0.3 && x < 0.6 && z > 0.42 && z < 0.92 && !Number.isNaN(depth[iz * N + ix])) surveyed[iz * N + ix] = 1;
}
// 漁船：港から沖へ毎日通う。通った所の周りが計測済みになる
const boatHit = new Uint8Array(N * N);
let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let day = 0; day < DAYS; day++) for (let b = 0; b < 3; b++) {
  const tx = 0.1 + rand() * 0.8, tz = 0.05 + rand() * 0.55;
  for (let k = 0; k <= 60; k++) {
    const x = 0.43 + (tx - 0.43) * k / 60, z = 0.7 + (tz - 0.7) * k / 60;
    const ix = Math.round(x * (N - 1)), iz = Math.round(z * (N - 1));
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const j = (iz + dz) * N + ix + dx;
      if (j >= 0 && j < N * N && !Number.isNaN(depth[j])) boatHit[j] = 1;
    }
  }
}
// ---- 重ね合わせ：新しい漁船 → 古いが正確な測量船 → どちらもなければ推定 ----
const SRC = { BOAT: 0, SURVEY: 1, ESTIMATE: 2 };
const source = new Uint8Array(N * N);
for (let i = 0; i < N * N; i++) source[i] = boatHit[i] ? SRC.BOAT : surveyed[i] ? SRC.SURVEY : SRC.ESTIMATE;

const COLORS = [new THREE.Color('#2e9d6a'), new THREE.Color('#c9b94a'), new THREE.Color('#8f8f8f')];
const terrain = buildTerrain(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
const col = new Float32Array(N * N * 3);
for (let i = 0; i < N * N; i++) {
  const c = Number.isNaN(depth[i]) ? new THREE.Color('#d4d4d4') : COLORS[source[i]];
  col.set([c.r, c.g, c.b], i * 3);
}
terrain.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
scene.add(terrain);

// ---- 区画の判定：港口の航路で、計測済みの最も浅い所と必要な水深を比べる ----
const zone = { name: '航路（港口）', x0: 0.4, x1: 0.46, z0: 0.62, z1: 0.72, need: 5.0 };
let min = Infinity;
for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
  const x = ix / (N - 1), z = iz / (N - 1), i = iz * N + ix;
  if (x < zone.x0 || x > zone.x1 || z < zone.z0 || z > zone.z1 || source[i] === SRC.ESTIMATE) continue;
  // 港口には土砂がたまっている想定：測量船の値より最大2.5m浅い
  const now = depth[i] - 2.5 * Math.exp(-((x - 0.44) ** 2 / 0.0016 + (z - 0.66) ** 2 / 0.0035)) * (source[i] === SRC.BOAT ? 1 : 0);
  min = Math.min(min, now);
}
const W = (v) => (v - 0.5) * SIZE;
const box = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
  new THREE.Vector3(W(zone.x0), 0.05, W(zone.z0)), new THREE.Vector3(W(zone.x1), 0.05, W(zone.z0)),
  new THREE.Vector3(W(zone.x1), 0.05, W(zone.z1)), new THREE.Vector3(W(zone.x0), 0.05, W(zone.z1)),
]), new THREE.LineBasicMaterial({ color: min < zone.need ? 0xd8481c : 0x333333 }));
scene.add(box);

const panel = document.createElement('div');
panel.style.cssText = 'position:fixed;left:8px;top:8px;padding:8px 10px;background:rgba(255,255,255,.9);border-radius:6px;font:12px/1.6 sans-serif;color:#222';
const pct = (k) => Math.round(source.filter((s, i) => s === k && !Number.isNaN(depth[i])).length / depth.filter((d) => !Number.isNaN(d)).length * 100);
panel.innerHTML = '<b>' + zone.name + '</b>：' + (min === Infinity ? '計測なし' : '最浅 ' + min.toFixed(1) + 'm／必要 ' + zone.need + 'm' + (min < zone.need ? '（下回る）' : '（確保）')) +
  '<br>' + [['漁船', SRC.BOAT], ['測量船のみ', SRC.SURVEY], ['推定', SRC.ESTIMATE]].map(([label, k]) =>
    '<span style="display:inline-block;width:10px;height:10px;margin:0 4px 0 8px;background:#' + COLORS[k].getHexString() + '"></span>' + label + ' ' + pct(k) + '%').join('');
document.body.appendChild(panel);
`;

export default function DatavizWorkflowPage() {
  const [days, setDays] = useState(30);

  return (
    <PageLayout>
      <h1 className="mb-6">業務の画面に組み込む</h1>

      <WhyNowBox tags={["データの重ね合わせ", "判定", "モックAPI", "409", "422"]}>
        <p>
          きれいな3Dが作れても、それだけでは仕事の道具になりません。複数のデータをどう重ねるか、何を基準に判定するか、
          判定の結果をどう記録して人に渡すか、までつながって、初めて業務で使える画面になります。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mb-4">新しさと正確さが違うデータを重ねる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        地点ごとに「漁船の計測があればそれを使う → なければ測量船 → どちらもなければ周りから推定」の順で採用し、どれを使ったかも一緒に持ちます。
        どのデータを使ったかを色で見せると、見る人が判定の確かさを自分で確かめられます。
        漁船が計測した日数を増やすと、緑（漁船）の範囲が広がり、港口の判定が「土砂がたまった今の深さ」に変わります。
      </p>
      <Demo
        title="データ源の重ね合わせと、区画の判定"
        code={fusion(days)}
        height={320}
        controls={<ParameterSlider label="漁船が計測した日数" value={days} min={0} max={90} step={5} unit="日" onChange={setDays} />}
      />
      <CodeBlock language="ts" title="重ね合わせの規則（純粋な関数にして、単体テストを書きやすくする）" code={`type Source = 'boat' | 'survey' | 'estimate';

export function pickSource(hasBoat: boolean, hasSurvey: boolean): Source {
  if (hasBoat) return 'boat';      // 新しい計測を優先する
  if (hasSurvey) return 'survey';  // 古いが正確な計測で補う
  return 'estimate';               // 周りの値から推定したことを画面に示す
}`} />

      <h2 className="text-2xl font-bold mt-10 mb-4">判定は、表示の値ではなくデータで行う</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        区画の判定（最も浅い所が必要な水深を下回るか）は、3Dの形ではなく格子のデータで計算します。
        推定した地点は判定から外し、どの地点の何日分のデータで判定したかを残しておくと、判定の根拠を説明できます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">判定を記録する：モックAPIで先に作る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        判定の結果から「しゅんせつの要望」や「再測深の依頼」を登録する画面を作るとき、サーバーが未完成でも、同じ形で答えるモックAPIを用意すれば画面を先に作れます。
        画面からはモックのメソッドだけを呼び、後から本物のAPIに差し替えます。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">状態コード</th><th className="p-2 text-left">意味</th><th className="p-2 text-left">画面の扱い</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">201 / 200 / 204</td><td className="p-2">登録・更新・削除できた</td><td className="p-2">一覧を読み直し、結果を短く知らせる</td></tr>
            <tr className="border-t border-border"><td className="p-2">422</td><td className="p-2">入力の内容が規則に合わない</td><td className="p-2">欄ごとに理由を出し、最初の誤りの欄へ移る</td></tr>
            <tr className="border-t border-border"><td className="p-2">409</td><td className="p-2">別の人が先に更新した（版が合わない）</td><td className="p-2">最新を読み直し、上書きしなかったことを知らせる</td></tr>
          </tbody>
        </table>
      </div>
      <CodeBlock language="ts" title="版の番号で、先に更新されたことを見つける（楽観的ロック）" code={`update(id: string, version: number, draft: Draft) {
  const row = rows.find((r) => r.id === id);
  if (!row) throw new ApiError(404, 'この記録は削除されています');
  if (row.version !== version) throw new ApiError(409, '別の端末で先に更新されています');
  const errors = validate(draft);                       // 欄ごとの理由を集める
  if (Object.keys(errors).length) throw new ApiError(422, '入力を確かめてください', errors);
  Object.assign(row, draft, { version: version + 1 });  // 保存するたびに版を1つ進める
  return row;
}`} />
      <InfoBox type="info" title="入力欄と日本語入力">
        <p>
          件名の欄でEnterを押したときに保存すると、日本語の変換を確定するEnterで送信されてしまいます。
          保存は送信ボタンか⌘+Enter（WindowsはCtrl+Enter）にし、<code>event.isComposing</code>が<code>true</code>の間のEnterは無視します。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">完成形</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この編で作った部品を組み合わせた完成形を、2つの画面として公開しています。
        業務の画面では、区画・漁船・記録を選んで、判定・見積もり・依頼までを進めます。技術ガイドでは、色・陰影・水中の表現・断面・計測を、章ごとに設定とカメラを切り替えながらたどれます。
      </p>
      <p className="mb-6">
        <a href={VIEWER_DEMO} target="_blank" rel="noreferrer" className="text-primary underline">港の水深管理（業務の画面）</a>
        <span className="text-muted-foreground"> / </span>
        <a href={VIEWER_GUIDE} target="_blank" rel="noreferrer" className="text-primary underline">技術ガイド</a>
      </p>

      <div className="mt-8">
        <Quiz
          question="港口の区画で、測量船の値では5.8m、漁船の最新の値では3.7mでした。判定と表示として合うのはどれでしょうか？"
          options={[
            { label: "正確な測量船の5.8mで判定し、「確保できている」と表示する" },
            { label: "新しい漁船の3.7mで判定し、どのデータで判定したかも表示する", correct: true },
            { label: "2つの平均の4.75mで判定する" },
          ]}
          explanation="土砂は日々たまるので、今の深さに近いのは新しい漁船の値です。ただし漁船の値は誤差がやや大きいので、どのデータで判定したかを示し、必要なら再測深を依頼する流れにつなげます。"
        />
      </div>
    </PageLayout>
  );
}
