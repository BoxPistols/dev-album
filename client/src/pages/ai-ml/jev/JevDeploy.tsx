import {
  CheckSquare,
  Compass,
  Rocket,
  ShieldCheck,
  Stethoscope,
  Table2,
} from "lucide-react";
import { Link } from "wouter";
import CodeBlock from "@/components/CodeBlock";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import ReferenceLinks from "@/components/ReferenceLinks";

/**
 * 公開と修了チェック
 * STEP 25: Jevセクション
 * - STEP 18で作ったjev-appsをVercelへ上げ、本番のキーを環境変数で渡す
 * - 公開したRoute Handlerの入口に検査を置き、予算上限で使いすぎを止める
 * - STEP 13〜24の到達点を修了チェックとして並べる
 * - 数値の実測は載せない（このページで新たに測ったものは無い）
 */

const CHECKLIST: { step: string; text: string }[] = [
  { step: "STEP 13", text: "発行したAPIキーで、curlから応答が返る" },
  { step: "STEP 14", text: "hello-jevを実行すると、noulの確率が表示される" },
  { step: "STEP 18〜22", text: "jev-appsの5つの画面（/triage /chart /dashboard /design /flight）が手元で動く" },
  { step: "STEP 18", text: "decide()のテストが通る（しきい値の境目を固定の値で確かめている）" },
  { step: "STEP 14・16", text: "応答のusageとmodelを確かめ、ログに残している" },
  { step: "STEP 23", text: "しきい値を、自分のデータで測った表から決めている" },
  { step: "STEP 23", text: "リクエストのmodelにバージョンのIDを渡して固定している" },
  { step: "STEP 25", text: "Vercelにデプロイし、TYPESAFE_API_KEYを環境変数で渡している" },
  { step: "STEP 25", text: "公開したRoute Handlerの入口にguardRequest()を置いている" },
  { step: "STEP 13・25", text: "本番用のキーに予算上限を付けている" },
];

