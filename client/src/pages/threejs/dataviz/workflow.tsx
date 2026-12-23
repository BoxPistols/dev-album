import { useState } from "react";
import PageLayout from "@/features/threejs/PageLayout";
import WhyNowBox from "@/components/WhyNowBox";
import InfoBox from "@/components/InfoBox";
import CodeBlock from "@/components/CodeBlock";
import Quiz from "@/components/Quiz";
import ParameterSlider from "@/features/threejs/ParameterSlider";
import Demo from "@/features/threejs/Demo";
import { excerpt } from "@/features/threejs/excerpt";
import { HARBOR, harborDemo } from "@/features/threejs/harbor";

const VIEWER_DEMO = "https://harbor-depth-3d-threejs.netlify.app/";
const VIEWER_GUIDE = "https://harbor-depth-3d-threejs.netlify.app/#/guide";
const WORKFLOW = harborDemo("workflow");

export default function DatavizWorkflowPage() {
  const [days, setDays] = useState(30);

  return (
    <PageLayout>
      <h1 className="mb-6">業務の画面に組み込む</h1>

      <WhyNowBox tags={["データの重ね合わせ", "判定", "モックAPI", "409", "422"]}>
        <p>
          業務で使う画面には、3Dの表示のほかに、複数のデータの重ね方、判定の基準、結果を記録して人に渡す仕組みが要ります。
          このページでは、この3つを順に作ります。
        </p>
      </WhyNowBox>

      <h2 className="text-2xl font-bold mt-10 mb-4">新しさと正確さが違うデータを重ねる</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        地点ごとに、漁船の計測があればそれを使い、無ければ測量船の値を、どちらも無ければ推定した値を使います。どれを使ったかも、一緒に残します。
        どのデータを使ったかを画面に出すと、見る人が判定の確かさを自分で確かめられます。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">データ</th><th className="p-2 text-left">新しさと正確さ</th><th className="p-2 text-left">ある場所</th><th className="p-2 text-left">デモでの見せ方</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">漁船</td><td className="p-2">今年の値。誤差はやや大きい</td><td className="p-2">船が通った所だけ</td><td className="p-2">緑の帯と、航跡の線</td></tr>
            <tr className="border-t border-border"><td className="p-2">測量船</td><td className="p-2">昨年の値。正確だが、その後の変化は入っていない</td><td className="p-2">港の中と、港口（港の入口）の沖</td><td className="p-2">だいだい色の面と、範囲の境目の線</td></tr>
            <tr className="border-t border-border"><td className="p-2">推定</td><td className="p-2">計測ではなく、計算で作った値</td><td className="p-2">残りの海のすべて</td><td className="p-2">灰色の地に斜線、なめらかな形</td></tr>
          </tbody>
        </table>
      </div>
      <Demo
        title="データの重ね合わせと、区画の判定"
        code={WORKFLOW}
        height={460}
        params={{ days }}
        controls={<ParameterSlider label="漁船が計測した日数" value={days} min={0} max={90} step={5} unit="日" onChange={setDays} />}
      />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「漁船が計測した日数」を0日にすると、港口の航路は測量船の値で判定され、最も浅い所は6.6mで「確保」です。
        5日にすると漁船の値に切り替わり、4.2mで「水深不足」に変わります。昨年の測量の後に、港口へ土砂がたまったという設定のためです。
        左上のラベルが判定、左下の数字は、それぞれのデータが海の何％を占めるかです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        日数を増やすと、緑の範囲が港と漁場を結ぶ道筋に沿って広がります。明るい線は、最近の10日分の航跡です。
        左手の漁場には、0日の模型に出てこない岩礁があります。漁船がその上を通ると、推定のなめらかな斜面から盛り上がりが現れます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        色の種類はデータの出どころを、明るさは深さを表していて、暗い所ほど深くなります。
        この色分けを見やすくするため、水面は塗っていません。水面の高さは、模型の縁の白い線と、薄い水色の幕で示しています。船はその高さに浮かんでいます。
      </p>
      <CodeBlock language="ts" title="重ね合わせの規則（純粋な関数にして、単体テストを書きやすくする）" code={`type Source = 'boat' | 'survey' | 'estimate';

export function pickSource(hasBoat: boolean, hasSurvey: boolean): Source {
  if (hasBoat) return 'boat';      // 新しい計測を優先する
  if (hasSurvey) return 'survey';  // 古いが正確な計測で補う
  return 'estimate';               // 推定した値であることを、画面にも示す
}`} />

      <h2 className="text-2xl font-bold mt-10 mb-4">測れた幅は、目の数ではなくmで決める</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        漁船の機器は、船の真下へ音を出して、海底までの距離を測ります。1回に測れるのは、船が通った線に沿う細い帯です。
        帯の幅は、実際には深い所ほど広くなります。デモでは、見やすさのために12mで一定にしました。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この幅を「両どなりの1目まで」のように目の数で決めると、格子を細かくしただけで、計測した範囲が変わります。
        1000m四方の海では、目3つ分の幅は、128×128の格子で約24m、256×256の格子で約12mです。幅はmで持ち、目の数はその場で計算します。
      </p>
      <CodeBlock language="js" title="航跡の左右6m以内にある目に、測った日を書く" code={excerpt(HARBOR.workflowDemo, "const CELL =", "const SWATH =") + "\n\n" + excerpt(HARBOR.workflowDemo, "// 航跡の左右6m以内にある目に", "}));")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>SIZE * M_PER_UNIT</code>は海の一辺の長さ（1000m）、<code>N</code>は一辺の目の数です。
        <code>trips</code>は1日ごとの航跡で、約4mおきの点の並びです。点のまわりを<code>reach</code>目ずつ調べ、点からの距離が6mを超える目は飛ばします。
        点の間隔は、目の間隔とほぼ同じにしました。8mにすると帯の縁の塗り残しが目立ち、12m以上にすると船の真下にも塗り残しが出ます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        「計測したか」ではなく「最初に測った日」を書いておくのは、日数を変えたときに航跡をたどり直さないためです。
        目ごとに<code>{"firstDay[i] < days"}</code>を比べるだけで、その日までに測った所が決まります。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">推定した所は、確かでないと分かるように描く</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        地形にすると、測った所も推定した所も、同じようにはっきりした形に見えます。色を変えるだけでは、色の見え方や画面によって、区別が付きにくくなることがあります。
        そこで、灰色にして彩度を下げる、斜線を引く、細かい起伏の無い形にする、の3つを重ねました。
      </p>
      <CodeBlock language="js" title="mの目盛りを付けたcanvasを、地形へ貼る" code={excerpt(HARBOR.workflowDemo, "const sheet = document", "Object.assign(picture,")} />
      <CodeBlock language="js" title="推定・測量船・漁船の順に重ねて塗る" code={excerpt(HARBOR.workflowDemo, "function paint(days) {", "picture.needsUpdate = true;") + "\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        頂点の色で塗り分けると、境目は目の間隔（約3.9m）より細かくならず、帯の縁がぼやけます。2Dのcanvasに描いて貼れば、斜線も幅1.6mの航跡も、線として読めます。
        <code>setTransform</code>で1mを約2画素に決めておくと、後の命令には、位置も線の太さもmのまま書けます。
        最後の<code>perCell / 2</code>は、位置を目の間隔の半分だけずらす補正です。地形の目は、絵を縦横<code>N</code>等分した区切りの、角ではなく中央に当たります。<code>flipY: false</code>は、canvasの上の辺を模型の北の辺に合わせる指定です。
        <code>colorSpace</code>は、canvasの色を画面用の色の値として読ませます。<code>anisotropy</code>は、斜めから見た所の線のぼけを抑えます。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>stroke</code>は道筋・太さ・色を受け取って線を引く関数、<code>line</code>は点の並びを道筋（<code>Path2D</code>）に直す関数です。
        <code>tracks</code>は航跡を道筋に直した一覧、<code>AREA</code>は測量船が測った範囲、<code>corners</code>はその四隅を返す関数です。<code>TEAL</code>と<code>AMBER</code>には、凡例と同じ色が入っています。
        境目の線は最後に引くので、漁船の帯が重なっても、測量船の範囲が分かります。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        推定の値は、「岸から離れるほど深い」という斜面を元にします。斜面のままだと、測った帯の縁に段差ができます。30日分では、最大で9.3mでした。
        そこで、測った所での斜面との差を、まわりへなめらかに広げます。
      </p>
      <CodeBlock language="js" title="測った所での差を、推定した所へ広げる" code={excerpt(HARBOR.workflowDemo, "// 推定した目：上下左右の平均", "if (source[i] !== NONE) depth[i] =")} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>source</code>は目ごとの出どころ、<code>slope</code>は斜面の水深、<code>diff</code>は斜面との差です。測った目の<code>diff</code>は変えず、推定した目だけを、上下左右の平均に置き換えます。
        1回では近くの目にしか伝わらないので、40回くり返して遠くへ広げます。40は、見た目のなめらかさで選んだ値です。同じ30日分で、段差は最大0.8mまで小さくなりました。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">判定は、表示の値ではなくデータで行う</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        区画の判定（最も浅い所が必要な水深を下回るか）は、3Dの形ではなく格子のデータで計算します。
        3Dの高さは6倍に伸ばした値（高さの強調）で、推定した所の形は計算で作った物だからです。
      </p>
      <CodeBlock language="js" title="使う値と出どころを決めながら、区画の最も浅い所を探す" code={excerpt(HARBOR.workflowDemo, "function merge(days) {", "if (within(ZONE, x, z)") + "\n  }\n  // この後に、推定した目の計算（前の節のコード）が続く\n}"} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        <code>actual</code>は船が測ると分かる水深、<code>silt</code>はその地点にたまった土砂の厚さです。土砂は昨年の測量の後にたまったので、漁船の値からだけ引きます。
        <code>where</code>は目の番号から位置（m）を返す関数、<code>within</code>は位置が範囲の中かを調べる関数です。
        出どころは番号で、漁船が0、測量船が1、推定が2、陸が3です。<code>GUESS</code>以上の目は<code>continue</code>で飛ばすので、判定に入りません。
        <code>count</code>は出どころごとの目の数、<code>ZONE</code>は区画の範囲、<code>worst</code>は区画で最も浅い所の水深・位置・出どころです。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        推定を外す理由は、先ほどの岩礁で確かめられます。最も浅い所の水深は5.5mですが、計測の無い0日の推定では14.9mになります。推定の値で判定すると「確保」になり、この岩礁を見落とします。
        デモの区画は測量船の範囲に入っているので、計測が無い場合は起きません。区画を自由に選べる画面では、計測が1つも無い区画を「計測なし」とし、確保とも不足とも表示しないようにします。
      </p>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        どの地点の、何日分のデータで判定したかを残しておくと、判定の根拠を説明できます。
        デモでは、最も浅い所に球を置き、判定・最も浅い値・必要な水深・使ったデータを並べたラベルから線で結びました。「確保」「水深不足」は文字でも書くので、枠の色が見分けにくくても読めます。
        線の先は、「クリックで読む・断面」のページと同じ<code>project(camera)</code>で、球が画面のどこに映るかを毎フレーム求めています。
      </p>

      <h2 className="text-2xl font-bold mt-10 mb-4">判定を記録する：モックAPIで先に作る</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        判定の結果から「しゅんせつ（海底の土砂を取り除く工事）の要望」や「再測深（測り直し）の依頼」を登録する画面を作ります。サーバーが未完成でも、同じ形で答えるモックAPIを用意すれば、画面を先に作れます。
        画面からはモックのメソッドだけを呼び、後から本物のAPIに差し替えます。
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border border-border">
          <thead className="bg-muted"><tr><th className="p-2 text-left">状態コード</th><th className="p-2 text-left">意味</th><th className="p-2 text-left">画面の扱い</th></tr></thead>
          <tbody>
            <tr className="border-t border-border"><td className="p-2">201 / 200 / 204</td><td className="p-2">登録・更新・削除できた</td><td className="p-2">一覧を読み直し、結果を短く知らせる</td></tr>
            <tr className="border-t border-border"><td className="p-2">422</td><td className="p-2">入力の内容が規則に合わない</td><td className="p-2">欄ごとに理由を出し、最初の誤りの欄へ移る</td></tr>
            <tr className="border-t border-border"><td className="p-2">409</td><td className="p-2">別の人が先に更新した（バージョンが合わない）</td><td className="p-2">最新を読み直し、上書きしなかったことを知らせる</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        422は、同じ内容を送り直しても通りません。直す欄を示して、入力へ戻します。409は、送った内容がサーバーの今の状態と食い違うことを表します。
        この画面では、記録を開いた後に、別の人が更新したことを知らせるのに使います。編集している間も、ほかの人の更新は止めません。代わりに、保存するときに、変わっていないかを確かめます。この方法を、楽観的ロックと呼びます。
      </p>
      <CodeBlock language="ts" title="バージョンの番号で、先に更新されたことを見つける（楽観的ロック）" code={`update(id: string, version: number, draft: Draft) {
  const row = rows.find((r) => r.id === id);
  if (!row) throw new ApiError(404, 'この記録は削除されています');
  if (row.version !== version) throw new ApiError(409, '別の端末で先に更新されています');
  const errors = validate(draft);                       // 欄ごとの理由を集める
  if (Object.keys(errors).length) throw new ApiError(422, '入力を確かめてください', errors);
  Object.assign(row, draft, { version: version + 1 });  // 保存するたびに、バージョンを1つ進める
  return row;
}`} />
      <p className="text-muted-foreground mb-4 leading-relaxed">
        引数の<code>version</code>は、画面が記録を読み込んだときの番号です。サーバーの番号と違えば、その間に別の保存があったと分かります。
        <code>draft</code>は入力の内容、<code>ApiError</code>は状態コード・文・欄ごとの理由を持たせた例外です。モックでも本物と同じ状態コードを返すと、行き違いが起きたときの画面まで先に作れます。
      </p>
      <InfoBox type="info" title="入力欄と日本語入力">
        <p>
          件名の欄でEnterを押したときに保存すると、日本語の変換を確定するEnterで送信されてしまいます。
          保存は送信ボタンか⌘+Enter（WindowsはCtrl+Enter）にし、変換中のEnterは無視します。
        </p>
        <p className="mt-2">
          仕様では、変換中のキー操作は<code>event.isComposing</code>が<code>true</code>になります。Safariでは、変換を確定するEnterで<code>false</code>になることがあります。
          理由は、変換の終わりを知らせる<code>compositionend</code>の後に、<code>keydown</code>が届くためです。このときも<code>event.keyCode</code>は229なので、両方を調べます。
          <code>keyCode</code>は非推奨の値ですが、MDNもこの使い方を案内しています。Reactの<code>onKeyDown</code>で受けるときは、<code>event.nativeEvent.isComposing</code>を読みます。
        </p>
      </InfoBox>
      <CodeBlock language="ts" title="変換中のキー操作を、保存の操作と分ける" code={`subject.addEventListener('keydown', (event) => {
  if (event.isComposing || event.keyCode === 229) return;  // 日本語の変換中
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) save();
});`} />

      <h2 className="text-2xl font-bold mt-10 mb-4">完成形</h2>
      <p className="text-muted-foreground mb-4 leading-relaxed">
        この編で作った部品を組み合わせた完成形を、2つの画面として公開しています。
        業務の画面では、区画・漁船・記録を選んで、判定・見積もり・依頼までを進めます。技術ガイドでは、色・陰影・水中の表現・断面・計測を、章ごとに設定とカメラを切り替えながらたどれます。
      </p>
      <p className="mb-6">
        <a href={VIEWER_DEMO} target="_blank" rel="noreferrer" className="text-primary underline">港の水深管理（業務の画面）</a>
        <span className="text-muted-foreground"> / </span>
        <a href={VIEWER_GUIDE} target="_blank" rel="noreferrer" className="text-primary underline">技術ガイド</a>
      </p>

      <div className="mt-8">
        <Quiz
          question="必要な水深が5mの区画で、測量船の値では6.6m、漁船の最新の値では4.2mでした。判定と表示として合うのはどれでしょうか？"
          options={[
            { label: "正確な測量船の6.6mで判定し、「確保」と表示する" },
            { label: "新しい漁船の4.2mで判定し、どのデータで判定したかも表示する", correct: true },
            { label: "2つの平均の5.4mで判定し、「確保」と表示する" },
          ]}
          explanation="土砂は日々たまるので、今の深さに近いのは新しい漁船の値です。平均すると必要な水深を上回り、浅くなったことが隠れます。漁船の値は誤差がやや大きいので、どのデータで判定したかを示し、必要なら再測深を依頼する流れにつなげます。"
        />
      </div>
    </PageLayout>
  );
}
