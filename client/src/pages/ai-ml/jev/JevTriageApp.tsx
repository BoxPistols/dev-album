// implementation-mirror: api/lib/jevTriage.ts
import { Inbox, Server, SlidersHorizontal } from "lucide-react";
import CodeBlock from "@/components/CodeBlock";
import CodingChallenge from "@/components/CodingChallenge";
import JevLiveTriage from "@/components/JevLiveTriage";
import type { JevTriageRecord } from "@/components/JevTriageOutcome";
import SliderChallenge from "@/components/SliderChallenge";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import ReferenceLinks from "@/components/ReferenceLinks";

/**
 * サンプルアプリ1: 問い合わせの選別
 * STEP 18: Jevセクション
 * - メールやチャットで届く問い合わせを、担当チームと緊急度で振り分ける典型例
 * - choice + noulを1リクエストで使う基本形
 * - 選択肢に「どれでもない」を入れる前後を実測で比べる
 * - 応答例の値は2026-09-20にjev-1.13.0を実際に呼んで得たもの
 * - 実行ボタンは/api/jevを呼ぶ。質問の定義と規則はapi/lib/jevTriage.tsが持つ
 */

/** 実行できないときに見せる記録。「3. 実行して確認する」の応答と同じ値 */
const RECORDED_RESPONSE: JevTriageRecord = {
  input: "今月の請求が2回引き落とされています。至急確認して返金してください。",
  department: "billing",
  confidence: 1,
  urgent: 0.79,
  model: "jev-1.13.0",
  measuredOn: "2026-09-20",
};

/** 緊急度のnoul（2026-09-20、jev-1.13.0で実測）。しきい値ラボが使う */
const URGENCY_MEASURED = [
  { text: "本番のAPIが500を返し続けている", noul: 0.95 },
  { text: "ログインできず業務が止まっている", noul: 0.93 },
  { text: "請求が2回引き落とされた。至急", noul: 0.8 },
  { text: "解約したのに今月も請求が来た", noul: 0.48 },
];

/** 残り7件は1件ずつの値を記録しておらず、0.05〜0.15の帯としてだけ分かっている */
const URGENCY_REST = { count: 7, min: 0.05, max: 0.15 };

type Bucket = "即時対応" | "人の確認" | "自動で振り分け";

function bucketOf(noul: number, low: number, high: number): Bucket {
  if (noul >= high) return "即時対応";
  if (noul >= low) return "人の確認";
  return "自動で振り分け";
}

