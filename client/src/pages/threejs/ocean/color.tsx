import { useState } from "react";
import { Link } from "wouter";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import Quiz from "@/components/Quiz";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import Demo, { Toggle } from "@/features/threejs/Demo";
import { excerpt } from "@/features/threejs/excerpt";
import { OCEAN_STAGE, SKY, oceanScene } from "./snippets";

const sea = (reflect: boolean, foam: boolean, foamAt: number, tone: boolean) => `${OCEAN_STAGE}
view.r = 14; view.phi = 1.42; view.theta = 0.5; view.target.set(0, 1.6, 0); placeCamera();   // 水面に近い低い視点
${oceanScene({ segments: 256, steep: 0.9, reflect, foam, foamAt, tone })}
onFrame.push((t) => { shared.uTime.value = t; });
`;

export default function OceanColorPage() {
  const [reflect, setReflect] = useState(true);
  const [foam, setFoam] = useState(true);
  const [foamAt, setFoamAt] = useState(0.4);
  const [tone, setTone] = useState(true);

  return (
    <PageLayout>
      <h1 className="mb-6">海の色・空・泡</h1>

      <WhyNowBox tags={["空を描く", "映り込み", "泡", "トーンマッピング", "色空間"]}>
        <p>
          海の色の大部分は、海そのものの色ではなく、映っている空の色です。形と法線ができたら、次は映す相手である空を用意し、法線を使って海面に映します。
          最後に、計算した明るさを画面の色へ正しく直す段を足します。
        </p>
      </WhyNowBox>

      <p className="text-muted-foreground mb-4 leading-relaxed">
        下のデモは、このページで足す表現をまとめたものです。1つずつ切り替えて、それぞれが何を足しているかを見比べてください。切り替えると、向きは最初に戻ります。
        最初の向きでは太陽が正面にあり、その下の海面に光の道ができています。ドラッグするか、Tabキーで絵を選んで矢印キーを押すと、向きが変わります。映る空の色が変わり、海の色も橙から青に変わります。
        海面は水平線の近くまで広げ、遠くほど空の色でかすませています。広げ方は次のページで扱います。
      </p>
      <Demo
        title="空の映り込み・泡・画面の色への変換"
        pausable
        code={sea(reflect, foam, foamAt, tone)}
        height={420}
        controls={
          <>
            <div className="flex flex-wrap gap-2">
              <Toggle label="空の映り込み" value={reflect} onChange={setReflect} />
              <Toggle label="泡" value={foam} onChange={setFoam} />
              <Toggle label="画面の色へ変換" value={tone} onChange={setTone} />
            </div>
            <ParameterSlider label="泡が出る高さ" value={foamAt} min={0.1} max={1.1} step={0.1} unit="m" onChange={setFoamAt} />
          </>
        }
      />

      <h2 className="text-2xl font-bold mt-10 mb-4">空をシェーダーで描く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        空は、向きを渡すとその方向の色を返す関数として書きます。まず地平線の色を、太陽に近いほど橙色になるように決めます。
        次に、真上へ向かうほど濃い青へ混ぜ、最後に太陽の向きに近い所だけを明るくします。
        関数にしておくと、背景の空と、海面に映る空の両方で同じものを使えます。画像の空を使うと、太陽の位置を変えるたびに画像を用意し直すことになります。
      </p>
      <CodeBlock language="glsl" title="向きから空の色を返す関数" code={excerpt(SKY, "uniform vec3 uSun;", "  }")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>pow(s, 9000.0)</code>のように大きな数で累乗すると、太陽の向きとほぼ一致した所だけが残り、小さく明るい円になります。数を小さくすると、広くぼんやりした明るさになります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        背景は、カメラを囲む大きな球の内側（<code>THREE.BackSide</code>）にこの関数の色を塗って作ります。球の中心をカメラの位置に合わせ続ければ、球の各頂点の位置を、そのまま「カメラから見た向き」として使えます。
        中心を原点に置いたままカメラを動かすと、背景の太陽と海面に映る太陽の位置がずれます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">海面に空を映す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        映り込みは、視線を法線で折り返した向き（<code>reflect</code>）の空の色です。法線が波ごとに違うので、折り返した先の空の場所も波ごとに変わり、これが海面の模様になります。
        どれだけ映すかは
        <Link href="/threejs/dataviz/underwater" className="text-primary underline mx-1">水面と水中の表現</Link>
        で扱ったフレネル効果で決めます。ここでは水に合わせた形にして、真上から見たときは2％、水平に近づくほど100％に近づくようにします。
      </p>
      <CodeBlock language="glsl" title="反射の向きと、映す割合" code={`vec3 v = normalize(cameraPosition - vW);    // 面からカメラへの向き
vec3 r = reflect(-v, n);                    // 視線を法線で折り返す
r.y = abs(r.y);                             // 下を向いた反射は、上向きとして扱う
float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
col = mix(waterColor, sky(r), fresnel);`} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水そのものの色は、波の谷を暗い青、峰を明るい青緑にしています。峰は水の層が薄く、向こう側の光が透けて見えるためです。
        「空の映り込み」をオフにすると、この色だけが残ります。波の斜面ごとの明暗が消え、水よりも、なめらかな布に近い見え方になります。
      </p>
      <InfoBox type="info" title="太陽の反射は、別に足さなくてよい">
        <p>
          <Link href="/threejs/ocean/normals" className="text-primary underline mx-1">前のページ</Link>
          では、照明の反射（鏡面反射）を別の式で足していました。空の関数に太陽が入っていれば、映り込みの計算だけで海面に太陽が映ります。
          波の法線がばらつくほど、反射は縦に長く伸びます。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">泡：波の峰を白くする</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        泡は、波の高さがしきい値を超えた所を白に近づけて作ります。<code>smoothstep</code>で幅を持たせると、縁が段にならずに薄く広がります。
        Gerstner波を重ねた海では、高い所は峰が重なって尖った所なので、高さだけでも泡の出る場所として自然に見えます。
      </p>
      <CodeBlock language="glsl" title="高さから泡の濃さを決める" code={`float foam = smoothstep(uFoamAt, uFoamAt + 0.35, vW.y);   // しきい値から0.35mかけて濃くなる
col = mix(col, vec3(0.66, 0.60, 0.56), foam);              // 夕方の光に照らされた白`} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この泡は縁がなめらかすぎて、塗ったように見えます。縁を不揃いにする方法は
        <Link href="/threejs/ocean/finish" className="text-primary underline mx-1">細部と仕上げ</Link>
        で足します。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">計算した明るさを、画面の色へ直す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        シェーダーの中の色は、光の量に比例した数値（リニア）で計算します。太陽の明るさは1を大きく超えます。
        これを画面に出すには、2つの変換が要ります。1を超える明るさを0〜1に収めるトーンマッピングと、画面の規格（sRGB）に合わせて数値を持ち上げる色空間の変換です。
      </p>
      <InfoBox type="warning" title="設定では変換がオン、ShaderMaterialの出力にはかからない">
        <p>
          Three.jsの<code>renderer.outputColorSpace</code>は、既定でsRGBです。標準のマテリアルは、この設定に従って自動で変換されます。
          <code>ShaderMaterial</code>は、<code>gl_FragColor</code>に書いた値がそのまま画面に出ます。レンダラーの設定を変えても、自分のシェーダーの結果は変わりません。
          変換をかけるには、フラグメントシェーダーの最後に次の2行を足します。
        </p>
      </InfoBox>
      <CodeBlock language="glsl" title="フラグメントシェーダーの最後に足す" code={`void main() {
  // …色の計算…
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>   // renderer.toneMappingに従って、1を超える明るさを収める
  #include <colorspace_fragment>    // renderer.outputColorSpaceに従って、画面の色へ直す
}`} />
      <CodeBlock language="js" title="JavaScript側でトーンマッピングの種類を選ぶ" code={`renderer.toneMapping = THREE.ACESFilmicToneMapping;   // 既定はNoToneMapping（何もしない）
renderer.toneMappingExposure = 1.0;                   // 全体の明るさ`} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        デモの「画面の色へ変換」をオフにすると、この2行を外した状態になります。全体が暗く沈み、太陽のまわりは白く飛んで輪郭が硬くなります。
        色の数値を調整するときは、先にこの変換を入れておきます。変換なしで色を合わせてから後で足すと、すべての色を決め直すことになります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この2つの部品の名前は、このサイトのプレビューが使うThree.js 0.160のものです。色空間の部品は、以前のバージョンでは<code>encodings_fragment</code>という名前でした。
        バージョンを上げたときは、名前が変わっていないかを確かめます。
      </p>

      <div className="mt-8">
        <Quiz
          question="ShaderMaterialで作った海が、標準のマテリアルで作った船と比べて暗く、色が濃く見えます。原因として最も考えられるのはどれでしょうか？"
          options={[
            { label: "renderer.outputColorSpaceがsRGBになっていない" },
            { label: "海のフラグメントシェーダーに、色空間の変換が入っていない", correct: true },
            { label: "板の分割数が足りない" },
          ]}
          explanation="標準のマテリアルはレンダラーの設定に従って自動で変換されますが、ShaderMaterialはgl_FragColorの値がそのまま出ます。同じ画面に両方があると、変換の有無で明るさが食い違います。シェーダーの最後に変換の部品を足すと揃います。"
        />
      </div>
    </PageLayout>
  );
}