export default function JevDeploy() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="mb-4">
          <span className="step-badge">STEP 25</span>
        </div>

        <h1 className="text-3xl md:text-4xl font-extrabold text-foreground mb-6">
          公開と修了チェック
        </h1>
        <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
          STEP 18から育ててきたjev-appsを、Vercelに上げて誰でも開けるURLにします。公開すると、APIキーの残高を使う入口も公開されます。キーの渡し方、入口の守り方、予算上限の順に整えてから、講座全体の到達点を確かめます。
        </p>

        <WhyNowBox tags={["デプロイ", "環境変数", "公開APIの保護", "修了チェック"]}>
          <p>
            手元で動いたアプリも、本番ではキーの置き場所が変わります。.env.localはgitに入らないので、Vercelには別にキーを登録します。登録を忘れてもビルドは成功し、画面は「判定できなかった」を返し続けます。原因をたどる順序を先に知っておくと、公開した日に迷わずに済みます。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <Rocket className="text-primary" size={28} />
              1. jev-appsをVercelへデプロイする
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              やり方は2つあります。GitHubに上げてVercelのダッシュボードから取り込む方法と、手元からVercel CLIで上げる方法です。どちらでも、できあがるプロジェクトは同じです。
            </p>
            <h3 className="text-xl font-bold text-foreground mt-6 mb-3">
              方法A: GitHubに上げて取り込む
            </h3>
            <CodeBlock
              language="bash"
              title="jev-appsをGitHubへ上げる（リポジトリはGitHub上で先に作っておく）"
              code={`cd jev-apps
git add .
git commit -m "jev-appsの5つのアプリ"
git remote add origin https://github.com/<あなたのアカウント>/jev-apps.git
git push -u origin main`}
            />
            <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
              Vercelのダッシュボードで「Add New…」から「Project」を選び、jev-appsのリポジトリをImportします。フレームワークはNext.jsとして自動で判定されます。以後はmainへのpushで本番が、ほかのブランチへのpushでプレビューが作られます。
            </p>
            <h3 className="text-xl font-bold text-foreground mt-6 mb-3">
              方法B: Vercel CLIで上げる
            </h3>
            <CodeBlock
              language="bash"
              title="手元から上げる"
              code={`npm i -g vercel
cd jev-apps
vercel          # 初回はログインとプロジェクトの紐付けを聞かれる。プレビューが作られる
vercel --prod   # 本番に上げる`}
            />

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">
              APIキーを環境変数として登録する
            </h3>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              Route Handlerの中で作るTypeSafeClientは、環境変数TYPESAFE_API_KEYからキーを読みます。本番（Production）とプレビュー（Preview）には別々のキーを登録します。プレビューには開発用のキーを渡しておくと、試しのデプロイが本番の予算を使いません。
            </p>
            <CodeBlock
              language="bash"
              title="CLIで登録する（値は対話で聞かれる。echoで渡すと履歴に残るので避ける）"
              code={`vercel env add TYPESAFE_API_KEY --environment production
vercel env add TYPESAFE_API_KEY --environment preview
vercel env list`}
            />
            <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
              --environmentの形はVercel CLI 64.6.0以降のものです。手元のCLIが古いときは、npm i -g vercelで更新するか、vercel env add --helpで使える書き方を確かめます。ダッシュボードで登録するときは、プロジェクトのSettingsにあるEnvironment Variablesで、キーごとに対象の環境を選びます。
            </p>
            <InfoBox type="warning" title="登録したら再デプロイする">
              環境変数の追加や変更は、そのあとに作られたデプロイにだけ反映されます。すでに動いているデプロイは古い値のままです。登録したら、ダッシュボードのDeploymentsから最新のデプロイをRedeployするか、vercel --prodでもう一度上げます。
            </InfoBox>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">
              Node.jsのバージョンを22以上にする
            </h3>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              @typesafe-ai/sdk 0.7.0はNode.js 22以上を求めます。プロジェクトのSettingsにあるBuild and DeploymentのNode.js Versionで22.x（またはそれより新しいバージョン）を選びます。package.jsonのenginesに書いた場合は、そちらがProject Settingsより優先されます。
            </p>
            <CodeBlock
              language="json"
              title="package.json（enginesだけを抜き出したもの。ほかの項目はそのまま残す）"
              code={`{
  "engines": {
    "node": "22.x"
  }
}`}
            />
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <Stethoscope className="text-primary" size={28} />
              2. 本番で疎通を確かめる
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              ブラウザでデプロイ先のURLを開き、/triageで「振り分ける」を押します。APIだけを確かめるときは、STEP 18のcurlの宛先をデプロイ先に替えます。次の節でguardRequest()を入れたあとは、Originヘッダーも付けて送ります。
            </p>
            <CodeBlock
              language="bash"
              title="デプロイ先に送る（URLは自分のプロジェクトのものに替える）"
              code={`curl -sS https://<あなたのプロジェクト>.vercel.app/api/triage \\
  -H "Content-Type: application/json" \\
  -H "Origin: https://<あなたのプロジェクト>.vercel.app" \\
  -d '{"message":"今月の請求が2回引き落とされています。至急確認して返金してください。"}'`}
            />
            <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
              手元と同じ形のJSON（department・confidence・urgent・route・model）が返れば疎通できています。確率の値は呼ぶたびに少し動きます。
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <caption className="text-left text-muted-foreground mb-2">
                  返ってきた状態ごとの確かめる場所
                </caption>
                <thead className="bg-muted">
                  <tr>
                    <th scope="col" className="text-left p-3 border-b border-border">応答</th>
                    <th scope="col" className="text-left p-3 border-b border-border">まず見るところ</th>
                  </tr>
                </thead>
                <tbody className="text-muted-foreground">
                  <tr>
                    <td className="p-3 border-b border-border">503「判定できなかった」が続く</td>
                    <td className="p-3 border-b border-border">
                      Settingsの環境変数にTYPESAFE_API_KEYがあり、対象の環境（ProductionかPreview）が合っているか。登録後に再デプロイしたか
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 border-b border-border">環境変数は正しいのに503</td>
                    <td className="p-3 border-b border-border">
                      ダッシュボードのLogsで、console.errorが残したエラーを見る。401/403はキー、422は質問の形、429はレート制限（STEP 14・16の表）
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 border-b border-border">403「このサイトの画面から送る」</td>
                    <td className="p-3 border-b border-border">guardRequest()が弾いている。curlならOriginヘッダーが付いているか、URLと同じホストか</td>
                  </tr>
                  <tr>
                    <td className="p-3">ビルドが失敗する</td>
                    <td className="p-3">デプロイのBuild Logsと、Node.jsのバージョンが22以上か</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
              ログはCLIからも見られます。プロジェクトを紐付けたjev-appsの中で、環境やデプロイを指定して絞り込みます。
            </p>
            <CodeBlock
              language="bash"
              title="関数のログをCLIで見る"
              code={`vercel logs --environment production --query 'level:error' --since 1h
vercel logs --deployment <デプロイのURLかID>`}
            />
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <ShieldCheck className="text-primary" size={28} />
              3. 公開したエンドポイントを守る
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              /api/triageなどのRoute Handlerは、URLを知っていれば誰でもPOSTできます。1回ごとにJevを呼ぶので、そのぶんキーの残高が減ります。守りは重ねて置きます。どれか1つで足りるものはありません。
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <caption className="text-left text-muted-foreground mb-2">
                  重ねて置く守り
                </caption>
                <thead className="bg-muted">
                  <tr>
                    <th scope="col" className="text-left p-3 border-b border-border">守り</th>
                    <th scope="col" className="text-left p-3 border-b border-border">止められるもの</th>
                    <th scope="col" className="text-left p-3 border-b border-border">置く場所</th>
                  </tr>
                </thead>
                <tbody className="text-muted-foreground">
                  <tr>
                    <td className="p-3 border-b border-border">入力の大きさの上限</td>
                    <td className="p-3 border-b border-border">長い文章で1回あたりの費用が膨らむこと</td>
                    <td className="p-3 border-b border-border">各route.tsの検証（STEP 18〜22で入れ済み）と、guardRequest()の本文サイズ</td>
                  </tr>
                  <tr>
                    <td className="p-3 border-b border-border">同一オリジンの確認</td>
                    <td className="p-3 border-b border-border">ほかのサイトの画面から、訪問者のブラウザ経由で呼ばれること</td>
                    <td className="p-3 border-b border-border">guardRequest()</td>
                  </tr>
                  <tr>
                    <td className="p-3 border-b border-border">回数制限</td>
                    <td className="p-3 border-b border-border">スクリプトからの連続した呼び出し</td>
                    <td className="p-3 border-b border-border">Vercel FirewallのRate Limitingのルール、またはRedisなど共有ストアでの回数計測</td>
                  </tr>
                  <tr>
                    <td className="p-3">予算上限</td>
                    <td className="p-3">上の守りを抜けたときの使いすぎ</td>
                    <td className="p-3">ルートBはAI Gatewayのキーの--amount（STEP 13）。ルートAは公式コンソールの請求の設定</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">
              作るファイル
            </h3>
            <ul className="list-disc pl-6 text-muted-foreground space-y-1 mb-4">
              <li>lib/guard.ts（新規。同一オリジンと本文サイズの検査）</li>
              <li>app/api/triage/route.tsなど5つのroute.ts（先頭に2行足す）</li>
            </ul>
            <CodeBlock
              language="ts"
              title="lib/guard.ts"
              code={`// 公開したRoute Handlerの入口に置く、軽い検査
// 通らなければResponseを返し、通ればnullを返す
const MAX_BODY_BYTES = 256 * 1024;

export function guardRequest(request: Request): Response | null {
  // 同じサイトの画面から来たかを、OriginとHostの一致で見る
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host || !isSameHost(origin, host)) {
    return Response.json({ error: "このサイトの画面から送る" }, { status: 403 });
  }
  // 本文を読む前に、宣言された大きさで弾く
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > MAX_BODY_BYTES) {
    return Response.json({ error: "本文は256KBまでで送る" }, { status: 413 });
  }
  return null;
}

function isSameHost(origin: string, host: string): boolean {
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}`}
            />
            <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
              ブラウザは、GETとHEAD以外のリクエストにOriginヘッダーを付けます。同じサイトの画面からのfetchなら、OriginのホストとHostヘッダーが一致します。手元のnpm run devでも、ブラウザの画面からはどちらもlocalhost:3000になるのでそのまま動きます。
            </p>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              curlはOriginヘッダーを付けないので、guardRequest()を足したあとは、STEP 18〜22のcurlの例にも1行足して送ります。
            </p>
            <CodeBlock
              language="bash"
              title="guardRequestを足したあとの手元のcurl"
              code={`curl -sS http://localhost:3000/api/triage \\
  -H "Content-Type: application/json" \\
  -H "Origin: http://localhost:3000" \\
  -d '{"message":"今月の請求が2回引き落とされています。至急確認して返金してください。"}'`}
            />
            <p className="text-muted-foreground mb-4 leading-relaxed">
              呼び出し側は、各route.tsのPOSTの先頭でguardRequest(request)を呼び、Responseが返ったらそのまま返すだけです。STEP 18のapp/api/triage/route.tsに足すと次の全体になります。/api/chart・/api/dashboard・/api/design・/api/flightも、importの1行と先頭の2行を同じように足します。
            </p>
            <CodeBlock
              language="ts"
              title="app/api/triage/route.ts（guardRequestを足した全体）"
              code={`import { TypeSafeClient } from "@typesafe-ai/sdk";
import { guardRequest } from "@/lib/guard";
import { decide, type TriageResult } from "@/lib/triage";

// timeoutは1回あたりの値。リトライを止めて、待ち時間の上限を5秒にする
function createClient() {
  return new TypeSafeClient({ timeout: 5000, retry: { maxRetries: 0 } });
}

export async function POST(request: Request) {
  // 先に入口の検査を通す。弾いたときはJevを呼ばない
  const blocked = guardRequest(request);
  if (blocked) return blocked;
  // JSONでない本文や、文字列でないmessageも400で返す
  const body = (await request.json().catch(() => null)) as { message?: unknown } | null;
  const message = body?.message;
  if (typeof message !== "string" || message.trim() === "" || message.length > 2000) {
    return Response.json({ error: "messageは1〜2000文字で送る" }, { status: 400 });
  }
  try {
    const response = await createClient().systemOne({
      state: message,
      questions: {
        department: {
          type: "choice",
          instructions: "この問い合わせを担当すべきチーム",
          criteria: {
            billing: "請求、支払い、返金、領収書、解約後の請求",
            technical: "不具合、エラー、設定方法、連携の失敗",
            sales: "料金プラン、見積もり、導入前の相談",
            other: "上のどれにも当てはまらない。お礼、感想、雑談など、対応を求めていない内容",
          },
        },
        is_urgent: {
          type: "noul",
          instructions: "このメッセージは、今日中の対応が要る緊急の内容である",
        },
      },
    });
    const { department, is_urgent } = response.answers;
    const result: TriageResult = {
      department: department.choice,
      confidence: department.confidence,
      urgent: is_urgent.noul,
    };
    // 振り分けはlib/triage.tsの規則で決める。Jevが返すのは確率だけ
    return Response.json({ ...result, route: decide(result), model: response.model });
  } catch (err) {
    // 原因はサーバーのログに残し、応答は人が確認する側に倒す
    console.error(err);
    return Response.json({ error: "判定できなかった", route: "review" }, { status: 503 });
  }
}`}
            />
            <InfoBox type="info" title="Originの確認でできることの範囲">
              Originヘッダーは、curlやスクリプトなら好きな値を付けられます。上の疎通確認のcurlでも付けています。この確認が止めるのは、ほかのサイトに置かれた画面が訪問者のブラウザを使って呼ぶ経路です。スクリプトからの連続した呼び出しには回数制限を、それも抜けたときには予算上限を当てます。
            </InfoBox>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">
              回数制限と予算上限
            </h3>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              回数制限は、Vercel FirewallのカスタムルールでRate Limitの動作を選び、対象のパスを/api/で始まるものに絞る形が手軽です。設定はダッシュボードのFirewallから行い、コードは変わりません。関数のメモリに回数を数える形は、インスタンスが複数立つと数が分かれるため、目安にとどまります。自分で数えるときは、Marketplaceから入れられるRedisのような共有ストアに置きます。
            </p>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              予算上限は最後の守りです。ルートB（AI Gateway経由）ではSTEP 13のとおり、本番用のキーを予算上限付きで作ります。
            </p>
            <CodeBlock
              language="bash"
              title="本番用のキーを予算上限付きで作る（STEP 13と同じ形。名前だけ本番用にしたもの）"
              code={`vercel ai-gateway api-keys create --name jev-prod --amount 10 --refresh-period monthly`}
            />
            <p className="text-muted-foreground mt-4 leading-relaxed">
              金額は自分の使い方に合わせて決めます。ルートA（TypeSafe AIに直接つなぐ）では、公式コンソールの請求の設定を確かめ、上限を付ける仕組みがあれば付けます。キーごとの上限を確実に付けたいときは、本番だけルートBのキーにする選び方もあります。
            </p>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <CheckSquare className="text-primary" size={28} />
              4. 修了チェック
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              STEP 13からここまでの到達点です。すべて手元で確かめられたら、Jevの講座は修了です。足りないものは、横に書いたSTEPに戻ると埋められます。
            </p>
            <ul className="space-y-3" aria-label="修了チェックの項目">
              {CHECKLIST.map((item) => (
                <li
                  key={item.text}
                  className="flex items-start gap-3 rounded-lg border border-border bg-card p-3"
                >
                  <CheckSquare className="text-primary shrink-0 mt-0.5" size={20} aria-hidden="true" />
                  <span className="text-foreground leading-relaxed">
                    {item.text}
                    <span className="ml-2 text-sm text-muted-foreground">（{item.step}）</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <Table2 className="text-primary" size={28} />
              5. 判断基準の振り返り
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              講座で出てきた判断を1つの表にまとめます。新しい判断を作るときの最初の手がかりに使えます。
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <caption className="text-left text-muted-foreground mb-2">
                  Jevで判断を作るときの基準
                </caption>
                <thead className="bg-muted">
                  <tr>
                    <th scope="col" className="text-left p-3 border-b border-border">問い</th>
                    <th scope="col" className="text-left p-3 border-b border-border">基準</th>
                    <th scope="col" className="text-left p-3 border-b border-border">学んだSTEP</th>
                  </tr>
                </thead>
                <tbody className="text-muted-foreground">
                  <tr>
                    <th scope="row" className="text-left font-normal p-3 border-b border-border">noulを使うとき</th>
                    <td className="p-3 border-b border-border">はい/いいえで答えられる1つの主張の確からしさを知りたいとき。緊急か、図にすると読みやすいか、など</td>
                    <td className="p-3 border-b border-border">STEP 15</td>
                  </tr>
                  <tr>
                    <th scope="row" className="text-left font-normal p-3 border-b border-border">choiceを使うとき</th>
                    <td className="p-3 border-b border-border">決まった選択肢から1つを選ぶとき。どれにも当てはまらない受け皿（otherやnone）を選択肢に入れる</td>
                    <td className="p-3 border-b border-border">STEP 15・16</td>
                  </tr>
                  <tr>
                    <th scope="row" className="text-left font-normal p-3 border-b border-border">scoreを使うとき</th>
                    <td className="p-3 border-b border-border">観点ごとの度合いを数値で並べたいとき。重み付けや並べ替えはコードで行う</td>
                    <td className="p-3 border-b border-border">STEP 15・21</td>
                  </tr>
                  <tr>
                    <th scope="row" className="text-left font-normal p-3 border-b border-border">confidenceと正しさ</th>
                    <td className="p-3 border-b border-border">confidenceはモデル自身の答えの確からしさで、正解の保証ではない。しきい値は自分のデータで正誤を数えてから決める</td>
                    <td className="p-3 border-b border-border">STEP 23</td>
                  </tr>
                  <tr>
                    <th scope="row" className="text-left font-normal p-3 border-b border-border">失敗したときに倒す向き</th>
                    <td className="p-3 border-b border-border">間違えたときに損が小さい側へ倒す。人の確認に回す、聞き返す、元の並びや前の操作を保つ、決めない</td>
                    <td className="p-3 border-b border-border">STEP 18〜22</td>
                  </tr>
                  <tr>
                    <th scope="row" className="text-left font-normal p-3 border-b border-border">振り分けを決める場所</th>
                    <td className="p-3 border-b border-border">Jevが返すのは確率まで。自動にするか人に回すかはlib/のdecide()の規則で決め、テストで固定する</td>
                    <td className="p-3 border-b border-border">STEP 18</td>
                  </tr>
                  <tr>
                    <th scope="row" className="text-left font-normal p-3">Jevを使わないとき</th>
                    <td className="p-3">数値としきい値の比較で正解が一意に決まるとき。判定のために外へ送ること自体が目的と衝突するとき。材料が足りずconfidenceが上がらないとき。画像を渡したいとき</td>
                    <td className="p-3">STEP 23・24</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <Compass className="text-primary" size={28} />
              6. 次に学ぶこと
            </h2>
            <ul className="space-y-3 text-muted-foreground">
              <li>
                <Link href="/react/nextjs-practice/route-handlers" className="text-primary underline underline-offset-2">
                  Route Handlers
                </Link>
                ：jev-appsで書いたapp/api/のファイルが、Next.jsの中でどう動くかを確かめる
              </li>
              <li>
                <Link href="/react/deploy/vercel" className="text-primary underline underline-offset-2">
                  Vercelデプロイ
                </Link>
                ：プレビューと本番の使い分け、ドメインの設定
              </li>
              <li>
                <Link href="/infra/bff/auth" className="text-primary underline underline-offset-2">
                  認証・認可とシークレット管理
                </Link>
                ：ログインした人だけが呼べるAPIにする、キーを安全に回す
              </li>
              <li>
                <Link href="/infra/observability/monitoring" className="text-primary underline underline-offset-2">
                  モニタリングとログ
                </Link>
                ：usageとエラーのログを、継続して見る仕組みにする
              </li>
              <li>
                <Link href="/ai-ml/lmops/lmops-workflow" className="text-primary underline underline-offset-2">
                  LMOpsワークフロー
                </Link>
                ：モデルのバージョンの更新と測り直しを、運用の流れとして組む
              </li>
              <li>
                <Link href="/ai-ml/jev/jev-adoption" className="text-primary underline underline-offset-2">
                  既存のアプリに後から入れる
                </Link>
                ：自分の手元のアプリで、入れる前に測るところから始める
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-6">確認クイズ</h2>
            <Quiz
              question="Vercelの本番で/api/triageが503「判定できなかった」を返し続けています。手元では動きます。最初に確かめることは？"
              options={[
                { label: "しきい値を下げて、reviewに回る件数を減らす" },
                {
                  label: "TYPESAFE_API_KEYが本番の環境に登録されているかと、登録後に再デプロイしたか",
                  correct: true,
                },
                { label: "timeoutを長くして、リトライの回数を増やす" },
                { label: ".env.localをgitに追加してpushする" },
              ]}
              explanation="503はフェイルセーフで人の確認に倒した結果で、原因はサーバーのログに残っています。手元で動いて本番だけ失敗するなら、まずキーの置き場所を疑います。環境変数の変更は新しいデプロイにだけ反映されるので、登録後の再デプロイも確かめます。.env.localはキーを含むのでコミットしません。"
            />
            <div className="mt-6">
              <Quiz
                question="guardRequest()でOriginとHostの一致を確かめました。これで止められるものは？"
                options={[
                  { label: "curlやスクリプトからの連続した呼び出し" },
                  {
                    label: "ほかのサイトの画面が、訪問者のブラウザを使って呼ぶこと",
                    correct: true,
                  },
                  { label: "キーの残高を使いすぎること全般" },
                  { label: "自分の画面からの不正な入力" },
                ]}
                explanation="Originヘッダーはスクリプトなら自由に付けられるので、連続した呼び出しには回数制限を、それも抜けたときには予算上限を当てます。入力の中身はroute.tsの検証で確かめます。守りは重ねて置きます。"
              />
            </div>
          </section>

          <section>
            <ReferenceLinks
              links={[
                {
                  title: "Vercel Docs — Environment variables",
                  url: "https://vercel.com/docs/environment-variables",
                  description: "環境ごとの登録と、変更が新しいデプロイにだけ反映されること。",
                },
                {
                  title: "Vercel Docs — vercel env",
                  url: "https://vercel.com/docs/cli/env",
                  description: "vercel env add・list・pullの使い方。",
                },
                {
                  title: "Vercel Docs — Supported Node.js versions",
                  url: "https://vercel.com/docs/functions/runtimes/node-js/node-js-versions",
                  description: "Project SettingsのNode.js Versionと、package.jsonのenginesによる上書き。",
                },
                {
                  title: "Vercel Docs — WAF rate limiting",
                  url: "https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting",
                  description: "パスを絞って回数制限をかけるルール。",
                },
                {
                  title: "Vercel Docs — AI Gateway budgets",
                  url: "https://vercel.com/docs/ai-gateway/observability-and-spend/budgets",
                  description: "キー・プロジェクト単位の予算上限。",
                },
              ]}
            />
            <PageSources path="/ai-ml/jev/jev-deploy" />
          </section>
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
