import { useState } from "react";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import CodingChallenge from "@/components/CodingChallenge";
import Quiz from "@/components/Quiz";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import Demo, { Toggle } from "./Demo";
import { STAGE, HARBOR_DATA, BUILD_TERRAIN } from "./snippets";

const lit = (sunHeight: number, hemi: number, colored: boolean) => `${STAGE}${HARBOR_DATA}${BUILD_TERRAIN}
const SUN_HEIGHT = ${sunHeight};   // 太陽の高さ（度）。低いほど起伏の陰が長くなる
const HEMI = ${hemi};           // 空と地面から来る柔らかい光の強さ
const COLORED = ${colored};      // 水深の色を付けるか（陰影だけを見るときは false）

const mat = new THREE.MeshStandardMaterial({ color: 0xc9d2d4, roughness: 0.95, vertexColors: COLORED });
const terrain = buildTerrain(mat);
if (COLORED) {
  const STOPS = ['#f2e2b0', '#9fdccb', '#45b0cc', '#2577b3', '#1b4a86'].map((h) => new THREE.Color(h));
  const col = new Float32Array(N * N * 3), c = new THREE.Color();
  for (let i = 0; i < N * N; i++) {
    const d = depth[i];
    if (Number.isNaN(d)) c.set('#cfcfcc');
    else { const t = Math.min(1, d / 26) * 4, k = Math.min(3, Math.floor(t)); c.copy(STOPS[k]).lerp(STOPS[k + 1], t - k); }
    col.set([c.r, c.g, c.b], i * 3);
  }
  terrain.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
}
scene.add(terrain);

// 空（上）と地面（下）の色で、全体をうっすら照らす光
scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, HEMI));
// 太陽：向きだけを持つ光。position は「どちらから来るか」を表す
const sun = new THREE.DirectionalLight(0xffffff, 2.6);
const a = SUN_HEIGHT * Math.PI / 180;
sun.position.set(-Math.cos(a) * 10, Math.sin(a) * 10, 3);
scene.add(sun);
`;

const shadowed = (castOn: boolean, mapSize: number, bias: number, helper: boolean) => `${STAGE}${HARBOR_DATA}${BUILD_TERRAIN}
const SHADOW = ${castOn};
const MAP_SIZE = ${mapSize};      // 影を記録する画像の一辺（ピクセル）
const BIAS = ${bias};          // 影の判定をずらす量。小さすぎると縞（シャドウアクネ）が出る
const HELPER = ${helper};       // 影を記録する範囲を線で見せる

renderer.shadowMap.enabled = SHADOW;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 0.8));

const terrain = buildTerrain(new THREE.MeshStandardMaterial({ color: 0xc9d2d4, roughness: 0.95 }));
terrain.castShadow = true;      // 自分の起伏で、自分の上に影を落とす
terrain.receiveShadow = true;
scene.add(terrain);

// 影を落とす物：沖に浮かべた箱（船の代わり）
const boat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 1.1), new THREE.MeshStandardMaterial({ color: 0xe4572e }));
boat.position.set(1.6, 0.6, -1.2);
boat.castShadow = true;
scene.add(boat);

const sun = new THREE.DirectionalLight(0xffffff, 2.6);
sun.position.set(-6, 5, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(MAP_SIZE, MAP_SIZE);
// 平行光の影は「直方体の範囲」を光の側から撮る。地形がちょうど収まる大きさにする
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 20 });
sun.shadow.bias = BIAS;
sun.shadow.normalBias = 0.02;
scene.add(sun);
if (HELPER) scene.add(new THREE.CameraHelper(sun.shadow.camera));
onFrame.push((t) => { boat.position.y = 0.6 + Math.sin(t * 1.5) * 0.08; });
`;

