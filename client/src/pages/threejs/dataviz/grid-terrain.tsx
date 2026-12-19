import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import { useState } from "react";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import Demo, { Toggle } from "@/features/threejs/Demo";
import CodingChallenge from "@/components/CodingChallenge";
import Quiz from "@/components/Quiz";
import { STAGE, HARBOR_DATA, LIGHTS } from "./snippets";

const SMALL_GRID = `${STAGE}${LIGHTS}
view.r = 7; view.target.set(0, 0, 0); placeCamera();
// ---- 4×4の格子：16個の頂点と、それをつなぐ18枚の三角形 ----
const n = 4;
const heights = [0, 0.2, 0.1, 0,  0.3, 0.8, 0.5, 0.1,  0.2, 0.6, 0.9, 0.3,  0, 0.1, 0.3, 0.2];
const pos = [];
for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
  pos.push(ix - 1.5, heights[iz * n + ix], iz - 1.5);   // x, y(高さ), z
}
const index = [];
for (let iz = 0; iz < n - 1; iz++) for (let ix = 0; ix < n - 1; ix++) {
  const a = iz * n + ix, b = a + 1, c = a + n, d = c + 1;
  index.push(a, c, b,  b, c, d);   // 反時計回りに見える順で並べると、その面が表になる
}
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
geo.setIndex(index);
geo.computeVertexNormals();
scene.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x45b0cc, side: THREE.DoubleSide })));
// 頂点を点で、三角形の辺を線で見せる
scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xd8481c, size: 0.12 })));
scene.add(new THREE.LineSegments(new THREE.WireframeGeometry(geo), new THREE.LineBasicMaterial({ color: 0x222222 })));
`;

const terrain = (exag: number, flat: boolean, wire: boolean) => `${STAGE}${HARBOR_DATA}${LIGHTS}
const EXAG = ${exag};            // 高さの強調。1にすると実際の縮尺（とても平たい）
const FLAT = ${flat};        // trueで面ごとの陰影（法線の違いが見える）
const WIRE = ${wire};        // trueで三角形の辺を表示

const M_PER_UNIT = 100;    // 3Dの1単位 = 100m
const geo = new THREE.BufferGeometry();
const pos = new Float32Array(N * N * 3);
for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
  const i = iz * N + ix, d = depth[i];
  pos[i * 3] = (ix / (N - 1) - 0.5) * SIZE;
  // 陸（NaN）は水面より少し上の平らな面にする
  pos[i * 3 + 1] = Number.isNaN(d) ? 0.3 : -d * EXAG / M_PER_UNIT;
  pos[i * 3 + 2] = (iz / (N - 1) - 0.5) * SIZE;
}
const index = [];
for (let iz = 0; iz < N - 1; iz++) for (let ix = 0; ix < N - 1; ix++) {
  const a = iz * N + ix, b = a + 1, c = a + N, d = c + 1;
  index.push(a, c, b, b, c, d);
}
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
geo.setIndex(index);
geo.computeVertexNormals();
const mat = new THREE.MeshStandardMaterial({ color: 0x9fb8bd, roughness: 0.9, flatShading: FLAT, wireframe: WIRE });
scene.add(new THREE.Mesh(geo, mat));
`;

