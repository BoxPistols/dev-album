import { useState } from "react";
import { Link } from "wouter";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import Quiz from "@/components/Quiz";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import CodeFold from "@/features/threejs/CodeFold";
import { Toggle } from "@/features/threejs/Demo";
import { excerpt } from "@/features/threejs/excerpt";
import SeabedViewer from "./SeabedViewer";
import viewerCode from "./SeabedViewer.tsx?raw";
import harborCode from "./harbor.ts?raw";
import hookCode from "./useSeabedScene.ts?raw";

/** 記録に残す行の数。消して戻す1往復が、まとめて見える数にする */
const LOG_LINES = 5;

const SOURCES = [
  { title: "useSeabedScene.ts", summary: "useSeabedScene.ts：Reactと3Dの境目", code: hookCode },
  { title: "SeabedViewer.tsx", summary: "SeabedViewer.tsx：枠・ボタン・計測値の表示", code: viewerCode },
  { title: "harbor.ts", summary: "harbor.ts：3Dのクラスと、港の模型", code: harborCode },
];

export default function DatavizReactPage() {
  const [exag, setExag] = useState(6);
  const [water, setWater] = useState(true);
  const [releaseOld, setReleaseOld] = useState(true);
  const [mounted, setMounted] = useState(true);
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);
  const addLog = (message: string) => {
    const time = new Date().toLocaleTimeString("ja-JP");
    setLog((lines) => [{ id: (lines[0]?.id ?? 0) + 1, text: `${time}　${message}` }, ...lines].slice(0, LOG_LINES));
  };

  return (
    <PageLayout>
      <h1 className="mb-6">ReactとThree.jsの分担</h1>

      <WhyNowBox tags={["useRef", "useEffect", "作成と破棄", "Strict Mode", "R3F"]}>
        <p>
          業務の画面では、3Dの横にフォームや一覧が並び、Reactの状態と3Dの表示を連動させます。どちらが何を持つかを決めておかないと、操作のたびに3Dを作り直して重くなったり、GPUのメモリが解放されずに増え続けたりします。
        </p>
        <p>
          このページの港の模型は、プレビューの枠（iframe）を使わず、ページのReactの中に直接描いています。動いているコードをそのまま読みながら、作成・値の受け渡し・破棄を、自分の操作で起こして確かめます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">持ち物を分ける</h2>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="持ち主ごとの、持つものと変わったときの動き">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">持ち主</th><th className="p-2 text-left">持つもの</th><th className="p-2 text-left">変わったときの動き</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">React（状態）</td><td className="p-2">選んだ値・表示の設定・入力中の値</td><td className="p-2">画面を描き直す</td></tr>
            <tr className="border-t border-border"><td className="p-2">3Dのクラス</td><td className="p-2">レンダラー・シーン・カメラ・描画ループ・形と材質</td><td className="p-2">必要な所だけ作り直すか、値を差し替える</td></tr>
            <tr className="border-t border-border"><td className="p-2">シェーダー</td><td className="p-2">画素ごとの色の計算</td><td className="p-2">uniformの値を受け取る</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3Dの物は、Reactの状態（<code>useState</code>）に入れません。3Dでは、カメラの位置や材質の色を、物の中身を書き換えて動かします。
        Reactは、同じ物が渡されると「変わっていない」と判断するので、中身だけを書き換えても画面は変わりません。かといって毎回新しい物を渡すと、1秒に何十回も、画面の描き直しが走ります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        そこで、3Dの側は1つのクラスにまとめ、<code>useRef</code>で持ちます。refは、書き換えても画面を描き直さない入れ物です。
        Reactから呼ぶのは、作る（<code>constructor</code>）・値を渡す（<code>update</code>）・捨てる（<code>dispose</code>）の3つだけにします。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">作成と破棄、値の受け渡し</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        Reactと3Dの境目は、<code>useSeabedScene</code>というhookにまとめています。中にある<code>useEffect</code>は2つです。
        1つ目は、画面に出たときに作り、消えるときに捨てます。
      </p>
      <CodeBlock language="tsx" title="1つ目のuseEffect：作成と破棄" code={excerpt(hookCode, "// 1. 画面に出たら作り", "}, [holderRef]);")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>SeabedScene</code>が3Dのクラス、<code>holderRef</code>が3Dを入れる枠の<code>div</code>です。クラスは枠の中に自分の<code>canvas</code>を作って描き始めます。
        <code>onEvent</code>は下のデモの記録に1行足す関数、<code>onError</code>は代わりの表示に切り替える関数です。
        <code>forgotten</code>は、片付けの後にもGPUに残っていた形の数で、漏れが無ければ0になります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        依存の配列に入れるのは<code>holderRef</code>だけです。設定の値を入れると、スライダーを1段動かすたびに破棄と作成が走り、レンダラーから作り直しになります。設定は、2つ目の<code>useEffect</code>で渡します。
      </p>
      <CodeBlock language="tsx" title="2つ目のuseEffect：値の受け渡し" code={excerpt(hookCode, "// 2. 値だけを渡す", "}, [options]);")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>options</code>は、画面が描き直されるたびに新しい物として渡ってきます。そのため、値が同じでもこの処理は走ります。何が変わったかは、クラスの<code>update</code>が前の値と比べて決めます。
      </p>
      <CodeBlock language="ts" title="SeabedSceneのupdate：変わった所だけを反映する" code={excerpt(harborCode, "/** 設定を受け取る。", "  }")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>changed</code>は、変わった設定の名前です。1つも無ければ、何もせずに戻ります。海底の形が変わるのは、格子の細かさ（<code>resolution</code>）と高さの強調（<code>exag</code>）だけです。このときは<code>buildShapes</code>で形を作り直します。
        <code>depth</code>は格子の目ごとの水深で、細かさが変わったときだけ<code>sampleDepth</code>で読み直します。水や影の切り替えは、<code>applyLook</code>が、表示の有無と影の撮り方の値を書き換えるだけで済みます。
        <code>pixelRatio</code>は画素の密度（CSSの1pxを、縦横それぞれ何画素で描くか）で、変わったら<code>resize</code>がレンダラーの大きさを合わせ直します。
      </p>
      <InfoBox type="info" title="3Dの側から呼び返す関数は、useEffectEventで包む">
        <p>
          <code>onStats</code>や<code>onLost</code>は、計測値やエラーを3Dの側から知らせてもらう関数です。親の画面が描き直されるたびに新しい関数になるので、依存に入れると、そのたびに3Dを作り直します。
          <code>useEffectEvent</code>で包むと、依存に入れなくても、呼んだ時点の最新の関数が動きます。
          React 19.2で加わったhookです。それより前では、最新の関数をrefに写しておき、refから呼びます。写す処理は、作成より前に書いた別の<code>useEffect</code>に置きます。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">動かして確かめる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        下の3Dは、上のhookとクラスで描いています。操作すると、作成・値の受け渡し・破棄のどれが起きたかが記録に出ます。模型の作り方は、前のページまでと同じ考え方です。切り口は<Link href="/threejs/dataviz/grid-terrain" className="text-primary underline">格子データから地形を作る</Link>、環境光と影は<Link href="/threejs/dataviz/shading" className="text-primary underline">陰影と影で起伏を読ませる</Link>、水は<Link href="/threejs/dataviz/underwater" className="text-primary underline">水面と水中の表現</Link>で説明しています。
      </p>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-3 mb-3">
        <div className="space-y-3 p-4 bg-card border border-border rounded-lg">
          <ParameterSlider label="高さの強調" value={exag} min={1} max={16} step={1} unit="倍" onChange={setExag} />
          <div className="flex flex-wrap gap-2">
            <Toggle label="水" value={water} onChange={setWater} />
            <Toggle label="古い形を捨てる" value={releaseOld} onChange={setReleaseOld} />
            <Toggle label="表示する" value={mounted} onChange={setMounted} />
          </div>
        </div>
        <div role="log" aria-label="作成・値の受け渡し・破棄の記録" className="min-h-36 p-3 bg-card border border-border rounded-lg text-xs">
          <p className="text-muted-foreground mb-1">記録（上が新しい）</p>
          <ol className="space-y-1 tabular-nums">
            {log.map(({ id, text }) => <li key={id}>{text}</li>)}
          </ol>
        </div>
      </div>
      {mounted ? (
        <SeabedViewer
          title="架空の港の模型"
          options={{ resolution: 256, exag, water, shadows: "once", pixelRatio: "device", releaseOld }}
          onEvent={addLog}
        />
      ) : (
        <p className="grid place-items-center rounded-lg border border-dashed border-border text-sm text-muted-foreground" style={{ height: "min(420px, 76vw)" }}>
          表示を消しています
        </p>
      )}
      <div className="mt-2 mb-6">
        <p className="text-sm text-muted-foreground">このデモの全コード</p>
        {SOURCES.map((source) => <CodeFold key={source.title} language="tsx" {...source} />)}
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「高さの強調」を動かすと「形を作り直した」、「水」を切り替えると「形はそのまま」と記録されます。どちらの操作でも「作成」は増えません。「表示する」を切ると、部品が画面から外れて「破棄」が、戻すと「作成」が記録されます。何度繰り返しても、3Dの下の「GPU上の形」と「GPU上の画像」は、同じ数に戻ります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        次に、「古い形を捨てる」を切ってから「高さの強調」を動かします。形を作り直すたびに、「GPU上の形」が3つずつ増えます。海底・切り口・水の3つについて、使わなくなった形がGPUに残るためです。違いは、次の<code>if</code>の1行だけです。
      </p>
      <CodeBlock language="ts" title="buildShapesの一部：形を差し替える" code={excerpt(harborCode, "const swap = (mesh", "swap(water, waterShape")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        256×256の格子では、海底の形1つが約3.9MBあります。高さの強調を1倍から16倍まで1つずつ上げると、海底だけで約59MBがGPUに残ります。「古い形を捨てる」をオンに戻しても、増えた分は減りません。古い形を指す変数がもう無く、<code>dispose</code>を呼べないためです。この状態で「表示する」を切ると、捨て忘れた形の数が、破棄の記録に出ます。
      </p>

      <InfoBox type="warning" title="仕様では「画面に出た後に1回」、開発中は2回走る">
        <p>
          依存が変わらないかぎり、<code>useEffect</code>は画面に出た後に1回走ります。ただし、アプリを<code>&lt;StrictMode&gt;</code>で包むと、開発中は「作成→破棄→作成」の順に2回走ります。片付けの漏れを見つけるための動きで、本番のビルドでは1回です。作成と破棄を必ず対にしておけば、2回走っても困りません。上のデモで表示を消して戻す操作は、この動きを手で起こしたものです。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">破棄で片付けるもの</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        JavaScriptの物は、使われなくなるとガベージコレクション（使い終わったメモリの自動の回収）で消えます。
        GPUに送った頂点は、この回収では消えず、<code>dispose()</code>を呼ぶまで残ります。レンダラーが、次に描くときのために持ち続けるからです。画像は、回収と一緒に消えることもありますが、いつ消えるかは決められません。どちらも、使い終わった所で<code>dispose()</code>を呼びます。
      </p>
      <CodeBlock language="ts" title="SeabedSceneのdispose：作った物をすべて片付ける" code={excerpt(harborCode, "/** 使い終わったら呼ぶ。", "  }")} />
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="破棄で片付けるもの">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">片付けるもの</th><th className="p-2 text-left">このクラスでの呼び方</th><th className="p-2 text-left">忘れたとき</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">描画ループ</td><td className="p-2"><code>setAnimationLoop(null)</code></td><td className="p-2">消えたcanvasに描き続ける</td></tr>
            <tr className="border-t border-border"><td className="p-2">監視とイベント</td><td className="p-2"><code>disconnect()</code>・<code>abort()</code>・<code>controls.dispose()</code></td><td className="p-2">消えた画面の処理が呼ばれ続ける</td></tr>
            <tr className="border-t border-border"><td className="p-2">形・材質・画像</td><td className="p-2"><code>scene.traverse(disposeObject)</code></td><td className="p-2">作り直すたびに、GPUのメモリが増える</td></tr>
            <tr className="border-t border-border"><td className="p-2">影と環境光の画像</td><td className="p-2"><code>sun.dispose()</code>・<code>room.dispose()</code></td><td className="p-2">形と材質を捨てても、画像だけが残る</td></tr>
            <tr className="border-t border-border"><td className="p-2">レンダラーとコンテキスト</td><td className="p-2"><code>renderer.dispose()</code>・<code>forceContextLoss()</code></td><td className="p-2">先に開いていた、別の3Dが止まることがある</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>observers</code>は、枠の大きさと、画面の中に見えているかの監視です。<code>listeners</code>は<code>AbortController</code>で、イベントを登録するときに<code>signal</code>を渡しておくと、<code>abort()</code>の1回でまとめて外れます。
        <code>disposeObject</code>は、物が持つ形・材質・材質の画像を捨てる関数です。<code>traverse</code>が、シーンの中の物を1つずつ渡します。
      </p>
      <CodeBlock language="ts" title="1つの物が持つ、形・材質・画像を捨てる" code={excerpt(harborCode, "function disposeObject", "if (object instanceof THREE.InstancedMesh)") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この関数で見つからない画像が2つあります。影の画像は太陽の光（<code>sun</code>）が、環境光の画像は描いた先（<code>room</code>）が持っているので、それぞれ別に捨てます。
        このクラスでは使っていませんが、<code>ShaderMaterial</code>の<code>uniforms</code>に入れた画像も、材質の直下には無いので見つかりません。<code>uniforms</code>の中も調べて捨てます。
      </p>

      <h3 className="text-xl font-bold mt-8 mb-3">WebGLのコンテキストも手放す</h3>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        コンテキストは、<code>canvas</code>1枚ごとにブラウザーが用意する、GPUとのやり取りの状態です。<code>renderer.dispose()</code>の後も、ガベージコレクションが走るまで残ります。ブラウザーは、同時に持てる数に上限を置いています。Chromiumで、手放さずに作成と破棄を24回続けると、先に開いていた別の3Dのコンテキストが失われました。
        <code>forceContextLoss()</code>で手放すと、同じ回数でも失われません。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>canvas</code>をJSXに書かず、クラスの中で作っているのも、このためです。1枚の<code>canvas</code>が持つWebGLのコンテキストは1つだけです。手放した後に同じ<code>canvas</code>で作り直すと、失われたコンテキストが返り、レンダラーの作成がエラーになります。
        Strict Modeの2回目の作成では、Reactが同じ要素を使い回すので、JSXに書いた<code>canvas</code>だとこのエラーに当たります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">プレビューのコードを、自分のアプリへ移す</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        ほかのページのデモは、iframeの中でThree.js r160を読み込んで動かしています。自分のアプリでは、このページのようにnpmの<code>three</code>を使います。部品の考え方は同じで、次の所が変わります。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="プレビューとnpmのthreeの違い">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">項目</th><th className="p-2 text-left">プレビュー（r160）</th><th className="p-2 text-left">このページ（npmの0.188）</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">読み込み</td><td className="p-2">グローバルの<code>THREE</code></td><td className="p-2"><code>import * as THREE from "three"</code></td></tr>
            <tr className="border-t border-border"><td className="p-2">視点の操作</td><td className="p-2">土台のコードに自分で書く</td><td className="p-2"><code>three/addons</code>の<code>OrbitControls</code></td></tr>
            <tr className="border-t border-border"><td className="p-2">環境光の部屋</td><td className="p-2">球と窓を自分で置く</td><td className="p-2"><code>three/addons</code>の<code>RoomEnvironment</code></td></tr>
            <tr className="border-t border-border"><td className="p-2">やわらかい影</td><td className="p-2"><code>PCFSoftShadowMap</code>を選ぶ</td><td className="p-2">初期値のまま（r182から、<code>PCFShadowMap</code>がやわらかい影になった）</td></tr>
            <tr className="border-t border-border"><td className="p-2">2枚の画像へ一度に描く（海に潜るデモの波）</td><td className="p-2"><code>WebGLMultipleRenderTargets</code>で作り、<code>texture[0]</code>で読む</td><td className="p-2"><code>WebGLRenderTarget</code>を<code>{"{ count: 2 }"}</code>付きで作り、<code>textures[0]</code>で読む（前のクラスはr162で非推奨になり、r172で削除された）</td></tr>
            <tr className="border-t border-border"><td className="p-2">影の画像を、自分のシェーダーで読む（影のデモ）</td><td className="p-2"><code>shadow.map.texture</code>から、<code>unpackRGBAToDepth</code>で深さを取り出す</td><td className="p-2">深さは<code>shadow.map.depthTexture</code>に入る。<code>texture</code>を読むままだと、貼った画像の明暗が逆になる</td></tr>
          </tbody>
        </table>
      </div>

      <h2 className="text-2xl font-bold mt-10 mb-4">React Three Fiberとどう使い分けるか</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <Link href="/threejs/practical/r3f-basics" className="text-primary underline">React Three Fiber（R3F）</Link>は、3Dの物をJSXで書きます。画面から外れた物の<code>dispose()</code>も自動で呼ぶので、このページの片付けの多くを書かずに済みます。ただし、自分で作った物を<code>&lt;primitive&gt;</code>で渡したときは、片付けも自分で行います。向いている場面は、次のように分かれます。
      </p>
      <div className="overflow-x-auto mb-6" tabIndex={0} role="region" aria-label="場面ごとの、向いている書き方">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">場面</th><th className="p-2 text-left">向いている書き方</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">物の数が少なく、UIと細かく連動する（製品の紹介・ポートフォリオ）</td><td className="p-2">R3F（JSXで宣言的に書けて短い）</td></tr>
            <tr className="border-t border-border"><td className="p-2">大きなデータを1つの形にまとめ、描画の負荷を細かく管理する（地形・点群）</td><td className="p-2">素のThree.jsをクラスにまとめる（いつ何を作り直すかを自分で決められる）</td></tr>
            <tr className="border-t border-border"><td className="p-2">既存の素のThree.jsのコードをReactの画面に載せる</td><td className="p-2">クラスにまとめて、このページのhookで包む</td></tr>
          </tbody>
        </table>
      </div>

      <div className="mt-8">
        <Quiz
          question="スライダーで高さの強調を変えるたびに、レンダラーごと作り直されていました。直し方として合うものはどれでしょうか？"
          options={[
            { label: "作成のuseEffectの依存配列に、高さの強調の値を入れる" },
            { label: "作成のuseEffectの依存から設定の値を外し、別のuseEffectでupdateに値だけを渡す", correct: true },
            { label: "レンダラーをuseStateに入れておく" },
          ]}
          explanation="作成のuseEffectの依存に値を入れると、値が変わるたびに破棄と作成が走ります。作成は画面に出たときだけにし、値の受け渡しは別のuseEffectで行います。レンダラーを状態に入れても、作り直しは防げません。"
        />
      </div>
    </PageLayout>
  );
}