export default function JevTriageApp() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="mb-4">
          <span className="step-badge">STEP 18</span>
        </div>

        <h1 className="text-3xl md:text-4xl font-extrabold text-foreground mb-6">
          サンプルアプリ1: 問い合わせの選別
        </h1>
        <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
          メールやチャットで届く問い合わせを、担当チームと緊急度で振り分けます。Jevの使い道としていちばん典型的な形で、公式のQuick
          startも同じ題材を使っています。このページでは、日本語の問い合わせを実際にJevへ送った結果をもとに、選択肢の設計としきい値の決め方を組み立てます。
        </p>

        <WhyNowBox tags={["典型例", "choice", "noul", "Next.js", "実測値つき"]}>
          <p>
            問い合わせの振り分けは、人が1件ずつ読めば数秒で判断できる仕事です。Jevが向いているのはこの種類の判断で、答えが「どのチームか」「急ぎか」という決まった形になります。形が決まっているので、結果をそのままコードの分岐に使えます。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">0. 前提</h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              STEP 13でAPIキーを用意し、STEP
              14でSDKを入れた状態から始めます。Next.jsのプロジェクトを1つ作り、以降のサンプルアプリも同じプロジェクトに足していきます。
            </p>
            <CodeBlock
              language="bash"
              title="プロジェクトを作る"
              code={`npx create-next-app@latest jev-apps --ts --app --no-src-dir --eslint --tailwind --import-alias "@/*"
cd jev-apps
npm install @typesafe-ai/sdk
echo 'TYPESAFE_API_KEY=ここにキーを貼る' > .env.local`}
            />
            <InfoBox type="warning" title=".env.localをコミットしない">
              create-next-appが作る.gitignoreには.env*が入っています。キーを書いたファイルがgit
              statusに出ないことを確かめてから進めてください。
            </InfoBox>
            <h3 className="text-xl font-bold text-foreground mt-8 mb-4">
              作るファイル
            </h3>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              このSTEPでjev-appsに置くファイルです。どのコードも、そのままファイル全体として貼れる形で載せています。STEP
              19〜22も、同じ並び（lib・app/api・app）で1本ずつ足していきます。
            </p>
            <ul className="list-disc pl-6 space-y-1 text-muted-foreground mb-4">
              <li>
                <code>lib/triage.ts</code>: 判定結果の型と、振り分けの規則（decide）
              </li>
              <li>
                <code>app/api/triage/route.ts</code>: Jevを呼ぶRoute Handler（POST）
              </li>
              <li>
                <code>app/triage/page.tsx</code>: 問い合わせを入力して結果を見る画面
              </li>
              <li>
                <code>app/page.tsx</code>: 5本のアプリへのリンクを並べるトップページ（create-next-appが作ったものを置き換える）
              </li>
              <li>
                <code>lib/triage.test.ts</code>: decideのテスト（「6. 規則をテストする」で作る）
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <Inbox className="text-primary" size={28} />
              1. 質問を設計する
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              聞くことは2つです。担当チームはchoice、緊急かどうかはnoulで聞きます。choiceの選択肢には、名前だけでなく「何が当てはまるか」の説明を書きます。
            </p>
            <CodeBlock
              language="ts"
              title="質問の定義"
              code={`const questions = {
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
} as const;`}
            />

            <h3 className="text-xl font-bold text-foreground mt-8 mb-4">
              「どれでもない」を選択肢に入れる
            </h3>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              Jevは、与えた選択肢の中から必ず1つを選びます。当てはまるものが無い入力でも、どれかが選ばれます。otherを入れる前と後で、同じお礼のメッセージを送った結果です。
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <caption className="text-left text-muted-foreground mb-2">
                  入力:「いつもありがとうございます。新しい画面、使いやすくなりました。」（2026-09-20、jev-1.13.0で実測）
                </caption>
                <thead className="bg-muted">
                  <tr>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      選択肢
                    </th>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      選ばれたもの
                    </th>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      confidence
                    </th>
                  </tr>
                </thead>
                <tbody className="text-muted-foreground">
                  <tr>
                    <td className="p-3 border-b border-border">
                      billing / technical / sales
                    </td>
                    <td className="p-3 border-b border-border">
                      technical（確率0.99）
                    </td>
                    <td className="p-3 border-b border-border">0.99</td>
                  </tr>
                  <tr>
                    <td className="p-3">otherを足した4つ</td>
                    <td className="p-3">other（確率1）</td>
                    <td className="p-3">1</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <InfoBox
              type="warning"
              title="confidenceが高くても、正しいとは限らない"
            >
              otherが無いときの判定は、当てはまらない入力なのにconfidenceが0.99でした。confidenceは確率の集中の度合いで、選択肢の設計が入力に合っているかは教えてくれません。公式のFAQも「Jev
              guarantees the shape of its answers, not that every decision is
              correct」としています。受け皿の選択肢は、しきい値では代わりになりません。
            </InfoBox>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <Server className="text-primary" size={28} />
              2. Route Handlerから呼ぶ
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              キーをブラウザに出さないよう、Jevはサーバー側から呼びます。判定結果をどう扱うかの規則は、UIからもテストからも使えるようにlibへ分けます。
            </p>
            <CodeBlock
              language="ts"
              title="lib/triage.ts"
              code={`export type Department = "billing" | "technical" | "sales" | "other";

export type TriageResult = {
  department: Department;
  confidence: number;
  urgent: number;
};

export type Route = "auto" | "review";

// confidenceが低い判定と、緊急度が中間の判定は人が確認する
export const CONFIDENCE_THRESHOLD = 0.8;
export const URGENT_LOW = 0.3;
export const URGENT_HIGH = 0.7;

export function decide(result: TriageResult): Route {
  if (result.confidence < CONFIDENCE_THRESHOLD) return "review";
  if (result.urgent > URGENT_LOW && result.urgent < URGENT_HIGH) return "review";
  return "auto";
}`}
            />
            <CodeBlock
              language="ts"
              title="app/api/triage/route.ts"
              code={`import { TypeSafeClient } from "@typesafe-ai/sdk";
import { decide, type TriageResult } from "@/lib/triage";

// timeoutは1回あたりの値。リトライを止めて、待ち時間の上限を5秒にする
function createClient() {
  return new TypeSafeClient({ timeout: 5000, retry: { maxRetries: 0 } });
}

export async function POST(request: Request) {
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
            <InfoBox type="info" title="クライアントをリクエストの中で作る理由">
              TypeSafeClientは、作る時点でTYPESAFE_API_KEYを読みます。モジュールの先頭で作ると、キーの無い環境ではnext
              buildが設定の収集で止まります。リクエストの中で作れば、キーが無くてもビルドは通り、呼び出しだけが503になります。
            </InfoBox>
            <InfoBox type="info" title="503が返ったらnpm run devのターミナルを見る">
              catchは2つの仕事を分けています。応答は、原因が何であっても人の確認（route:
              &quot;review&quot;）に倒します。これがフェイルセーフです。原因の診断は、console.errorでサーバーのログに残します。503が返ったら、npm
              run devを動かしているターミナルに出たエラーを見てください。「No API
              key was provided」は.env.localが読めていない状態、401/403はキーの設定、422は質問の形、429はレート制限、APITimeoutErrorは5秒の上限を超えた呼び出しです。それぞれの直し方は、STEP
              14の「よくあるエラーと対処」とSTEP 16の「エラー型で分岐する」にまとめています。
            </InfoBox>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-4">
              画面を作る
            </h3>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              ブラウザで使う画面です。入力した文章を/api/triageへPOSTし、担当・confidence・緊急度・行き先・modelを表示します。応答が503や400のときも、通信が届かなかったときも、行き先を「人が確認」として見せます。キーはサーバー側にだけあるので、この画面からは見えません。
            </p>
            <CodeBlock
              language="tsx"
              title="app/triage/page.tsx"
              code={`"use client";

import { useState } from "react";
import type { Route, TriageResult } from "@/lib/triage";

type TriageResponse = TriageResult & { route: Route; model: string };

const DEPARTMENT_LABELS: Record<TriageResult["department"], string> = {
  billing: "請求",
  technical: "技術",
  sales: "営業",
  other: "その他",
};

export default function TriagePage() {
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<TriageResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function send() {
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      const res = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = (await res.json()) as TriageResponse | { error: string };
      if (!res.ok || "error" in data) {
        setError("error" in data ? data.error : \`HTTP \${res.status}\`);
        return;
      }
      setResult(data);
    } catch {
      // 通信が届かなかったときや、応答がJSONでなかったときも、人が確認する側に倒す
      setError("応答を受け取れなかった");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="mb-4 text-2xl font-bold">問い合わせの選別</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
        className="space-y-3"
      >
        <label htmlFor="message" className="block text-sm font-medium">
          問い合わせの本文
        </label>
        <textarea
          id="message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={5}
          maxLength={2000}
          className="w-full rounded border border-foreground/20 bg-background p-3"
        />
        <button
          type="submit"
          disabled={loading || message.trim() === ""}
          className="rounded bg-foreground px-4 py-2 text-background disabled:opacity-50"
        >
          {loading ? "判定中…" : "振り分ける"}
        </button>
      </form>

      <div aria-live="polite" className="mt-6">
        {error && (
          <div className="rounded border border-foreground/20 p-4">
            <p className="font-bold">行き先: 人が確認</p>
            <p className="text-sm opacity-70">理由: {error}</p>
          </div>
        )}
        {result && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded border border-foreground/20 p-4">
            <dt className="opacity-70">担当</dt>
            <dd>
              {DEPARTMENT_LABELS[result.department]}（{result.department}）
            </dd>
            <dt className="opacity-70">confidence</dt>
            <dd className="font-mono">{result.confidence.toFixed(2)}</dd>
            <dt className="opacity-70">緊急度</dt>
            <dd className="font-mono">{result.urgent.toFixed(2)}</dd>
            <dt className="opacity-70">行き先</dt>
            <dd className="font-bold">
              {result.route === "auto" ? "自動で振り分け" : "人が確認"}
            </dd>
            <dt className="opacity-70">model</dt>
            <dd className="font-mono">{result.model}</dd>
          </dl>
        )}
      </div>
    </main>
  );
}`}
            />
            <p className="text-muted-foreground mt-3 mb-4 leading-relaxed">
              色はcreate-next-appのglobals.cssが用意するbackgroundとforegroundだけを使っているので、OSのダークモードにもそのまま合います。
            </p>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-4">
              トップページにリンクを並べる
            </h3>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              create-next-appが作ったapp/page.tsxを、次の内容で置き換えます。STEP
              18〜22で作る5本へのリンクです。まだ作っていないSTEPのリンクは404になり、そのSTEPを終えると開けるようになります。
            </p>
            <CodeBlock
              language="tsx"
              title="app/page.tsx"
              code={`import Link from "next/link";

const APPS = [
  { href: "/triage", step: "STEP 18", title: "問い合わせの選別" },
  { href: "/chart", step: "STEP 19", title: "データに合わせて図を選ぶ" },
  { href: "/dashboard", step: "STEP 20", title: "ダッシュボードの自動強調" },
  { href: "/design", step: "STEP 21", title: "デザイン案の探索" },
  { href: "/flight", step: "STEP 22", title: "フライトの自動操縦" },
];

export default function Home() {
  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="mb-2 text-2xl font-bold">jev-apps</h1>
      <p className="mb-6 text-sm opacity-70">
        各STEPで作ったアプリを開きます。まだ作っていないSTEPのリンクは404になります。
      </p>
      <ul className="space-y-2">
        {APPS.map((app) => (
          <li key={app.href}>
            <Link
              href={app.href}
              className="flex items-baseline gap-3 rounded border border-foreground/20 p-3 hover:bg-foreground/5"
            >
              <span className="font-mono text-sm opacity-70">{app.step}</span>
              <span>{app.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}`}
            />
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              3. 実行して確認する
            </h2>
            <CodeBlock
              language="bash"
              title="開発サーバーを起動"
              code={`npm run dev`}
            />
            <p className="text-muted-foreground mt-3 mb-4 leading-relaxed">
              ブラウザでhttp://localhost:3000/triageを開き、問い合わせの文章を入れて「振り分ける」を押します。http://localhost:3000のトップページからもたどれます。APIだけを確かめるときは、curlで送ります。
            </p>
            <CodeBlock
              language="bash"
              title="別のターミナルからPOSTする"
              code={`curl -sS http://localhost:3000/api/triage \\
  -H "Content-Type: application/json" \\
  -d '{"message":"今月の請求が2回引き落とされています。至急確認して返金してください。"}'`}
            />
            <CodeBlock
              language="json"
              title="返ってくる応答（department・confidence・urgent・modelは2026-09-20の実測）"
              code={`{"department":"billing","confidence":1,"urgent":0.79,"route":"auto","model":"jev-1.13.0"}`}
            />
            <p className="text-muted-foreground mt-3 leading-relaxed">
              routeはJevが返す値ではなく、route.tsがlib/triage.tsのdecideで計算した値です。実測の値を当てはめると、confidenceの1はしきい値0.8以上、urgentの0.79は中間の帯（0.3〜0.7）の外なので、autoになります。Jevを呼べなかったときは、ステータス503で
              <code>{`{"error":"判定できなかった","route":"review"}`}</code>
              が返ります。
            </p>
            <p className="text-muted-foreground mt-3 leading-relaxed">
              modelには、指定したjev-latestではなく、実際に使われた版のIDが入ります。応答までの時間は、手元の測定で0.3〜1.0秒でした。
            </p>
            <InfoBox
              type="info"
              title="仕様では形が決まり、実測では確率の値が動く"
            >
              同じ入力を4回送ると、選ばれたラベルは4回とも同じで、確率は0.66〜0.74、confidenceは0.48〜0.61の範囲で動きました（公式Quick
              startの英語の例、2026-09-20、jev-1.13.0）。上の応答と手元の値が少し違っても、誤りではありません。値がしきい値の近くにあると判定が入れ替わり得るので、次の節で中間の帯を人の確認に回します。
            </InfoBox>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-4">
              このページから実際に呼ぶ
            </h3>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              自分のプロジェクトを作る前に、ここから同じ判定を試せます。ボタンを押すと、このサイトのサーバーが上の質問の定義でJevを呼びます。送れるのは文章だけで、質問はサーバー側で固定しています。振り分けはlib/triage.tsのdecideと同じ規則です。応答時間はサーバーがJevの応答を待った時間です。
            </p>
            <JevLiveTriage
              record={RECORDED_RESPONSE}
              recordHref="#recorded-measurements"
              recordLinkLabel="「4. しきい値を自分のデータで決める」"
            />
          </section>

          <section id="recorded-measurements" className="scroll-mt-20">
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <SlidersHorizontal className="text-primary" size={28} />
              4. しきい値を自分のデータで決める
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              架空の問い合わせ12件を、日本語と英語の両方で送りました。担当チームは、答えがはっきりしている10件すべてで期待どおりになり、日本語でも英語でも同じでした。緊急度のnoulは次のように分かれました。
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <caption className="text-left text-muted-foreground mb-2">
                  緊急度のnoul（日本語の入力、2026-09-20、jev-1.13.0で実測）
                </caption>
                <thead className="bg-muted">
                  <tr>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      入力
                    </th>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      noul
                    </th>
                  </tr>
                </thead>
                <tbody className="text-muted-foreground">
                  <tr>
                    <td className="p-3 border-b border-border">
                      本番のAPIが500を返し続けている
                    </td>
                    <td className="p-3 border-b border-border">0.95</td>
                  </tr>
                  <tr>
                    <td className="p-3 border-b border-border">
                      ログインできず業務が止まっている
                    </td>
                    <td className="p-3 border-b border-border">0.93</td>
                  </tr>
                  <tr>
                    <td className="p-3 border-b border-border">
                      請求が2回引き落とされた。至急
                    </td>
                    <td className="p-3 border-b border-border">0.80</td>
                  </tr>
                  <tr>
                    <td className="p-3 border-b border-border">
                      解約したのに今月も請求が来た
                    </td>
                    <td className="p-3 border-b border-border">0.48</td>
                  </tr>
                  <tr>
                    <td className="p-3">
                      料金の質問、急がない不具合、宛名の変更など7件
                    </td>
                    <td className="p-3">0.05〜0.15</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-muted-foreground mt-4 leading-relaxed">
              急ぎの3件と急がない7件の間は大きく開いていて、その間に1件だけ入りました。「解約したのに請求が来た」は、急ぎとも急がないとも読めます。lib/triage.tsが0.3〜0.7を人の確認に回しているのは、この帯に入る入力があるためです。帯の幅は、自分の問い合わせを数十件送って、間に入る件数を見てから決めます。
            </p>
            <InfoBox type="info" title="日本語で使う前に確かめること">
              公式のModelsページに言語ごとの精度の記述はありません。Model changelogはJev 1.14の変更に多言語対応の改善を挙げていますが、日本語の精度は示していません。今回の12件では日本語と英語で担当チームの判定は一致しましたが、選択肢の説明を「billing:
              支払いの問題」のように短くした別の測定では、同じ内容でも英語ではbilling、日本語ではtechnicalになった例がありました。選択肢の説明を具体的に書き、自分のデータで両方の言語の結果を比べてください。
            </InfoBox>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              5. 振り分けの規則を試す
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              まず、しきい値だけを動かしてみます。判定の値は上の実測をそのまま使い、動かすのは2本の線だけです。0.3と0.7を少しずつずらすと、どの問い合わせがどこへ行くかが入れ替わります。数字を決める作業がどういうものか、先に触って確かめてください。
            </p>
            <SliderChallenge
              title="しきい値を動かして、問い合わせの行き先を見る"
              description="上の線を超えたら即時対応、下の線を下回ったら自動で振り分け、間は人が確認します。lib/triage.tsの既定は0.3と0.7です。"
              layout="stacked"
              sliders={[
                {
                  id: "low",
                  label: "下の線（これを下回ったら自動）",
                  min: 0,
                  max: 1,
                  step: 0.01,
                  defaultValue: 0.3,
                },
                {
                  id: "high",
                  label: "上の線（これ以上なら即時対応）",
                  min: 0,
                  max: 1,
                  step: 0.01,
                  defaultValue: 0.7,
                },
              ]}
              render={(v) => {
                const low = v.low;
                const high = v.high;
                // 線が交差したまま結果を出すと、表示した線と行き先の対応が読めない
                if (low > high) {
                  return (
                    <p className="text-sm text-foreground leading-relaxed">
                      下の線が上の線を追い越しています。下の線を
                      {high.toFixed(2)}以下にするか、上の線を{low.toFixed(2)}
                      以上にしてください。
                    </p>
                  );
                }
                // 帯の下端と上端で行き先が変わるなら、7件がどちらへ行くか決められない
                const restBucket = bucketOf(URGENCY_REST.max, low, high);
                const restSplit =
                  bucketOf(URGENCY_REST.min, low, high) !== restBucket;
                const counts: Record<Bucket, number> = {
                  即時対応: 0,
                  人の確認: 0,
                  自動で振り分け: 0,
                };
                for (const r of URGENCY_MEASURED)
                  counts[bucketOf(r.noul, low, high)] += 1;
                if (!restSplit) counts[restBucket] += URGENCY_REST.count;
                return (
                  <div className="w-full">
                    <ul className="space-y-2 mb-4">
                      {URGENCY_MEASURED.map((r) => {
                        const b = bucketOf(r.noul, low, high);
                        return (
                          <li
                            key={r.text}
                            className="flex items-baseline justify-between gap-3 text-sm"
                          >
                            <span className="text-foreground">{r.text}</span>
                            <span className="shrink-0 font-mono tabular-nums text-muted-foreground">
                              {r.noul.toFixed(2)}
                              <span className="ml-2 font-sans font-medium text-primary">
                                {b}
                              </span>
                            </span>
                          </li>
                        );
                      })}
                      <li className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="text-foreground">
                          料金の質問、急がない不具合、宛名の変更など7件
                        </span>
                        <span className="shrink-0 font-mono tabular-nums text-muted-foreground">
                          0.05〜0.15
                          <span className="ml-2 font-sans font-medium text-primary">
                            {restSplit ? "帯をまたぐ" : restBucket}
                          </span>
                        </span>
                      </li>
                    </ul>
                    {restSplit ? (
                      <p className="text-sm text-foreground leading-relaxed">
                        線が0.05〜0.15の帯の中に入りました。この7件は1件ずつの値を記録していないため、どちらへ行くか決められません。帯の中に線を置くなら、まず個別の値を測り直します。
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        即時対応{counts["即時対応"]}件、人の確認
                        {counts["人の確認"]}件、自動で振り分け
                        {counts["自動で振り分け"]}件。
                      </p>
                    )}
                  </div>
                );
              }}
              explanation="0.48の「解約したのに今月も請求が来た」が、線の置き方で3つのどこにでも動きます。急ぎの3件（0.80以上）と急がない7件（0.15以下）の間は空いているので、その帯のどこに線を置くかだけが判断になります。空きが無いデータでは、線を引くより前に質問の書き方を見直します。"
            />
            <CodingChallenge
              title="シミュレーション: 人の確認に回す条件（Jevは呼ばない）"
              description="decideの ___ を埋めて、confidenceが低い判定と、緊急度が中間の判定をreviewに回してください。データは上の実測値です。"
              preview={true}
              initialCode={`// /api/triageが返すのと同じ形の固定データ（シミュレーション用。値は実測）
const results = [
  { text: "請求が2回引き落とされた。至急", department: "billing", confidence: 1, urgent: 0.8 },
  { text: "解約したのに今月も請求が来た", department: "billing", confidence: 1, urgent: 0.48 },
  { text: "決済サービスとの連携が3日失敗している", department: "technical", confidence: 0.53, urgent: 0.92 },
  { text: "いつもありがとうございます", department: "other", confidence: 1, urgent: 0.05 },
];

function decide(r) {
  if (r.confidence < ___) return "review";
  if (r.urgent > 0.3 && r.urgent < 0.7) return "review";
  return "auto";
}

function App() {
  return (
    <ul style={{ fontFamily: "sans-serif", fontSize: 14, paddingLeft: 16 }}>
      {results.map((r) => (
        <li key={r.text} style={{ marginBottom: 8 }}>
          {r.text}
          <div style={{ color: "#555" }}>
            {r.department}・緊急度{r.urgent}・{decide(r) === "review" ? "人が確認" : "自動で振り分け"}
          </div>
        </li>
      ))}
    </ul>
  );
}`}
              answer={`// /api/triageが返すのと同じ形の固定データ（シミュレーション用。値は実測）
const results = [
  { text: "請求が2回引き落とされた。至急", department: "billing", confidence: 1, urgent: 0.8 },
  { text: "解約したのに今月も請求が来た", department: "billing", confidence: 1, urgent: 0.48 },
  { text: "決済サービスとの連携が3日失敗している", department: "technical", confidence: 0.53, urgent: 0.92 },
  { text: "いつもありがとうございます", department: "other", confidence: 1, urgent: 0.05 },
];

function decide(r) {
  if (r.confidence < 0.8) return "review";
  if (r.urgent > 0.3 && r.urgent < 0.7) return "review";
  return "auto";
}

function App() {
  return (
    <ul style={{ fontFamily: "sans-serif", fontSize: 14, paddingLeft: 16 }}>
      {results.map((r) => (
        <li key={r.text} style={{ marginBottom: 8 }}>
          {r.text}
          <div style={{ color: "#555" }}>
            {r.department}・緊急度{r.urgent}・{decide(r) === "review" ? "人が確認" : "自動で振り分け"}
          </div>
        </li>
      ))}
    </ul>
  );
}`}
              hints={[
                "confidenceのしきい値はlib/triage.tsのCONFIDENCE_THRESHOLDと同じ値です。",
              ]}
              keywords={["r.confidence < 0.8"]}
            />
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              6. 規則をテストする
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              振り分けの規則をlibへ分けたので、decideだけをテストできます。テストではJevを呼ばず、確率の値を固定したTriageResultを渡します。Jevの応答は呼ぶたびに少し動くため、同じ入力でもしきい値の近くでは結果が入れ替わり得ます。確かめたいのは「この確率ならこの行き先になる」という規則のほうなので、入力の確率を固定すると、テストは毎回同じ結果になり、キーもネットワークも要りません。値は上の実測から取っています。
            </p>
            <CodeBlock
              language="bash"
              title="vitestを入れる"
              code={`npm i -D vitest`}
            />
            <CodeBlock
              language="ts"
              title="lib/triage.test.ts"
              code={`import { describe, expect, it } from "vitest";
import { decide, type TriageResult } from "./triage";

// Jevは呼ばない。確率を固定して、規則（しきい値）だけを確かめる
describe("decide", () => {
  it("confidenceが高く、緊急度がはっきりしていればauto", () => {
    const result: TriageResult = { department: "billing", confidence: 1, urgent: 0.79 };
    expect(decide(result)).toBe("auto");
  });

  it("confidenceがしきい値より低ければreview", () => {
    const result: TriageResult = { department: "technical", confidence: 0.53, urgent: 0.92 };
    expect(decide(result)).toBe("review");
  });

  it("緊急度が中間の帯（0.3〜0.7）に入ればreview", () => {
    const result: TriageResult = { department: "billing", confidence: 1, urgent: 0.48 };
    expect(decide(result)).toBe("review");
  });
});`}
            />
            <CodeBlock
              language="bash"
              title="テストを実行する"
              code={`npx vitest run`}
            />
            <p className="text-muted-foreground mt-3 leading-relaxed">
              3件とも通れば、0.8と0.3〜0.7の規則が手元のアプリに効いています。しきい値を変えたときは、このテストの期待値も一緒に見直します。テストのファイルは相対パス（./triage）で読み込むので、vitestの設定ファイルを足さなくても動きます。STEP
              23でしきい値を自分のデータで決め直したら、そのデータの値をここに足していくと、規則の変更で行き先が変わったことに気づけます。
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-6">
              確認クイズ
            </h2>
            <Quiz
              question="どのチームにも当てはまらないお礼のメッセージが、confidence 0.99でtechnicalに振り分けられました。最初に直すのはどこですか？"
              options={[
                { label: "confidenceのしきい値を0.995に上げる" },
                {
                  label: "choiceの選択肢に「どれでもない」を足す",
                  correct: true,
                },
                { label: "同じ入力を何度か送って多数決を取る" },
                { label: "timeoutを長くする" },
              ]}
              explanation="Jevは与えた選択肢の中から必ず1つを選びます。当てはまる選択肢が無い入力でもconfidenceは高く出るので、しきい値では防げません。実測では、otherを足すと同じ入力がother（確率1）になりました。"
            />
          </section>

          <section>
            <ReferenceLinks
              links={[
                {
                  title: "TypeSafe AI Docs — Quick start",
                  url: "https://docs.typesafe.ai/introduction/quickstart",
                  description:
                    "問い合わせの振り分けを題材にした公式の最初の例。",
                },
                {
                  title: "TypeSafe AI Docs — Choice",
                  url: "https://docs.typesafe.ai/primitives/choice",
                  description:
                    "選択肢の書き方と、probabilitiesとconfidenceの読み方。",
                },
                {
                  title: "TypeSafe AI Docs — Models",
                  url: "https://docs.typesafe.ai/models",
                  description: "モデルの一覧と、1リクエストの上限。",
                },
              ]}
            />
            <PageSources path="/ai-ml/jev/jev-triage-app" />
          </section>
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