export default function DatavizGridTerrainPage() {
  const [exag, setExag] = useState(6);
  const [flat, setFlat] = useState(false);
  const [wire, setWire] = useState(false);
  return (
    <PageLayout>
      <h1 className="mb-6">格子データから地形を作る</h1>

      <WhyNowBox tags={["BufferGeometry", "頂点と面", "法線", "高さの強調"]}>
        <p>
          計測データの多くは「一定の間隔で区切った格子の、目ごとの値」という形で届きます。
          この格子を頂点と三角形に変換できれば、地形・気温の分布・混雑度など、さまざまな値を立体で見せられます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mb-4">格子データの形</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        幅×奥行きの格子を、1列の配列に行ごとに並べて持ちます。<code>(ix, iz)</code>の目は<code>iz * 幅 + ix</code>番目です。
        配列の型は<code>Float32Array</code>にします。数値だけを詰めた配列なので、メモリが少なく、そのままGPUへ送れます。
      </p>
      <CodeBlock
        language="ts"
        title="格子データの型（実データに差し替えやすい形）"
        code={`type DepthGrid = {
  width: number;          // 横の目の数
  height: number;         // 縦の目の数
  values: Float32Array;   // 行ごとに並べた水深（m）。値がない目はNaN
  spacing: number;        // 目の間隔（m）
};

const at = (g: DepthGrid, ix: number, iz: number) => g.values[iz * g.width + ix];`}
      />

      <h2 className="text-2xl font-bold mt-10 mb-4">頂点と三角形：BufferGeometry</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>BufferGeometry</code>は、頂点の位置を並べた配列（<code>position</code>）と、どの3つの頂点で三角形を作るかを並べた配列（<code>index</code>）でできています。
        格子の1マスは、2つの三角形で埋めます。下の4×4の例で、赤い点が頂点、黒い線が三角形の辺です。
      </p>
      <Demo title="4×4の格子を三角形でつなぐ" code={SMALL_GRID} />

      <InfoBox type="warning" title="頂点を並べる順番で、面の表と裏が決まる">
        <p>
          三角形の3頂点が、見る側から反時計回りに並んでいると、その面が表になります。
          順番を逆にすると裏向きになり、既定の設定では描画されません（<code>side: THREE.DoubleSide</code>にすると両面を描きます）。
          地形が消えたときは、まずこの順番を疑ってください。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">法線：光の当たり方を決める向き</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        法線は「面がどちらを向いているか」を表すベクトルです。光の向きとの角度で明るさが決まるので、法線がないと起伏が見えません。
        <code>computeVertexNormals()</code>は、頂点のまわりの三角形の向きを平均して、頂点ごとの法線を作ります。
        頂点の高さを変えたら、毎回呼び直します。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">高さの強調と、値のない目</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        港の幅は約1000m、深さは最大で約26mです。実際の縮尺のままでは、ほぼ平らな板にしか見えません。
        そこで深さの方向だけを何倍かに伸ばします（高さの強調）。見やすくなる反面、斜面は実際より急に見えるので、画面に倍率を出しておきます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        値のない目（ここでは陸）は<code>NaN</code>で表し、描くときに決まった高さに置き換えます。
        <code>0</code>で表すと「深さ0mの海」と区別できなくなるためです。
      </p>
      <Demo
        title="港の地形"
        code={terrain(exag, flat, wire)}
        controls={
          <>
            <ParameterSlider label="高さの強調" value={exag} min={1} max={16} step={1} unit="倍" onChange={setExag} />
            <div className="flex flex-wrap gap-2">
              <Toggle label="面ごとの陰影（flatShading）" value={flat} onChange={setFlat} />
              <Toggle label="三角形の辺（wireframe）" value={wire} onChange={setWire} />
            </div>
          </>
        }
      />

      <InfoBox type="info" title="仕様では「なめらかな面」、見え方は格子の細かさしだい">
        <p>
          <code>computeVertexNormals()</code>は頂点の法線を平均するので、面はなめらかに見えます。
          ただし陸と海の境目のように隣の頂点との高さの差が大きい所では、法線が平均されて境目がぼやけて見えることがあります。
          格子を細かくするか、境目の頂点を分けると改善します。
        </p>
      </InfoBox>

      <div className="mt-8">
        <CodingChallenge
          title="1マスを2つの三角形にする"
          description="格子の1マスの4頂点a（左上）・b（右上）・c（左下）・d（右下）から、2つの三角形をindexに入れてください。上から見て反時計回りになる順で並べます。"
          preview
          initialCode={`const n = 3;
const pos = [];
for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) pos.push(ix - 1, 0, iz - 1);
const index = [];
for (let iz = 0; iz < n - 1; iz++) for (let ix = 0; ix < n - 1; ix++) {
  const a = iz * n + ix, b = a + 1, c = a + n, d = c + 1;
  index.push(___);
}
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
geo.setIndex(index);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 50);
camera.position.set(0, 4, 0.01);
camera.lookAt(0, 0, 0);
const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x45b0cc, wireframe: true })));
renderer.render(scene, camera);`}
          answer={`index.push(a, c, b, b, c, d);`}
          keywords={["a, c, b", "b, c, d"]}
          hints={[
            "1つ目の三角形は左上aから始め、左下c、右上bの順に回ります",
            "2つ目の三角形は右上bから始め、左下c、右下dの順に回ります",
          ]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="頂点の高さを書き換えたあと、陰影が古いままになりました。足りない処理はどれでしょうか？"
          options={[
            { label: "renderer.render() をもう一度呼ぶ" },
            { label: "position.needsUpdate = trueとcomputeVertexNormals() を呼ぶ", correct: true },
            { label: "マテリアルを作り直す" },
          ]}
          explanation="GPUに送り直す印（needsUpdate）を立て、新しい形に合わせて法線を計算し直す必要があります。マテリアルを作り直す必要はありません。"
        />
      </div>
    </PageLayout>
  );
}
