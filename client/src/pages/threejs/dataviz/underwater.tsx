import { useState } from "react";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import Quiz from "@/components/Quiz";
import Demo, { Toggle } from "@/features/threejs/Demo";
import { STAGE, HARBOR_DATA, BUILD_TERRAIN, DEPTH_COLORS, LIGHTS } from "./snippets";

const ocean = (surface: boolean, caustics: boolean, dim: boolean, dive: boolean) => `${STAGE}${HARBOR_DATA}${BUILD_TERRAIN}${DEPTH_COLORS}${LIGHTS}
const SURFACE = ${surface};    // 波打つ水面
const CAUSTICS = ${caustics};   // 海底の光の揺らぎ
const DIM = ${dim};        // 深いほど暗く青くする
const DIVE = ${dive};       // カメラを水中に入れる

// ---- 海底：標準のマテリアルに、シェーダーの一部を差し込む（onBeforeCompile） ----
const shared = { uTime: { value: 0 }, uCaustics: { value: CAUSTICS ? 1 : 0 }, uDim: { value: DIM ? 1 : 0 }, uMaxY: { value: heightOf(26) } };
const floorMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
floorMat.onBeforeCompile = (shader) => {
  Object.assign(shader.uniforms, shared);
  // 頂点シェーダー：ワールド座標を画素へ渡す一行を足す
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\\nvarying vec3 vWorld;')
    .replace('#include <project_vertex>', '#include <project_vertex>\\nvWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  // フラグメントシェーダー：標準の計算がすべて終わった後（dithering_fragmentの後）に色を足し引きする
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\\nvarying vec3 vWorld;\\nuniform float uTime, uCaustics, uDim, uMaxY;')
    .replace('#include <dithering_fragment>', \`#include <dithering_fragment>
      if (vWorld.y < 0.0) {
        float d = clamp(vWorld.y / uMaxY, 0.0, 1.0);           // 0：水面近く 〜1：いちばん深い
        // 光の揺らぎ：座標を少しずつずらしながらsin・cosを重ね、網目の明るい線を作る
        vec2 p = vWorld.xz * 4.5; float c = 0.0;
        for (int i = 0; i < 3; i++) { p += vec2(sin(p.y * 1.7 + uTime * 0.7), cos(p.x * 1.3 - uTime * 0.6)) * 0.55; c += abs(sin(p.x) * cos(p.y)); }
        c = pow(1.0 - clamp(c / 3.0, 0.0, 1.0), 5.0) * 0.45 * (1.0 - d * 0.8);
        gl_FragColor.rgb += vec3(0.8, 0.95, 1.0) * c * uCaustics;
        // 深さによる減光：暗くしてから、水の色に寄せる
        gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.45, d * uDim);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.03, 0.2, 0.27), d * 0.45 * uDim);
      }\`);
};
const terrain = buildTerrain(floorMat);
paintByDepth(terrain.geometry);
scene.add(terrain);

// ---- 水面：ShaderMaterialで波・映り込み・透け具合を計算する ----
const waterGeo = new THREE.PlaneGeometry(SIZE, SIZE, 120, 120).rotateX(-Math.PI / 2);
const waterMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: { uTime: shared.uTime, uSun: { value: new THREE.Vector3(-0.5, 0.8, 0.3).normalize() } },
  vertexShader: \`
    uniform float uTime;
    varying vec3 vW;
    void main() {
      vec3 p = position;
      p.y += sin(p.x * 3.1 + uTime * 1.1) * 0.012 + sin(p.z * 4.3 - uTime * 0.8) * 0.01;
      vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }\`,
  fragmentShader: \`
    uniform vec3 uSun;
    varying vec3 vW;
    void main() {
      vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); if (n.y < 0.0) n = -n;   // 画素の傾きから法線を作る
      vec3 v = normalize(cameraPosition - vW);
      float fresnel = pow(1.0 - abs(dot(n, v)), 3.0);       // 斜めから見るほど空を映す
      float spec = pow(max(dot(n, normalize(uSun + v)), 0.0), 160.0);
      vec3 col = mix(vec3(0.07, 0.4, 0.5), vec3(0.85, 0.93, 0.95), fresnel) + spec;
      float alpha = cameraPosition.y < 0.0 ? 0.5 : mix(0.08, 0.6, fresnel);
      gl_FragColor = vec4(col, alpha);
    }\`,
});
const water = new THREE.Mesh(waterGeo, waterMat);
water.visible = SURFACE;
scene.add(water);

// ---- 水中に入ったら、霧で青緑に霞ませる ----
const fog = new THREE.FogExp2(0x0b4f5f, 0.35);
const above = scene.background.clone(), below = new THREE.Color(0x0b4f5f);
if (DIVE) {
  view.target.set(SIZE * 0.26, -0.6, -SIZE * 0.17); view.r = 3.2; view.phi = 1.42; view.theta = 2.4; placeCamera();
}
onFrame.push((t) => {
  shared.uTime.value = t;
  const under = camera.position.y < 0;
  scene.fog = under ? fog : null;
  scene.background = under ? below : above;
});
`;

