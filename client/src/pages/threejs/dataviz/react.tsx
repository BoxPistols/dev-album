import { useCallback, useState } from "react";
import { Link } from "wouter";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import Quiz from "@/components/Quiz";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import SeabedViewer from "./SeabedViewer";
import { Toggle } from "@/features/threejs/Demo";

export default function DatavizReactPage() {
  const [exag, setExag] = useState(6);
  const [wireframe, setWireframe] = useState(false);
  const [mounted, setMounted] = useState(true);
  const [log, setLog] = useState<string[]>([]);
  const onEvent = useCallback((m: string) => setLog((l) => [`${new Date().toLocaleTimeString("ja-JP")}　${m}`, ...l].slice(0, 8)), []);

  const viewer = <SeabedViewer options={{ resolution: 96, exag, shadows: false, wireframe }} onEvent={onEvent} height={300} />;

  return (
    <PageLayout>
      <h1 className="mb-6">ReactとThree.jsの分担</h1>

      <WhyNowBox tags={["useRef", "useEffect", "作成と破棄", "Strict Mode", "R3F"]}>
        <p>
          業務の画面では、3Dの横にフォームや一覧が並び、Reactの状態と3Dの表示を連動させます。
          どちらが何を持つかを決めておかないと、操作のたびに3Dを作り直して重くなったり、GPUのメモリが解放されずに増え続けたりします。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mb-4">持ち物を分ける</h2>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">持ち主</th><th className="p-2 text-left">持つもの</th><th className="p-2 text-left">変わったときの動き</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">React（状態）</td><td className="p-2">選んだ区画・表示の設定・入力中の値</td><td className="p-2">画面を描き直す</td></tr>
            <tr className="border-t border-border"><td className="p-2">3Dのクラス</td><td className="p-2">レンダラー・シーン・カメラ・描画ループ・形と材質</td><td className="p-2">必要な所だけ作り直すか、値を差し替える</td></tr>
            <tr className="border-t border-border"><td className="p-2">シェーダー</td><td className="p-2">画素ごとの色の計算</td><td className="p-2">uniformの値を受け取る</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        3Dの物はReactの状態（<code>useState</code>）に入れません。状態に入れると、値を変えるたびに画面の描き直しが走り、比較のための複製も起きるためです。
        3Dの側はクラスにまとめて<code>useRef</code>で1つだけ持ち、Reactからは「作る・値を渡す・捨てる」の3つだけを呼びます。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">作成と破棄、値の受け渡し</h2>
      <CodeBlock language="tsx" title="useSeabedScene：Reactと3Dの境目（実際のコードから、記録とエラー処理を省いた要点）" code={`export function useSeabedScene(canvasRef, options) {
  const sceneRef = useRef<SeabedScene | null>(null);
  const latest = useRef(options);
  latest.current = options;              // 最新の値をrefに写す

  // 1. 画面に出たら作り、消えるときに捨てる（依存を空にして、作り直さない）
  useEffect(() => {
    const scene = new SeabedScene(canvasRef.current!, latest.current);
    sceneRef.current = scene;
    return () => { scene.dispose(); sceneRef.current = null; };
  }, [canvasRef]);

  // 2. 設定が変わったら、作り直さずに値だけを渡す
  const { resolution, exag, shadows, wireframe } = options;
  useEffect(() => {
    sceneRef.current?.update({ resolution, exag, shadows, wireframe });
  }, [resolution, exag, shadows, wireframe]);
}`} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>update</code>の中では、頂点の数や高さが変わる値（解像度・高さの強調）のときだけ形を作り直し、
        ワイヤーフレームのような見た目の切り替えは、マテリアルの値を書き換えるだけにしています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">動かして確かめる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        下の3Dは、このページの中で上のhookを使って描いています。操作すると、右の記録に何が起きたかが出ます。
        「表示する」を切ってコンポーネントを外すと「破棄」が、戻すと「作成」が記録されます。何度繰り返しても、右上の「GPU上の形」の数は増えません。
      </p>
      <div className="space-y-3 mb-3 p-4 bg-card border border-border rounded-lg">
        <ParameterSlider label="高さの強調" value={exag} min={1} max={16} step={1} unit="倍" onChange={setExag} />
        <div className="flex flex-wrap gap-2">
          <Toggle label="ワイヤーフレーム" value={wireframe} onChange={setWireframe} />
          <Toggle label="表示する" value={mounted} onChange={setMounted} />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-3 mb-6">
        <div>{mounted ? viewer : <div className="h-[300px] rounded-lg border border-dashed border-border grid place-items-center text-sm text-muted-foreground">表示を消しています</div>}</div>
        <ol className="text-xs bg-card border border-border rounded-lg p-3 space-y-1 tabular-nums" aria-label="作成と破棄の記録">
          {log.length ? log.map((l, i) => <li key={i}>{l}</li>) : <li className="text-muted-foreground">まだ記録がありません</li>}
        </ol>
      </div>

      <InfoBox type="warning" title="仕様では「画面に出た後に1回」、開発中は2回走る">
        <p>
          <code>StrictMode</code>で包むと、開発中は<code>useEffect</code>が「作成→破棄→作成」の順に2回走ります。
          片付けの漏れを見つけるための動きで、本番のビルドでは1回です（アプリの入口で<code>&lt;StrictMode&gt;</code>に包んでいる場合）。
          2回走っても困らないよう、作成の処理と破棄の処理を必ず対にしておきます。上のデモで表示を消して戻す操作は、この2回目の実行と同じ流れを手で起こしたものです。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">破棄で片付けるもの</h2>
      <ul className="list-disc pl-6 text-muted-foreground space-y-1 mb-4">
        <li>描画ループ：<code>renderer.setAnimationLoop(null)</code>（止めないと、消えたキャンバスに描き続ける）</li>
        <li>イベントと監視：<code>removeEventListener</code>・<code>ResizeObserver.disconnect()</code></li>
        <li>GPUのメモリ：ジオメトリ・マテリアル・テクスチャの<code>dispose()</code>、最後に<code>renderer.dispose()</code></li>
      </ul>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        JavaScriptの物はガベージコレクションで消えますが、GPUに送った頂点や画像は<code>dispose()</code>を呼ぶまで残ります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">React Three Fiberとどう使い分けるか</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <Link href="/threejs/practical/r3f-basics" className="text-primary underline">React Three Fiber（R3F）</Link>は、3Dの物をJSXで書き、作成と破棄を自動で行います。
        どちらにも向き不向きがあります。
      </p>
      <div className="overflow-x-auto mb-6">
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
            { label: "作成のuseEffectの依存配列に、強調の値を入れる" },
            { label: "作成のeffectは依存を空にし、別のeffectでupdateに値だけを渡す", correct: true },
            { label: "レンダラーをuseStateに入れておく" },
          ]}
          explanation="作成のeffectの依存に値を入れると、値が変わるたびに破棄と作成が走ります。作成は1回にし、値の受け渡しは別のeffectで行います。レンダラーを状態に入れても、作り直しは防げません。"
        />
      </div>
    </PageLayout>
  );
}