export default function DatavizShadingPage() {
  const [sunHeight, setSunHeight] = useState(35);
  const [hemi, setHemi] = useState(0.8);
  const [colored, setColored] = useState(false);
  const [castOn, setCastOn] = useState(true);
  const [mapSize, setMapSize] = useState(1024);
  const [bias, setBias] = useState(-0.0005);
  const [helper, setHelper] = useState(false);

  return (
    <PageLayout>
      <h1 className="mb-6">陰影と影で起伏を読ませる</h1>

      <WhyNowBox tags={["法線と光", "半球光", "シャドウマップ", "bias"]}>
        <p>
          色だけで塗り分けた地形は、平らな絵に見えがちです。光の当たり方で明るさが変わると、人は形を読み取れます。
          陰影は飾りではなく、起伏を伝えるための情報です。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mb-4">明るさは、法線と光の向きの角度で決まる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        面が光の方を向いているほど明るく、横を向くほど暗くなります。計算は、法線の向き<code>n</code>と光の来る向き<code>l</code>の内積です。
        前のページで作った法線が、ここで使われます。
      </p>
      <CodeBlock language="glsl" title="拡散光の基本の式（ランバート反射）" code={`明るさ = 光の色 × 面の色 × max(0, dot(n, l))
// n：面の法線（長さ1）、l：面から光へ向かう向き（長さ1）
// 真上から当たると dot = 1（最も明るい）、真横からだと 0（光が当たらない）`} />

      <h3 className="text-xl font-bold mt-8 mb-3">2種類の光を組み合わせる</h3>
      <ul className="list-disc pl-6 text-muted-foreground space-y-1 mb-4">
        <li><code>HemisphereLight</code>：上から空の色、下から地面の色で全体を照らす。影になった面が真っ黒になるのを防ぐ</li>
        <li><code>DirectionalLight</code>：太陽のように一方向から当たる光。起伏の陰影を作る</li>
      </ul>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        太陽を低くすると、なだらかな起伏にも長い陰ができ、地形が読みやすくなります。地図の陰影起伏図が北西の低い角度から光を当てるのも同じ理由です。
        「色を付ける」を切ると、陰影だけで形がどこまで伝わるかを確かめられます。
      </p>
      <Demo
        title="太陽の高さと、柔らかい光の強さを変える"
        code={lit(sunHeight, hemi, colored)}
        controls={
          <>
            <ParameterSlider label="太陽の高さ" value={sunHeight} min={5} max={90} step={5} unit="°" onChange={setSunHeight} />
            <ParameterSlider label="柔らかい光" value={hemi} min={0} max={3} step={0.1} onChange={setHemi} />
            <Toggle label="水深の色を付ける" value={colored} onChange={setColored} />
          </>
        }
      />

      <h2 className="text-2xl font-bold mt-10 mb-4">影：シャドウマップ</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        陰影は「面の向き」だけで決まるので、別の物にさえぎられて暗くなる「影」は出ません。
        影を出すには、光の位置からいったん奥行きを撮って画像に記録し（シャドウマップ）、描くときに「この点は光から見て何かの奥にあるか」を比べます。
      </p>
      <CodeBlock language="js" title="影を出すために必要な4か所" code={`renderer.shadowMap.enabled = true;   // 1. レンダラーで影を有効にする
sun.castShadow = true;               // 2. 光が影を作る
boat.castShadow = true;              // 3. 影を落とす物
terrain.receiveShadow = true;        // 4. 影を受ける物（地形は両方）`} />
      <Demo
        title="影の有無・解像度・bias を変える"
        code={shadowed(castOn, mapSize, bias, helper)}
        controls={
          <>
            <div className="flex flex-wrap gap-2">
              <Toggle label="影を出す" value={castOn} onChange={setCastOn} />
              <Toggle label="影を撮る範囲を表示" value={helper} onChange={setHelper} />
            </div>
            <ParameterSlider label="解像度（2のべき乗）" value={Math.log2(mapSize)} min={7} max={12} step={1} onChange={(v) => setMapSize(2 ** v)} />
            <ParameterSlider label="bias（×0.0001）" value={bias * 10000} min={-30} max={10} step={1} onChange={(v) => setBias(v / 10000)} />
          </>
        }
      />

      <InfoBox type="warning" title="仕様では「影が出る」、実測では縞やずれが出ることがある">
        <p>
          シャドウマップは画像なので、解像度が足りないと影の縁がギザギザになり、比べる値の誤差で面に縞模様（シャドウアクネ）が出ます。
          <code>bias</code>を負の方向へ少しずらすと縞が消えますが、ずらしすぎると影が物から離れて浮いて見えます。
          また、影を撮る範囲（<code>shadow.camera</code>）が広すぎると1ピクセルあたりの面積が大きくなり、ぼやけます。範囲は見せたい物が収まる最小の大きさにします。
        </p>
      </InfoBox>
      <InfoBox type="info" title="影は重い">
        <p>
          影を出すと、光の側からもう1回描画するので、描画の回数がほぼ倍になります。
          画質を選べるようにして、性能の低い端末では影を切る、という作りがよく使われます（「測って軽くする」のページで扱います）。
        </p>
      </InfoBox>

      <div className="mt-8">
        <CodingChallenge
          title="箱の影を床に落とす"
          description="箱の影が床に映るよう、足りない設定を埋めてください。レンダラー・光・箱・床の4か所が必要です。"
          preview
          initialCode={`const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 50);
camera.position.set(3, 4, 5); camera.lookAt(0, 0, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = ___;
document.body.appendChild(renderer.domElement);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xcccccc }));
floor.receiveShadow = ___;
scene.add(floor);
const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x45b0cc }));
box.position.y = 1;
box.castShadow = ___;
scene.add(box);

scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 0.6));
const sun = new THREE.DirectionalLight(0xffffff, 2.5);
sun.position.set(-3, 5, 2);
sun.castShadow = ___;
scene.add(sun);
renderer.render(scene, camera);`}
          answer={`renderer.shadowMap.enabled = true;
floor.receiveShadow = true;
box.castShadow = true;
sun.castShadow = true;`}
          keywords={["shadowMap.enabled = true", "receiveShadow = true", "castShadow = true"]}
          hints={[
            "レンダラー全体で影の計算を有効にします",
            "影を受ける側（床）に設定します",
            "影を作る側は、光と箱の2か所です",
          ]}
        />
      </div>

      <div className="mt-8">
        <Quiz
          question="地形の上に細かい縞模様が出ました。まず試す対策はどれでしょうか？"
          options={[
            { label: "shadow.bias を少し負の値にする", correct: true },
            { label: "光の強さを上げる" },
            { label: "影を撮る範囲を広げる" },
          ]}
          explanation="縞はシャドウアクネで、面が自分自身の影の判定に引っかかるために出ます。bias（とnormalBias）で判定を少しずらすと消えます。範囲を広げると解像度が下がり、かえって悪化します。"
        />
      </div>
    </PageLayout>
  );
}