export default function DatavizUnderwaterPage() {
  const [surface, setSurface] = useState(true);
  const [caustics, setCaustics] = useState(true);
  const [dim, setDim] = useState(true);
  const [dive, setDive] = useState(false);

  return (
    <PageLayout>
      <h1 className="mb-6">水面と水中の表現</h1>

      <WhyNowBox tags={["フレネル", "onBeforeCompile", "コースティクス", "フォグ"]}>
        <p>
          水中の地形は、見る人が「水の中にある」と感じられると、深さの感覚がつかみやすくなります。
          この表現は物理的に正確である必要はなく、深さが読み取りやすくなることを目的にします。
        </p>
      </WhyNowBox>

      <p className="text-muted-foreground mb-4 leading-relaxed">
        下のデモは、このページで作る4つの表現をまとめたものです。1つずつ切り替えて、それぞれが何を足しているかを見比べてください。
      </p>
      <Demo
        title="水面・光の揺らぎ・深さの減光・水中の霧"
        code={ocean(surface, caustics, dim, dive)}
        height={340}
        controls={
          <div className="flex flex-wrap gap-2">
            <Toggle label="水面" value={surface} onChange={setSurface} />
            <Toggle label="光の揺らぎ" value={caustics} onChange={setCaustics} />
            <Toggle label="深さの減光" value={dim} onChange={setDim} />
            <Toggle label="水中から見る" value={dive} onChange={setDive} />
          </div>
        }
      />

      <h2 className="text-2xl font-bold mt-10 mb-4">水面：波・映り込み・透け具合</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        波は前のページと同じく頂点シェーダーで動かします。水面の法線は、隣の画素との位置の差（<code>dFdx</code>・<code>dFdy</code>）から作ります。
        波の式を微分して求めることもできますが、この方法なら波の形を変えても法線を書き直す必要がありません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        実際の水面は、真上から見ると底が透けて見え、斜めから見るほど空が映ります（フレネル効果）。
        法線と視線の角度から映り込みの割合を決め、同じ割合で不透明さも上げると、この見え方に近づきます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">onBeforeCompile：標準のマテリアルに処理を足す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        海底を<code>ShaderMaterial</code>で書き直すと、光・影・霧の計算もすべて自分で書くことになります。
        <code>onBeforeCompile</code>を使うと、<code>MeshStandardMaterial</code>のシェーダーがコンパイルされる直前に、文字列を置き換えて一部だけを足せます。
        Three.jsのシェーダーは<code>#include &lt;名前&gt;</code>という部品の集まりなので、その部品の前後に自分の処理を差し込みます。
      </p>
      <CodeBlock language="js" title="差し込む場所の考え方" code={`material.onBeforeCompile = (shader) => {
  shader.uniforms.uTime = shared.uTime;                  // 自分のuniformを足す
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <dithering_fragment>',                     // 色の計算がすべて終わった後
    '#include <dithering_fragment>\\n  gl_FragColor.rgb += …;'   // ここで色を足し引きする
  );
};`} />
      <InfoBox type="warning" title="仕様では使える、実際は版ごとに確かめる">
        <p>
          部品の名前（<code>dithering_fragment</code>など）は公開の仕様ではなく、Three.jsの内部の書き方です。版が上がると名前や順番が変わることがあります。
          版を上げたときは、<code>shader.fragmentShader</code>をコンソールに出して、置き換えたい部品がまだあるかを確かめてください。
          置き換えに失敗しても例外は出ず、効果が消えるだけなので気づきにくい点に注意します。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">光の揺らぎと深さの減光</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        光の揺らぎ（コースティクス）は、波で曲げられた光が海底に作る網目状の明るい模様です。
        ここでは、座標を<code>sin</code>・<code>cos</code>で少しずつずらす計算を3回重ねて網目を作り、時刻の<code>uniform</code>で動かしています。
        深さの減光は、深いほど暗くし、さらに水の色へ寄せる、の2段で作ります。浅い所と深い所の差がはっきりし、色の凡例がなくても深さの順がわかるようになります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">水中に入ったら霧をかける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        カメラの高さが水面より下になったら、<code>scene.fog</code>に<code>FogExp2</code>（距離に応じて指数的に濃くなる霧）を入れ、背景も水の色にします。
        標準のマテリアルは霧の計算を持っているので、<code>onBeforeCompile</code>で足した海底にもそのまま霧がかかります。
      </p>

      <div className="mt-8">
        <Quiz
          question="海底の色を、光や影の計算はそのままに、深さに応じて少し暗くしたい。合う方法はどれでしょうか？"
          options={[
            { label: "ShaderMaterialで光と影の計算から書き直す" },
            { label: "MeshStandardMaterialのonBeforeCompileで、色の計算の後に一行足す", correct: true },
            { label: "頂点色を暗くした別の地形を重ねる" },
          ]}
          explanation="onBeforeCompileなら、標準のマテリアルが持つ光・影・霧の計算を残したまま、必要な処理だけを足せます。ただし差し込む部品の名前は版によって変わることがあるので、版を上げたときに確かめます。"
        />
      </div>
    </PageLayout>
  );
}
