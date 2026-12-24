import { useState } from "react";
import { Link } from "wouter";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import CodePreview from "@/components/CodePreview";
import CodingChallenge from "@/components/CodingChallenge";
import Quiz from "@/components/Quiz";
import Demo, { Toggle } from "@/features/threejs/Demo";
import { excerpt } from "@/features/threejs/excerpt";
import { SAMPLES, assembly, basicsDemo } from "@/features/threejs/lighthouse";

const DEMO = basicsDemo("pickParts");
const ASSEMBLY = assembly("pickParts");

export default function InteractionPage() {
  const [shapes, setShapes] = useState(false);

  return (
    <PageLayout>
      <h1 className="mb-6">インタラクション</h1>

      <WhyNowBox tags={["Raycaster", "getBoundingClientRect", "pointermove", "キーボード操作"]}>
        <p>
          画面の上の1点は、3Dの場面では、奥へまっすぐ伸びる1本の線にあたります。触れた物を知るには、その線が最初にぶつかる物を探します。
        </p>
        <p>
          このページでは、マウスや指の位置から物を見つける方法を学び、灯台の部品を選ぶと説明が出る画面を作ります。同じことを、キーボードでも行えるようにします。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">画面の位置から、触れた物を見つける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        画面の1点を通って奥へ伸びる線が、どの物に当たるか。それを調べる道具が、<code>Raycaster</code>です。レイ（ray）は光線という意味ですが、物を照らす光ではなく、カメラから伸ばす、調べるための線です。カメラの位置・向き・画角と、画面の上の1点が決まれば、光線は1本に決まります。
      </p>
      <CodePreview language="javascript" layout="vertical" title="触れた浮きの色と大きさを変える" code={SAMPLES.pick} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        浮きに触れると、黄色になって少し大きくなります。指で使う端末では、浮きを押してください。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        関数<code>pick</code>の1から4の番号が、調べる順番です。枠の中の割合を求め、-1から1の座標に直し、光線を伸ばして、当たった物を受け取ります。最後に、いちばん手前の浮きの見た目を変えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>setFromCamera</code>に渡すのは、枠の中央を(0, 0)、右上の隅を(1, 1)、左下の隅を(-1, -1)とした座標です。画面の縦の位置は下へ行くほど増えるので、縦だけ向きを反対にします。<code>across * 2 - 1</code>を<code>across * 2</code>に変えると、枠の左端が0になり、左端を指したときに、真ん中の浮きが反応します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>intersectObjects</code>は、当たった物を近い順に並べて返します。先頭が、いちばん手前の物です。調べるのは渡した配列の中だけなので、<code>buoys</code>に入れていない床は反応しません。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">canvasの左上を引いてから、割合にする</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        割合を<code>event.clientX / window.innerWidth</code>で求めるコードをよく見かけます。これが合うのは、canvasが画面いっぱいのときだけです。<code>clientX</code>は、ブラウザの表示領域の左端から測った位置です。canvasがページの途中にあると、割合が変わり、指した所と違う場所に当たります。
      </p>
      <CodeBlock
        language="js"
        title="canvasの中央を指したときの計算"
        code={`// 幅1200の画面の、左から500の所に、幅600のcanvasがある。中央のclientXは800
(800 - 500) / 600 * 2 - 1;      // 0。中央に当たる
800 / 1200 * 2 - 1;             // 約0.33。中央から右へ、100pxずれた所に当たる`}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>getBoundingClientRect()</code>は、表示領域の左上から測ったcanvasの位置と、いま表示されている大きさを返します。ページをスクロールすると値が変わるので、最初に1回だけ調べて取っておかず、使うたびに呼びます。上の短いコードは枠いっぱいに描いているので、どちらで求めても同じ結果です。違いは、このページの課題で確かめられます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">灯台の部品を選ぶ</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        部品に触れると名前が出て、押すと説明が出ます。もう一度押すか、Escキーを押すと元に戻ります。並んだボタンからも選べます。最初は、塔を選んだ状態です。
      </p>
      <Demo
        title="部品に触れると名前が、選ぶと説明が出る"
        code={DEMO}
        height={460}
        params={{ shapes }}
        controls={<Toggle label="当たりを調べる形を見せる" value={shapes} onChange={setShapes} />}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「当たりを調べる形を見せる」をオンにすると、灯台を包む単純な形が見えます。光線を当てているのは、部品ごとに1つ置いたこの形です。<code>Raycaster</code>は、光線の近くにある物の三角形を1枚ずつ調べます。灯台の三角形は4万枚を超えますが、包む形は合わせて約600枚です。調べる数が減るうえに、手すりの細い柱のすき間を指しても、部品を選べます。
      </p>
      <CodeBlock
        language="js"
        title="部品ごとに、描かない形を1つ置く"
        code={excerpt(ASSEMBLY, "const [low, high] = part.y", "shape.userData.part = part;")}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>part.y</code>は部品の下と上の高さ、<code>part.r</code>は下と上の半径です。この4つの数から円柱を作り、扉だけは箱にしています。<code>visible = false</code>の物は描かれませんが、光線は当たります。隠した物に反応してほしくないときは、渡す配列から外します。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>userData</code>は、物に好きな値を持たせる所です。部品の情報を入れておくと、当たった形から名前と説明が分かります。
      </p>
      <CodeBlock
        language="js"
        title="画面の位置から、部品を求める"
        code={excerpt(ASSEMBLY, "function partAt(", "return hit ?") + "\n}"}
      />
      <InfoBox type="info" title="調べる物を絞り込む">
        <ul className="list-disc list-inside space-y-1">
          <li>
            <code>intersectObjects(list, false)</code>と書くと、子の物は調べません。既定は<code>true</code>で、入れ物（Group）を渡すと、中の物が当たりとして返ります
          </li>
          <li>
            <code>object.layers.enable(1)</code>で物に番号を付け、<code>raycaster.layers.set(1)</code>とすると、その番号を付けた物だけを調べます
          </li>
          <li>
            同じ形をまとめて描く<code>InstancedMesh</code>では、何番目の物に当たったかが<code>hit.instanceId</code>に入ります
          </li>
        </ul>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">押したのか、視点を回したのかを見分ける</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この枠では、ドラッグすると視点が回ります。マウスの<code>click</code>は、押したまま動かして離したときにも届きます。そのまま「選んだ」と数えると、見回すたびに説明が変わってしまいます。そこで、押した位置を覚えておき、離した位置との間が6px以内のときだけ、選んだと数えます。
      </p>
      <CodeBlock
        language="js"
        title="押した所と、離した所を比べる"
        code={excerpt(ASSEMBLY, "let press = null;", "choose(partAt(e)") + "\n});"}
      />

      <h2 className="text-2xl font-bold mt-10 mb-4">調べるのは、1枚に1回にまとめる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>Raycaster</code>が調べるのは、<code>intersectObjects</code>を呼んだときだけです。最初の短いコードは、<code>pointermove</code>が届くたびに呼んでいます。ただ、描き直すまでに何回届くかは、仕様では決まっておらず、ブラウザに任されています。画面に出るのは最後の1回の結果だけなので、届いたときは位置を覚えるだけにして、描く直前に1回だけ調べます。
      </p>
      <CodeBlock
        language="js"
        title="位置を覚えておき、描く直前に調べる"
        code={excerpt(ASSEMBLY, "let last = null;", "// 次に動くまでは") + "\n});"}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>onFrame</code>は、デモの土台のコードが、1枚描くたびに呼ぶ関数の一覧です。自分のコードでは、<code>requestAnimationFrame</code>で呼ばれる関数の中で、描く前に調べます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">マウスが無くても使えるようにする</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        指で使う端末には、押さずに重ねるだけの操作（hover）がありません。そこで、重ねたときに出る名前を、押したときの説明にも入れておきます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        canvasの中の物は、Tabキーで選べません。ブラウザから見ると、canvasは1枚の絵だからです。そこで、部品のボタンをHTMLで並べ、3Dの中で選んだときと同じ関数<code>choose</code>を呼びます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        説明の段落には<code>aria-live="polite"</code>を付けてあり、中の文が変わると、読み上げソフトが新しい説明を読みます。段落ごと消して出し直すと、読まれないことがあります。そこで、何も選んでいない間は、中身だけを空にして、透明なまま残しています。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        選んだことは、色や明るさだけで伝えないようにします。このデモでは、選んだ部品のほかを暗くしたうえで、名前と説明を文字で出しています。
      </p>

      <InfoBox type="info" title="React Three Fiberで書くとき">
        <p>
          React Three Fiberでは、<code>{"<mesh onClick={choose}>"}</code>のように、物に直接書けます。光線の計算は、内側で<code>Raycaster</code>が行います。近い物から順に、奥の物にも知らせが届くので、手前だけで受けたいときは<code>event.stopPropagation()</code>を呼びます。止まるのは奥への知らせだけで、当たりを調べる計算は減りません。書き方は<Link href="/threejs/practical/r3f-basics" className="text-primary underline underline-offset-2">React Three Fiber入門</Link>で扱います。
        </p>
      </InfoBox>

      <CodingChallenge
        title="当たる場所のずれを直す"
        description="見出しと目次のあるページに、canvasを埋め込みました。白い輪は真ん中の浮きを指しているのに、当たった場所に立つ旗は、輪の外に出ています。枠の位置と大きさをcanvasから求めるように直して、輪の中に旗を立ててください。"
        preview
        edits={["const frame = page;"]}
        initialCode={`// 準備：見出しと目次のあるページに、canvasを埋め込む
document.body.style.cssText = 'margin: 0; background: #f4f6f6; color: #2b3236';
document.body.insertAdjacentHTML('beforeend',
  '<h1 style="margin: 18px 16px 34px; font: 700 18px system-ui">港の浮き</h1>' +
  '<nav style="margin-left: 16px; font: 14px/2 system-ui">航路<br>灯台<br>浮き</nav>' +
  '<div id="box" style="position: absolute; inset: 92px 14px 14px 128px"></div>' +
  '<b id="ring" style="position: absolute; padding: 14px; margin: -17px; border-radius: 50%;' +
  'border: 3px solid #fff; outline: 2px solid #1c2a30; pointer-events: none"></b>');
const box = document.getElementById('box');
const ring = document.getElementById('ring');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc9d9df);
scene.fog = new THREE.Fog(0xc9d9df, 7, 22);
const camera = new THREE.PerspectiveCamera(38, box.clientWidth / box.clientHeight, 0.1, 100);
camera.position.set(0.6, 3, 7.4).multiplyScalar(Math.max(1, 0.75 / camera.aspect));
camera.lookAt(0, 0.4, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(box.clientWidth, box.clientHeight);
renderer.shadowMap.enabled = true;
const canvas = renderer.domElement;
box.append(canvas);
scene.add(new THREE.HemisphereLight(0xeaf4fa, 0x4f7f88, 2.4));
const sun = new THREE.DirectionalLight(0xfff0dc, 3);
sun.position.set(-3, 5, 3);
sun.castShadow = true;
scene.add(sun);

// 部品を1つ作って、親に付ける
function add(parent, geometry, options, x = 0, y = 0) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.42, ...options });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, 0);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
// 海、3つの浮き、旗
const water = new THREE.PlaneGeometry(40, 40, 110, 110).rotateX(-Math.PI / 2);
const wave = water.attributes.position;
for (let i = 0; i < wave.count; i++) {
  const x = wave.getX(i), z = wave.getZ(i);
  wave.setY(i, 0.07 * Math.sin(1.9 * x + z) + 0.05 * Math.sin(3.7 * z - 2.3 * x));
}
const sea = add(scene, water, { color: 0x2a7f8c, flatShading: true });
const outline = new THREE.Path().moveTo(0, -0.2).lineTo(0.38, -0.2);
outline.quadraticCurveTo(0.46, -0.2, 0.46, -0.1).lineTo(0.46, 0.24);
outline.quadraticCurveTo(0.46, 0.34, 0.39, 0.42).lineTo(0.1, 1);
outline.quadraticCurveTo(0.04, 1.1, 0, 1.1);
const shape = new THREE.LatheGeometry(outline.getPoints(12), 64);
const buoys = [-1.25, 0, 1.25].map((x) => add(scene, shape, {}, x));
const flag = new THREE.Group();
scene.add(flag);
add(flag, new THREE.CylinderGeometry(0.03, 0.03, 1.5, 12), { color: 0xf7f3ea }, 0, 0.75);
add(flag, new THREE.BoxGeometry(0.56, 0.34, 0.03), { color: 0xf0b93c }, 0.29, 1.32);
renderer.render(scene, camera);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const page = { left: 0, top: 0, width: innerWidth, height: innerHeight };   // ページ全体
function pick({ clientX, clientY }) {
  const frame = page; // ここを書き換える
  pointer.x = (clientX - frame.left) / frame.width * 2 - 1;
  pointer.y = 1 - (clientY - frame.top) / frame.height * 2;
  raycaster.setFromCamera(pointer, camera);
  const [hit] = raycaster.intersectObjects([sea, ...buoys]);
  if (hit) flag.position.copy(hit.point);      // 当たった場所に、旗を立てる
  for (const buoy of buoys) buoy.material.color.set(hit?.object === buoy ? 0xd8892b : 0xb02a20);
  renderer.render(scene, camera);
}
// まず、白い輪の位置で調べる。その後は、マウスや指が動くたびに調べる
const clientX = box.offsetLeft + box.clientWidth * 0.5;
const clientY = box.offsetTop + box.clientHeight * 0.52;
Object.assign(ring.style, { left: clientX + 'px', top: clientY + 'px' });
pick({ clientX, clientY });
canvas.addEventListener('pointermove', pick);
canvas.addEventListener('pointerdown', pick);`}
        answer={`const frame = canvas.getBoundingClientRect();`}
        keywords={["getBoundingClientRect()"]}
        hints={["canvas.getBoundingClientRect()が、canvasの左上の位置と大きさを返します。left・top・width・heightを持つので、下の行はそのまま使えます"]}
      />

      <Quiz
        question="canvasの右下の隅を指しました。setFromCameraに渡す座標はどれですか？"
        options={[
          { label: "(1, 1)" },
          { label: "(1, -1)", correct: true },
          { label: "(-1, 1)" },
          { label: "(0, 0)" },
        ]}
        explanation="中央が(0, 0)で、右端が1、下端が-1です。画面の縦の位置は下へ行くほど増えるので、縦だけ向きを反対にして渡します。"
      />

      <InfoBox type="success" title="まとめ">
        <ul className="list-disc list-inside space-y-1">
          <li>枠の中の割合を-1から1の座標に直し、カメラから光線を伸ばして、いちばん手前の物を使う</li>
          <li>位置と大きさは、使うたびに<code>getBoundingClientRect()</code>で求める</li>
          <li>細かい形の代わりに、描かない単純な形を調べる</li>
          <li>押した所と離した所が近いときだけ、選んだと数える</li>
          <li>同じことをHTMLのボタンでも行えるようにし、選んだ物は名前でも伝える</li>
        </ul>
      </InfoBox>
    </PageLayout>
  );
}
