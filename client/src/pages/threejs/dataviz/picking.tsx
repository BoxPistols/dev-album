import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import CodingChallenge from "@/components/CodingChallenge";
import Quiz from "@/components/Quiz";
import Demo from "@/features/threejs/Demo";
import { STAGE, HARBOR_DATA, BUILD_TERRAIN, DEPTH_COLORS, LIGHTS } from "./snippets";

const PICK = `${STAGE}${HARBOR_DATA}${BUILD_TERRAIN}${DEPTH_COLORS}${LIGHTS}
const terrain = buildTerrain(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
paintByDepth(terrain.geometry);
scene.add(terrain);

// ---- 読み取り欄と、断面図を描く板（HTML） ----
const css = 'position:fixed;padding:6px 10px;background:rgba(255,255,255,.88);border-radius:6px;font:12px sans-serif;color:#222';
const readout = document.createElement('div');
readout.style.cssText = css + ';left:8px;top:8px';
readout.textContent = 'クリック：その地点の水深 / Shift+クリック2回：断面';
document.body.appendChild(readout);
const chart = document.createElement('canvas');
chart.width = 420; chart.height = 120;
chart.style.cssText = css + ';right:8px;bottom:8px;display:none;padding:0';
document.body.appendChild(chart);

// ---- 画面の点 → 3Dの線 → 地形との交点 → 格子の目 ----
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function hitAt(e) {
  // 1. 画面の座標を -1〜1の範囲（正規化デバイス座標）に直す。上が +1
  ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  // 2. カメラから、その点を通る線（レイ）を作る
  raycaster.setFromCamera(ndc, camera);
  // 3. 地形との交点を近い順に得る
  const hit = raycaster.intersectObject(terrain)[0];
  if (!hit) return null;
  // 4. 交点のx・zを、格子の目の番号に直す
  const ix = Math.round((hit.point.x / SIZE + 0.5) * (N - 1));
  const iz = Math.round((hit.point.z / SIZE + 0.5) * (N - 1));
  return { point: hit.point, ix, iz, d: depth[iz * N + ix] };
}

const marker = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 16).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: 0x0b7285 }));
marker.visible = false;
scene.add(marker);
const line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x0b7285 }));
scene.add(line);

// ドラッグ（回転）とクリックを分ける：押してから離すまでに動いた距離で判断する
let downAt = null, first = null;
renderer.domElement.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  const h = hitAt(e);
  if (!h) return;
  marker.position.copy(h.point).y += 0.15; marker.visible = true;
  const x = Math.round(h.ix / (N - 1) * 1000), north = Math.round((1 - h.iz / (N - 1)) * 1000);
  readout.textContent = Number.isNaN(h.d) ? '陸地' : '東 ' + x + 'm・北 ' + north + 'm・水深 ' + h.d.toFixed(1) + 'm';
  if (!e.shiftKey) return;
  if (!first) { first = h; readout.textContent += '（断面の始点。もう一度Shift+クリック）'; return; }
  drawSection(first, h); first = null;
});

function drawSection(a, b) {
  const S = 120, pts = [], vals = [];
  for (let k = 0; k <= S; k++) {
    const ix = Math.round(a.ix + (b.ix - a.ix) * k / S), iz = Math.round(a.iz + (b.iz - a.iz) * k / S);
    const d = depth[iz * N + ix];
    vals.push(d);
    pts.push(new THREE.Vector3((ix / (N - 1) - 0.5) * SIZE, heightOf(d) + 0.03, (iz / (N - 1) - 0.5) * SIZE));
  }
  line.geometry.dispose();
  line.geometry = new THREE.BufferGeometry().setFromPoints(pts);
  // 断面図：横は距離、縦は水深（下ほど深い）
  const g = chart.getContext('2d'), W = chart.width, H = chart.height, max = 28;
  chart.style.display = 'block';
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#dcecef'; g.fillRect(0, 0, W, H);
  g.beginPath(); g.moveTo(0, H);
  vals.forEach((d, k) => g.lineTo(k / S * W, Number.isNaN(d) ? 0 : d / max * H));
  g.lineTo(W, H); g.closePath(); g.fillStyle = '#9aa7aa'; g.fill();
  g.strokeStyle = '#c2410c'; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(0, 5 / max * H); g.lineTo(W, 5 / max * H); g.stroke();
  g.fillStyle = '#c2410c'; g.font = '11px sans-serif'; g.fillText('5m', 4, 5 / max * H - 3);
}
`;

