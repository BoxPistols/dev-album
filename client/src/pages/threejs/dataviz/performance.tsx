import { useRef, useState } from "react";
import { Link } from "wouter";
import { ClipboardCopy, Plus, Trash2 } from "lucide-react";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import Quiz from "@/components/Quiz";
import SeabedViewer from "./SeabedViewer";
import { Toggle } from "@/features/threejs/Demo";
import type { SeabedStats } from "./harbor";

const RESOLUTIONS = [64, 128, 256, 512] as const;

interface Row { resolution: number; shadows: boolean; fps: number; frameMs: number; calls: number; triangles: number; }

export default function DatavizPerformancePage() {
  const [resolution, setResolution] = useState<number>(128);
  const [shadows, setShadows] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [copied, setCopied] = useState(false);
  const latest = useRef<SeabedStats | null>(null);
  // 最後に届いた計測値の条件。画面の条件と一致するまで記録ボタンを押せなくする
  const [measured, setMeasured] = useState("");
  const [failed, setFailed] = useState(false);
  const ready = !failed && measured === `${resolution}-${shadows}`;

  const record = () => {
    const s = latest.current;
    if (!s) return;
    // 行の条件は、画面の選択ではなく計測値と一緒に届いた条件を使う（切り替え直後の古い数値を新しい条件で残さない）
    if (s.resolution !== resolution || s.shadows !== shadows) return;
    setRows((r) => [...r, { resolution: s.resolution, shadows: s.shadows, fps: s.fps, frameMs: s.frameMs, calls: s.calls, triangles: s.triangles }]);
  };
  const markdown = () => [
    `測定環境：${navigator.userAgent}／画面 ${window.innerWidth}×${window.innerHeight}・倍率 ${window.devicePixelRatio}`,
    "",
    "| 格子 | 影 | fps | 描画の処理(ms) | ドローコール | 三角形 |",
    "|---:|---|---:|---:|---:|---:|",
    ...rows.map((r) => `| ${r.resolution}×${r.resolution} | ${r.shadows ? "あり" : "なし"} | ${r.fps} | ${r.frameMs.toFixed(2)} | ${r.calls} | ${r.triangles} |`),
  ].join("\n");
  const copy = async () => {
    try { await navigator.clipboard.writeText(markdown()); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { setCopied(false); }
  };

  return (
    <PageLayout>
      <h1 className="mb-6">測って軽くする</h1>

      <WhyNowBox tags={["renderer.info", "fps", "ドローコール", "dispose", "LOD"]}>
        <p>
          「重い」と感じたとき、原因は頂点の数・描画の回数・画素ごとの計算・CPU側の処理のどれかです。
          数値を取らずに直すと、効かない対策に時間を使います。まず測り、どれが効いているかを確かめてから手を入れます。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mb-4">測る項目</h2>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">項目</th><th className="p-2 text-left">取り方</th><th className="p-2 text-left">増える原因</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">fps</td><td className="p-2">1秒間の描画回数を数える</td><td className="p-2">全体の重さ（下の項目の合計）</td></tr>
            <tr className="border-t border-border"><td className="p-2">描画の処理時間</td><td className="p-2"><code>render()</code>の前後で<code>performance.now()</code></td><td className="p-2">CPU側で描画の命令を組み立てる時間</td></tr>
            <tr className="border-t border-border"><td className="p-2">ドローコール</td><td className="p-2"><code>renderer.info.render.calls</code></td><td className="p-2">物の数・材質の数・影（光の側から描き直す分）</td></tr>
            <tr className="border-t border-border"><td className="p-2">三角形</td><td className="p-2"><code>renderer.info.render.triangles</code></td><td className="p-2">格子の細かさ</td></tr>
            <tr className="border-t border-border"><td className="p-2">GPU上の形</td><td className="p-2"><code>renderer.info.memory.geometries</code></td><td className="p-2">disposeの書き忘れ（増え続けるならメモリの漏れ）</td></tr>
          </tbody>
        </table>
      </div>

      <h2 className="text-2xl font-bold mt-10 mb-4">条件を変えて測る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        格子の細かさと影の有無を変え、数値が落ち着いてから「この条件で記録」を押します。記録はMarkdownの表としてコピーでき、READMEや資料にそのまま貼れます。
        比べるときは、同じ端末・同じブラウザー・同じ画面の大きさで測ります。
      </p>
      <div className="space-y-3 mb-3 p-4 bg-card border border-border rounded-lg">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground mr-2">格子</span>
          {RESOLUTIONS.map((r) => <Toggle key={r} label={`${r}×${r}`} value={resolution === r} onChange={() => setResolution(r)} />)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Toggle label="影" value={shadows} onChange={setShadows} />
          <button type="button" onClick={record} disabled={!ready} className="text-sm px-3 py-1.5 rounded-md border border-primary text-foreground font-semibold inline-flex items-center gap-1.5 hover:bg-primary/10 transition-colors duration-150 disabled:opacity-50">
            <Plus size={14} className="text-primary" aria-hidden="true" />{failed ? "計測できません" : ready ? "この条件で記録" : "計測中…"}
          </button>
        </div>
      </div>
      <SeabedViewer options={{ resolution, exag: 6, shadows, wireframe: false }} onStats={(s) => { latest.current = s; setMeasured(`${s.resolution}-${s.shadows}`); }} onError={() => setFailed(true)} height={340} />

      <div className="mt-4 mb-8">
        <div className="flex items-center gap-2 mb-2">
          <h3 className="text-lg font-bold m-0">記録</h3>
          <button type="button" onClick={copy} disabled={!rows.length} className="ml-auto text-sm px-3 py-1.5 rounded-md border border-border inline-flex items-center gap-1.5 disabled:opacity-50 hover:bg-muted transition-colors duration-150">
            <ClipboardCopy size={14} aria-hidden="true" />{copied ? "コピーしました" : "Markdownの表としてコピー"}
          </button>
          <button type="button" onClick={() => setRows([])} disabled={!rows.length} className="text-sm px-3 py-1.5 rounded-md border border-border inline-flex items-center gap-1.5 disabled:opacity-50 hover:bg-muted transition-colors duration-150">
            <Trash2 size={14} aria-hidden="true" />消す
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border border-border tabular-nums">
            <thead className="bg-muted"><tr><th className="p-2 text-right">格子</th><th className="p-2 text-left">影</th><th className="p-2 text-right">fps</th><th className="p-2 text-right">描画の処理</th><th className="p-2 text-right">ドローコール</th><th className="p-2 text-right">三角形</th></tr></thead>
            <tbody>
              {rows.length ? rows.map((r, i) => (
                <tr key={i} className="border-t border-border">
                  <td className="p-2 text-right">{r.resolution}×{r.resolution}</td><td className="p-2">{r.shadows ? "あり" : "なし"}</td>
                  <td className="p-2 text-right">{r.fps}</td><td className="p-2 text-right">{r.frameMs.toFixed(2)}ms</td>
                  <td className="p-2 text-right">{r.calls}</td><td className="p-2 text-right">{r.triangles.toLocaleString("ja-JP")}</td>
                </tr>
              )) : <tr><td colSpan={6} className="p-3 text-muted-foreground">まだ記録がありません。条件を選んで「この条件で記録」を押してください</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <InfoBox type="warning" title="仕様では毎秒60回、実測は画面と状況で変わる">
        <p>
          <code>requestAnimationFrame</code>は画面の更新に合わせて呼ばれるので、120Hzの画面では最大120fps、60Hzでは60fpsが上限です。
          タブが裏に回ると止まり、ノートPCは電源の設定で上限を下げることがあります。fpsの数字は、測った条件と一緒に残します。
          また、ここで測る「描画の処理時間」はCPUが命令を組み立てる時間で、GPUが実際に描く時間は含みません。fpsが低いのに処理時間が短いときは、GPU側（画素の計算や影）が重い可能性があります。ただしフレームの時間には<code>render()</code>以外のJavaScriptやブラウザーの処理も入るので、それらが軽いことを開発者ツールのPerformanceパネルで確かめてから、GPU側を疑います。
        </p>
      </InfoBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">軽くする手立て</h2>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">原因</th><th className="p-2 text-left">手立て</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">三角形が多い</td><td className="p-2">格子を粗くする。遠い所だけ粗くする（LOD）</td></tr>
            <tr className="border-t border-border"><td className="p-2">ドローコールが多い</td><td className="p-2">同じ材質の物を1つのジオメトリにまとめる。同じ形の大量の物は<code>InstancedMesh</code>にする</td></tr>
            <tr className="border-t border-border"><td className="p-2">画素の計算が重い</td><td className="p-2">影を切る・影の解像度を下げる。<code>setPixelRatio</code>の上限を2までにする</td></tr>
            <tr className="border-t border-border"><td className="p-2">CPUで毎フレーム配列を書き換えている</td><td className="p-2">動きをシェーダーに移す（<Link href="/threejs/dataviz/particles" className="text-primary underline">粒子と光の筋</Link>）</td></tr>
            <tr className="border-t border-border"><td className="p-2">GPU上の形が増え続ける</td><td className="p-2">作り直す前に古い物を<code>dispose()</code>する（<Link href="/threejs/dataviz/react" className="text-primary underline">ReactとThree.jsの分担</Link>）</td></tr>
          </tbody>
        </table>
      </div>

      <h3 className="text-xl font-bold mt-8 mb-3">大きなデータ：タイルとLOD</h3>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        測量船のデータは、広い海域で数百万点になることがあります。1つの格子のまま描くと、見えていない所や、遠くて細部が見分けられない所まで描くことになります。
        海域をタイル（例：256×256の区画）に分け、カメラから遠いタイルほど粗い格子に切り替える（LOD：Level of Detail）と、画面の見た目を保ったまま三角形の数を抑えられます。
        タイルの境目で細かさが変わると隙間ができるので、境目の頂点の高さをそろえる処理が要ります。
      </p>

      <h3 className="text-xl font-bold mt-8 mb-3">WebGLのコンテキストの消失</h3>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        GPUのメモリが足りなくなったときや、ドライバーが更新されたときなどに、ブラウザーはWebGLの描画を止めることがあります。展示のように長時間動かす画面では、止まったことを知らせ、戻ったら描き直す処理を入れておきます。
      </p>
      <CodeBlock language="js" title="消失と復帰の扱い" code={`canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();               // これを呼ぶと、ブラウザーが復帰を試みる
  showMessage('描画が止まりました。復帰を待っています');
});
canvas.addEventListener('webglcontextrestored', () => {
  rebuildScene();                    // GPU上の物は消えているので、形と材質を作り直す
  hideMessage();
});`} />

      <div className="mt-8">
        <Quiz
          question="fpsが低いのに、render() の前後で測った処理時間は1msと短い状態です。開発者ツールで見ると、render() 以外のJavaScriptも軽いことが分かっています。次に疑う所はどれでしょうか？"
          options={[
            { label: "JavaScriptの計算が重い" },
            { label: "GPU側の負荷（画素ごとの計算・影・解像度）", correct: true },
            { label: "ネットワークの遅さ" },
          ]}
          explanation="render() の時間はCPUが命令を組み立てる時間です。ここもほかのJavaScriptも軽いのにfpsが低いなら、GPUが描くのに時間がかかっている可能性が高くなります。影を切る、ピクセル比を下げる、などでfpsが上がるかを確かめます。"
        />
      </div>
    </PageLayout>
  );
}
