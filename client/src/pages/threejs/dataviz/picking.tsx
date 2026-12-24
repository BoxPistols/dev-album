import { useState } from "react";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import CodingChallenge from "@/components/CodingChallenge";
import Quiz from "@/components/Quiz";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import Demo, { Toggle } from "@/features/threejs/Demo";
import { excerpt } from "@/features/threejs/excerpt";
import { HARBOR, harborDemo } from "@/features/threejs/harbor";

const PICKING = harborDemo("picking");

export default function DatavizPickingPage() {
  const [section, setSection] = useState(false);
  const [exag, setExag] = useState(6);

  return (
    <PageLayout>
      <h1 className="mb-6">クリックで読む・断面</h1>

      <WhyNowBox tags={["Raycaster", "正規化デバイス座標", "断面図", "キーボード操作"]}>
        <p>
          3Dで全体をつかんだ後は、「ここは何mか」を確かめたくなります。画面のクリックを3Dの地点に変換できると、値の読み取り・印の配置・断面図など、地図としての操作が作れるようになります。
        </p>
      </WhyNowBox>

      <Demo
        title="クリックで水深を読み、2点の間の断面を見る"
        code={PICKING}
        height={460}
        params={{ section, exag }}
        controls={
          <>
            <div className="flex flex-wrap gap-2">
              <Toggle label="断面を取る" value={section} onChange={setSection} />
            </div>
            <ParameterSlider label="高さの強調" value={exag} min={1} max={10} step={1} unit="倍" onChange={setExag} />
          </>
        }
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        海をクリックすると、旗がその地点へ移り、水深が旗のラベルと左上の欄に出ます。旗の下の白い綱は水面から海底まで伸びていて、綱の長さが深さを表します。「断面を取る」をオンにして2か所をクリックすると、その間の断面が3Dと右下の図に出ます。Shiftキーを押しながら2か所をクリックしても同じです。図の上を押したまま横へなぞると、3Dの黒い球が同じ地点へ動きます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        最初に出ているのは、港の奥（A）から沖（B）までの755mの断面です。船が通るのに必要な水深を5mとすると、Aから約250mまでが足りず、最も浅い所はAから184mの地点の4.0mです。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">画面の点から、地形の点を求める</h2>
      <ol className="list-decimal pl-6 text-muted-foreground space-y-2 mb-6">
        <li>画面の位置（px）を、左下が(-1, -1)、右上が(1, 1)の座標（正規化デバイス座標）に直す。画面のyは下向きなので、符号を反転する</li>
        <li><code>raycaster.setFromCamera(ndc, camera)</code>で、カメラからその点を通って奥へ伸びる線（レイ）を作る</li>
        <li><code>raycaster.intersectObject(物)</code>で、レイと物の三角形の交点を近い順に得る</li>
        <li>交点の位置を格子の目の番号に直して、元のデータを引く</li>
      </ol>
      <CodeBlock language="js" title="クリックした位置から、格子の目の番号を求める" code={excerpt(HARBOR.pickingDemo, "function pickCell(e) {", "return hit &&") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>raycaster</code>は<code>THREE.Raycaster</code>、<code>ndc</code>は<code>THREE.Vector2</code>で、どちらも1つを使い回します。
        <code>canvas</code>は3Dを描いている要素、<code>terrain</code>は地形のメッシュです。
        <code>hit.point</code>は、交点の位置をシーンの座標（ワールド座標）で表したものです。模型の外をクリックすると交点が無いので、<code>hit</code>は<code>undefined</code>になり、呼び出した側は何もしません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>getBoundingClientRect</code>は、canvasの位置と大きさを返します。<code>e.clientX / window.innerWidth</code>のようにウィンドウの大きさで割る書き方が合うのは、canvasがウィンドウいっぱいに広がっているときです。見出しの下や一覧の横に3Dを置いた画面では、その分だけずれた地点を読んでしまいます。
      </p>
      <CodeBlock language="js" title="地形を作るときの式と、クリックを読むときの式" code={excerpt(HARBOR.terrain, "const across =") + "\n" + excerpt(HARBOR.pickingDemo, "const cellOf =")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>cellOf</code>は、地形の頂点を置いた式<code>across</code>を逆にたどる式です。<code>N</code>は一辺の目の数（256）、<code>SIZE</code>は模型の一辺の長さ（10）です。
      </p>
      <InfoBox type="warning" title="表示の値ではなく、元のデータを読む">
        <p>
          交点のyは「高さの強調」で伸ばした表示上の値です。水深を出すときは、yから逆算せず、格子の番号から元のデータ（<code>depth</code>）を引きます。デモで「高さの強調」を動かすと、模型の起伏と綱の長さは変わりますが、ラベルの水深と断面図の値は変わりません。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">逆向きに使う：3Dの点に、文字のラベルを付ける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        旗の水深と、A・Bのラベルは、3Dの上に重ねたHTMLの要素です。毎フレーム、ラベルを付けたい点が画面のどこに映るかを計算して、そこへ動かします。クリックの計算を逆の順にたどる形です。
      </p>
      <CodeBlock language="js" title="3Dの位置を画面の位置へ直して、ラベルを動かす" code={excerpt(HARBOR.pickingDemo, "onFrame.push(() => {", "el.style.transform =") + "\n  }\n});"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>tags</code>は、ラベルの要素（<code>el</code>）と、付いていく3Dの位置（<code>at</code>）の一覧です。<code>project(camera)</code>が3Dの位置を正規化デバイス座標へ直すので、後は、最初の手順の式を逆に解いて、画面の位置（px）へ戻します。最後の<code>translate(-50%, -100%)</code>は、ラベルの下の辺の中央を、その点に合わせる指定です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>project</code>は、カメラの向きを、カメラが持つ行列から読みます。この行列が新しくなるのは、ふだんは描画のときです。そこで、先に<code>camera.updateMatrixWorld()</code>を呼んで、いまの向きを行列へ移します。省くと、1フレーム前の向きで計算するので、視点を回している間、ラベルが点から離れます。視点を約3度回した直後の位置を比べると、画面の幅900pxで約27pxずれました。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        HTMLのラベルは、模型から離れても文字の大きさが変わらず、いつも3Dの手前に出ます。物の後ろに隠れてほしい文字は、3Dの中に置く板（<code>Sprite</code>）に描きます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">回転のドラッグとクリックを分ける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        同じcanvasでドラッグ（視点の回転）とクリック（地点の選択）を受けます。<code>click</code>イベントは回転した後に離したときにも届くので、それだけでは区別が付きません。
        <code>pointerdown</code>で押した位置を覚え、<code>pointerup</code>で離した位置までの距離が短いときだけ、クリックとして扱います。
      </p>
      <CodeBlock language="js" title="押した位置と離した位置を比べる" code={excerpt(HARBOR.pickingDemo, "canvas.addEventListener('pointerdown'", "if (cell) (params.section") + "\n});"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        境目の5pxは、押している間に手や指がわずかに動く分を見込んで選んだ値です。<code>e.button</code>が0でないボタン（右クリックなど）は数えません。<code>e.isPrimary</code>は、最初に触れた指かどうかです。2本の指で近づいたり離れたりしたときに、2本目の指をクリックと数えないように確かめます。
        <code>readSpot</code>は旗を動かして水深を読む関数、<code>chooseEnd</code>は断面の端を決める関数です。<code>start</code>には、始点を選んでから終点を選ぶまでの間だけ、始点が入っています。
        <code>pointer</code>で始まるイベントはマウス・指・ペンに共通なので、スマートフォンでもこのまま動きます。スマートフォンにはShiftキーが無いため、「断面を取る」の切り替えを用意しました。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">キーボードでも、同じ地点を選べるようにする</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3Dはcanvasに描いた1枚の絵なので、中の地点にはTabキーが止まりません。地点を選ぶ操作を、キーにも割り当てます。
        3Dを選んだ状態でShift+矢印キーを押すと、旗が格子の5目（約20m）ずつ東西南北へ動きます。Enterキーを押すと、1回目は旗の所が断面の始点に、2回目は終点になります。
      </p>
      <CodeBlock language="js" title="キーで旗を動かし、断面の端を決める" code={excerpt(HARBOR.pickingDemo, "const MOVES = {", "}, true);")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>spot</code>は旗のある目の番号で、<code>inside</code>が模型の外へ出ない番号に収めます。土台のコードには、矢印キーで視点を回す処理が先に登録されています。最後の引数を<code>true</code>にすると、こちらの処理が先に呼ばれます。旗を動かしたときは<code>stopImmediatePropagation</code>で後の処理を止めるので、視点は動きません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        水深を出す左上の欄には<code>role="status"</code>を付けています。欄の文字が変わると、スクリーンリーダーは、読み上げの切れ目を待って、この欄の全体を読みます。選んでいる場所（フォーカス）は3Dのまま動かないので、続けて次の地点を調べられます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">断面図</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        2点の間を等間隔に分け、各点の水深を並べると断面になります。3Dの中に同じ線を描き、横に2Dの図を出すと、「どこを切った断面か」と「その形」を同時に確かめられます。分ける細かさは、格子の目の間隔（約3.9m）にそろえました。粗く分けると、間にある浅い所を飛ばします。もっと細かく分けても、データに無い起伏までは分かりません。
      </p>
      <CodeBlock language="js" title="2点の間の水深を、順に読む" code={excerpt(HARBOR.pickingDemo, "function depthBetween(x, z) {", "return { m:") + "\n  });\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        断面の点は、たいてい目と目の間に来ます。<code>depthBetween</code>は、その点を囲む4つの目の水深を、近さの割合（<code>u</code>と<code>v</code>）で混ぜて返します。この混ぜ方を双線形補間と呼びます。
        <code>readLine</code>が返す点は、始点からの距離<code>m</code>・水深<code>d</code>・3Dの位置<code>at</code>の組です。<code>cells</code>は2点の距離を目の数で、<code>CELL</code>は目の間隔をmで表した値です。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        陸の目には、水深の代わりに<code>NaN</code>が入っています。<code>NaN</code>を混ぜた結果は<code>NaN</code>になるので、混ぜる目のうち1つでも陸なら、その点は陸として扱われます。陸を0mとして混ぜると、岸のそばに、測っていない浅瀬がデータとして現れます。
        <code>mix</code>が、割合が0の目を先に除いているのは、<code>0 * NaN</code>も<code>NaN</code>になるためです。点がちょうど海の目の上にあるときは、隣が陸でも、その目の値を返します。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">3Dの断面は、細い管と半透明の幕で描く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        WebGLの線は、太さを指定しても、ほとんどの環境で1画素のままです。起伏と色のある海底の上では埋もれるので、海底に沿う細い管（<code>TubeGeometry</code>）を作ります。
      </p>
      <CodeBlock language="js" title="海底に沿う管・幕・両端の柱を作る" code={excerpt(HARBOR.pickingDemo, "function tube(points, radius, material) {", "ends[i].at.copy(") + "\n  });\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>line</code>は<code>readLine</code>が返した点の並び、<code>runs</code>は水深が足りない区間（求め方は次の節）です。<code>bed</code>は海底に沿う点、<code>surface</code>はその真上の水面の点です。<code>mark</code>は、形に材質を付けて<code>cut</code>（断面の物をまとめるグループ）へ足す関数、<code>white</code>と<code>orange</code>はその材質です。
        <code>buildWall</code>は、模型の切り口を作ったのと同じ関数で、上の線と下の線の間を縦の面で埋めます。材質の<code>curtain</code>は半透明の水色です。線だけでは、海底の上がり下がりと、斜めに見ているための傾きの区別が付きにくくなります。水面までの幕を張ると、幕の高さが、そのまま深さとして見えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        管の半径0.04は、模型の1が100mなので4mにあたります。実物の大きさではなく、見やすさのために選んだ値です。管・旗・球の材質には、自分から出す光（<code>emissive</code>）を少し足しました。太陽の反対側から見ると印の手前の面が影に入り、足さないと、白い管は灰色に、橙の旗は茶色に沈みます。断面を作り直すときは、前の形を<code>dispose()</code>で片付けます。<code>clear()</code>はシーンから外すだけで、GPUに送った頂点のデータは残るためです。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">図はSVGで描き、浅い区間は斜線と文字でも示す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        基準の線（ここでは必要な水深5m）を添えると、浅すぎる区間が読み取れます。その区間を先に番号の組へまとめ、3Dの太い管と図の斜線の両方に使います。
      </p>
      <CodeBlock language="js" title="水深が足りない区間をまとめる" code={excerpt(HARBOR.pickingDemo, "function shallowRuns(points) {", "return found;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>NEED</code>は必要な水深（5m）です。となり合う2点のどちらかが浅ければ、その間は浅いとみなします。境目が、最大で目の間隔1つ分だけ広く出ますが、浅い所を見落とすより、広めに知らせる方を選びました。
      </p>
      <CodeBlock language="js" title="距離と水深を、図の中の位置へ直す" code={excerpt(HARBOR.pickingDemo, "const x = (m) => m / meters * w", "const ground =")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        図はSVG（図形を座標と命令で書く形式）です。<code>w</code>と<code>h</code>は図の幅と高さ（px）、<code>meters</code>は断面の長さ、<code>deepest</code>は図の下の端にあたる水深です。
        <code>bed</code>は海底の線を、<code>ground</code>はその下を塗る形を、SVGの命令（<code>M</code>で始め、<code>L</code>で線を引く）の文字列にします。線も目盛りも同じ<code>x</code>と<code>y</code>で置くので、互いにずれません。
      </p>
      <CodeBlock language="js" title="水・海底・斜線・必要な水深の線を重ねる" code={excerpt(HARBOR.pickingDemo, "chart.innerHTML = `", "</g>`;")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>chart</code>は<code>svg</code>要素、<code>labels</code>は目盛りと説明の文字、<code>now</code>はなぞって選んだ点です。浅い区間（<code>runs</code>）は、<code>pattern</code>で作った斜線で塗ります。色だけで示すと、色の見え方や画面によっては気づきにくいので、斜線と「斜線：5mより浅い」の文字を添えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        SVGは線と文字を図形のまま持つので、画素の細かい画面では、その細かさに合わせて描かれます。2Dのcanvasに描くなら、CSSの1pxに並ぶ画素の数（<code>devicePixelRatio</code>）を掛けた大きさで作り、同じ倍率で拡大して描きます。掛けないと、文字の輪郭がぼやけます。
        3Dのページには<code>{"canvas { width: 100%; height: 100% }"}</code>というCSSがよくあり、図もcanvasにすると、同じ指定で枠いっぱいに広がって3Dを隠します。どちらで描くときも、図の置き場所と大きさは図の側に書いておきます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        図の上には、透明にした<code>input type="range"</code>（スライダー）を重ねてあります。なぞる操作・矢印キーでの移動・値の読み上げは、スライダーの機能をそのまま使っています。
      </p>
      <CodeBlock language="js" title="図が覆う分だけ、模型を寄せる" code={excerpt(HARBOR.pickingDemo, "// 断面図が覆う分だけ", "camera.setViewOffset(")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>w</code>と<code>h</code>は枠の幅と高さで、<code>narrow</code>は幅が600pxより狭いときに<code>true</code>になります。<code>setViewOffset</code>は、カメラが映す範囲を、指定した長さ（px）だけずらします。注視点を動かして寄せると、回転の中心も動きます。映る範囲をずらす方法なら、模型の中央を中心に回り続けます。<code>setFromCamera</code>と<code>project</code>はずらした後のカメラで計算するので、クリックとラベルの式は変わりません。
      </p>
      <InfoBox type="info" title="三角形が多い地形では、クリックの判定に時間がかかることがある">
        <p>
          仕様では、<code>intersectObject</code>は交点を近い順に返します。その裏では、レイがメッシュを包む球に当たるかを見た後、三角形を1枚ずつ全部調べています（Three.js r160）。この地形の三角形は約13万枚です。クリックのときだけ呼ぶなら1回で済みますが、マウスを動かすたびに呼ぶと、その回数だけ全部を調べ直します。動きに合わせて読みたいときは、呼ぶのを1フレームに1回までに間引きます。それでも重いときは、レイに沿って格子の上を少しずつ進み、地形の下に入った所で止める計算に置き換えます。この計算で調べるのは、レイが通ったマスだけです。
        </p>
      </InfoBox>

      <div className="mt-8">
        <CodingChallenge
          title="画面の座標を正規化デバイス座標に直す"
          description="クリックした位置に丸い枠を出し、その下の地面に球を置くコードです。いまはyが0のままなので、球が枠から外れています。e.clientYから、画面の下の端で-1、上の端で1になるyを求めて、球を枠の中へ入れてください。"
          preview
          edits={["y = 0;"]}
          initialCode={`const scene = new THREE.Scene();
scene.background = new THREE.Color('#e2e8ea');
const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 50);
camera.position.set(4, 5, 7);
camera.lookAt(0, 0, 0);
camera.updateMatrixWorld();   // 最初の描画より前にレイを作るので、カメラの向きを先に確定する
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight('#ffffff', '#7d8f95', 1.6));
const sun = new THREE.DirectionalLight('#fff0da', 2.4);
sun.position.set(-5, 5, 2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.04;
scene.add(sun);

// 上の面に起伏を付けた箱（地面）と、クリックした所に置く球
const geo = new THREE.BoxGeometry(6, 0.8, 5, 120, 1, 100);
const pos = geo.attributes.position;
for (let i = 0; i < pos.count; i++) {
  const wave = Math.sin(pos.getX(i) * 1.7) * Math.cos(pos.getZ(i) * 1.4);
  if (pos.getY(i) > 0) pos.setY(i, 0.4 + wave * 0.35);
}
geo.computeVertexNormals();
const matte = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
const ground = new THREE.Mesh(geo, matte('#8fc3cc'));
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 16), matte('#e8590c'));
ground.castShadow = ground.receiveShadow = ball.castShadow = true;
scene.add(ground, ball);
const ring = document.createElement('div');
ring.style.cssText = 'position:fixed;width:44px;height:44px;margin:-25px;'
  + 'border:3px solid #16242c;border-radius:50%';
document.body.appendChild(ring);

function toNdc(e) {
  const x = e.clientX / window.innerWidth * 2 - 1;
  let y = 0;
  y = 0;   // 画面の縦の位置（e.clientY）から求める式に書き換える
  return new THREE.Vector2(x, y);
}

const raycaster = new THREE.Raycaster();
function choose(e) {
  ring.style.left = e.clientX + 'px';
  ring.style.top = e.clientY + 'px';
  raycaster.setFromCamera(toNdc(e), camera);
  const hit = raycaster.intersectObject(ground)[0];
  if (hit) ball.position.copy(hit.point).y += 0.12;
  renderer.render(scene, camera);
}
window.addEventListener('click', choose);
choose({ clientX: window.innerWidth * 0.42, clientY: window.innerHeight * 0.68 });`}
          answer={`y = -(e.clientY / window.innerHeight) * 2 + 1;`}
          keywords={["-(e.clientY / window.innerHeight)", "* 2 + 1"]}
          hints={[
            "e.clientYをwindow.innerHeightで割ると、上の端が0、下の端が1の割合になります。上を大きい値にしたいので、この割合の符号を反転します",
            "符号を反転した割合は、上の端が0、下の端が-1です。2倍して1を足すと、上の端が1、下の端が-1になります",
          ]}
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
          explanation="表示上の高さは、高さの強調の倍率で変わります。交点からは格子の番号だけを求め、水深は元のデータから読むと、表示の倍率に左右されません。"
        />
      </div>
    </PageLayout>
  );
}