export default function DatavizPickingPage() {
  return (
    <PageLayout>
      <h1 className="mb-6">クリックで読む・断面</h1>

      <WhyNowBox tags={["Raycaster", "正規化デバイス座標", "断面図"]}>
        <p>
          3Dで全体をつかんだ後は、「ここは何mか」を確かめたくなります。画面のクリックを3Dの地点に変換できると、
          値の読み取り・印の配置・断面図など、地図としての操作が作れるようになります。
        </p>
      </WhyNowBox>

      <Demo title="クリックで水深を読む・Shift+クリック2回で断面" code={PICK} height={340} />

      <h2 className="text-2xl font-bold mt-10 mb-4">画面の点から地形の点へ：4つの段</h2>
      <ol className="list-decimal pl-6 text-muted-foreground space-y-2 mb-6">
        <li>画面のピクセル座標を、左下が(-1, -1)、右上が(1, 1)の座標（正規化デバイス座標）に直す。画面のyは下向きなので符号を反転する</li>
        <li><code>raycaster.setFromCamera(ndc, camera)</code>で、カメラからその点を通って奥へ伸びる線（レイ）を作る</li>
        <li><code>raycaster.intersectObject(物)</code>で、レイと物の三角形の交点を近い順に得る</li>
        <li>交点のワールド座標を、格子の目の番号に直して、元のデータを引く</li>
      </ol>
      <CodeBlock language="js" title="3Dの位置と格子の目の変換（作ったときの式を逆にたどる）" code={`// 作るとき：x = (ix / (N - 1) - 0.5) * SIZE
// 読むとき：ix = (x / SIZE + 0.5) * (N - 1)
const ix = Math.round((hit.point.x / SIZE + 0.5) * (N - 1));
const iz = Math.round((hit.point.z / SIZE + 0.5) * (N - 1));
const d = depth[iz * N + ix];   // 高さの強調で伸ばした値ではなく、元のデータを読む`} />
      <InfoBox type="warning" title="表示の値ではなく、元のデータを読む">
        <p>
          交点のyは「高さの強調」で伸ばした表示上の値です。水深を出すときは、yから逆算せず、格子の番号から元のデータを引きます。
          表示の倍率を変えても、読み取る値が変わらないようにするためです。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">回転のドラッグとクリックを分ける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        同じキャンバスでドラッグ（視点の回転）とクリック（地点の選択）を受けるので、<code>click</code>イベントだけでは区別できません。
        <code>pointerdown</code>で押した位置を覚え、<code>pointerup</code>で離した位置までの距離が数ピクセル以内のときだけクリックとして扱います。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">断面図</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        2点の間を等間隔に分け、各点の格子の値を並べると断面になります。3D上に同じ線を描き、横に2Dの図を出すと、
        「どこを切った断面か」と「その形」を同時に確かめられます。図には基準の線（ここでは必要な水深5m）を添えると、浅すぎる区間が読み取れます。
      </p>
      <InfoBox type="info" title="仕様では「最も近い交点」、実測では遅くなることがある">
        <p>
          <code>intersectObject</code>は三角形を1つずつ調べるので、頂点が多い地形では1回の判定に時間がかかります。
          クリックのときだけ呼ぶなら問題になりにくいですが、マウスを動かすたびに呼ぶ場合は、格子から直接高さを引く計算に置き換えるか、判定の回数を間引きます。
        </p>
      </InfoBox>

      <div className="mt-8">
        <CodingChallenge
          title="画面の座標を正規化デバイス座標に直す"
          description="クリックした位置 (e.clientX, e.clientY) を、左下が(-1, -1)、右上が(1, 1)の座標に直してください。"
          preview={false}
          initialCode={`function toNdc(e) {
  const x = e.clientX / window.innerWidth * 2 - 1;
  const y = ___;
  return new THREE.Vector2(x, y);
}`}
          answer={`const y = -(e.clientY / window.innerHeight) * 2 + 1;`}
          keywords={["-(e.clientY / window.innerHeight) * 2 + 1"]}
          hints={["画面のyは下向きに増えますが、正規化デバイス座標は上が+1です。xと同じ式を作ってから符号を反転します"]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="高さの強調を6倍から12倍に変えたら、クリックで表示される水深も2倍になってしまいました。原因はどれでしょうか？"
          options={[
            { label: "交点のy（表示上の高さ）から水深を計算している", correct: true },
            { label: "Raycasterの精度が足りない" },
            { label: "カメラの位置が変わった" },
          ]}
          explanation="表示上の高さは強調の倍率で変わります。交点からは格子の番号だけを求め、水深は元のデータから読むと、表示の倍率に左右されません。"
        />
      </div>
    </PageLayout>
  );
}
