import { Lightbulb, Hammer, Plane } from "lucide-react";
import { Link } from "wouter";
import CodeBlock from "@/components/CodeBlock";
import CodingChallenge from "@/components/CodingChallenge";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import PageSources from "@/components/PageSources";
import Quiz from "@/components/Quiz";
import ReferenceLinks from "@/components/ReferenceLinks";

/**
 * サンプルアプリのアイデア20
 * STEP 17: Jevセクション
 * - Jevの3つの質問型で「こんなことができる」を20個、概要だけ示す
 * - 講座で実際に作る5本を明示する（STEP 18〜22。jev-appsプロジェクトに順に足していく）
 * - フライトのコラムはSTEP 22とは別の設計例（帰還判断つき）。全文の実装はSTEP 22にある
 */

type QuestionType = "noul" | "choice" | "score";

interface Idea {
  title: string;
  what: string;
  types: QuestionType[];
  buildStep?: number;
  href?: string;
}

interface IdeaGroup {
  group: string;
  ideas: Idea[];
}

const IDEA_GROUPS: IdeaGroup[] = [
  {
    group: "日常生活",
    ideas: [
      {
        title: "家計簿の自動仕分け",
        what: "レシートや明細の1行をカテゴリに仕分け、固定費かどうかと見直す価値を返す。迷ったものだけ自分で直す",
        types: ["choice", "noul", "score"],
      },
      {
        title: "受信トレイの返信要否",
        what: "メールや通知の本文から「今日返すべきか」「誰宛か（自分 / 家族 / 仕事）」を判定し、今日の分だけ並べる",
        types: ["noul", "choice"],
      },
      {
        title: "冷蔵庫の中身から献立の可否",
        what: "手元の食材リストとレシピ候補をstateにし、作れるか・買い足しが要るかを判定して候補を絞る",
        types: ["noul", "score"],
      },
      {
        title: "予定の重なりと移動時間の無理判定",
        what: "カレンダーの隣接する予定と場所を渡し、移動が間に合うか、リスケが要るかを判定して通知する",
        types: ["noul", "score"],
      },
    ],
  },
  {
    group: "デザイナー・クリエイター",
    ideas: [
      {
        title: "UI文言チェッカー",
        what: "ボタン・エラー・空状態の文言を、チームのライティング指針に照らして「そのまま / 直す / 出さない」に分ける",
        types: ["noul", "choice", "score"],
      },
      {
        title: "代替テキストの妥当性採点",
        what: "画像の説明文が「装飾か」「内容を十分に伝えるか」を段階で採点し、a11yレビューの優先順位に使う",
        types: ["score", "noul"],
      },
      {
        title: "データに合わせて図を選ぶ",
        what: "手元のデータを渡すと、折れ線・棒・散布・積み上げ帯のどれで見せるかと、最初に気づくべき点が決まり、画面の図がそれに合わせて切り替わる",
        types: ["choice", "noul"],
        buildStep: 19,
        href: "/ai-ml/jev/jev-chart-picker-app",
      },
      {
        title: "デザインレビュー依頼の振り分け",
        what: "レビュー依頼の文面から、必要な観点（a11y / ビジュアル / 情報設計 / 文言）と急ぎ度を判定して担当を決める",
        types: ["choice", "score"],
      },
      {
        title: "デザイン案の探索",
        what: "ボタンの案をコードが組み合わせで作り、観点ごとに採点して重みを掛け、順位を決める。案を作るのも最後に選ぶのもコードの側",
        types: ["score"],
        buildStep: 21,
        href: "/ai-ml/jev/jev-design-search-app",
      },
    ],
  },
  {
    group: "プロダクト作り・チーム",
    ideas: [
      {
        title: "ユーザーの声の分類ボード",
        what: "レビューやアンケートの自由記述をまとめて「要望 / 不具合 / 使いにくさ / 称賛」に分け、深刻さ順に並べる",
        types: ["choice", "score", "noul"],
      },
      {
        title: "問い合わせの選別",
        what: "メールやチャットの問い合わせから担当チームと緊急度を決め、確信が低いものだけ人の確認に回す",
        types: ["choice", "noul"],
        buildStep: 18,
        href: "/ai-ml/jev/jev-triage-app",
      },
      {
        title: "コードレビューコメントの重要度ラベル",
        what: "コメントを「必須」「提案」「質問」に分け、必須だけをマージ条件に反映する",
        types: ["choice"],
      },
    ],
  },
  {
    group: "医療現場・マーケティング",
    ideas: [
      {
        title: "診療所の受付振り分け",
        what: "Web予約や問い合わせの文面から、診療科の枠・予約の急ぎ度・電話確認の要否を判定する。診断はしない。緊急の兆候は即スタッフへ",
        types: ["noul", "choice", "score"],
      },
      {
        title: "マーケティングの反応分析",
        what: "キャンペーン後の問い合わせ・SNS・アンケートをまとめて評価し、購買意図・段階・態度を集計してキャンペーンを比べ、今日連絡する人を決める",
        types: ["score", "choice", "noul"],
      },
    ],
  },
  {
    group: "運用・開発",
    ideas: [
      {
        title: "ダッシュボードの自動強調",
        what: "20個の指標を1リクエストでまとめて採点し、いま見るべきものを大きく前に出す。データが変われば並びも大きさも組み替わる",
        types: ["score"],
        buildStep: 20,
        href: "/ai-ml/jev/jev-dashboard-app",
      },
      {
        title: "バグ報告の重複らしさと再現性",
        what: "新しい報告が既存の報告と同じ現象か、再現手順が揃っているかを判定して一次確認を減らす",
        types: ["noul", "score"],
      },
      {
        title: "SLO違反の一次判定",
        what: "複数メトリクスの要約から、インシデント宣言が要る状況かどうかと深刻度を判定し、当番への呼び出しを絞る",
        types: ["noul", "score"],
      },
    ],
  },
  {
    group: "ゲーム・LLMとの組み合わせ",
    ideas: [
      {
        title: "フライトの自動操縦",
        what: "地形を避けて目標へ向かう機体の状態をstateにし、次の操作と衝突の危険を繰り返し判定する。帰還判断を足した別の設計例を下のコラムで示す",
        types: ["choice", "noul"],
        buildStep: 22,
        href: "/ai-ml/jev/jev-flight-app",
      },
      {
        title: "LLM回答の公開前チェック",
        what: "下書きが根拠資料と矛盾しないか、断るべき質問でないかを判定し、通過したものだけ送る",
        types: ["noul", "score"],
      },
      {
        title: "FAQで解決できるかの一次判定",
        what: "LLMを呼ぶ前に「既存のヘルプ記事で答えられるか」を判定し、定型応答で済ませる",
        types: ["noul", "choice"],
      },
    ],
  },
];

const TYPE_LABEL: Record<QuestionType, string> = {
  noul: "noul",
  choice: "choice",
  score: "score",
};

export default function JevAppIdeas() {
  let index = 0;
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="mb-4">
          <span className="step-badge">STEP 17</span>
        </div>

        <h1 className="text-3xl md:text-4xl font-extrabold text-foreground mb-6">
          サンプルアプリのアイデア20
        </h1>
        <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
          Jevの3
          つの質問型で何が作れるかを、コードを書く前に一覧で眺めます。各項目は「こんなことができる」の概要だけです。
          このうち5つを、続くSTEP 18〜22で実際に作ります。
        </p>

        <WhyNowBox
          tags={["ユースケース", "noul", "choice", "score", "5本を作る"]}
        >
          <p>
            型が3
            つしかないぶん、「自分の仕事のどこに当てはまるか」は発想の問題になります。
            他人の例を20
            個見ると、自分のサービスの中で「候補が決まっていて、繰り返し、確率で行動を変えられる判断」が見つけやすくなります。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <Hammer className="text-primary" size={28} />
              講座で作る5本
            </h2>
            <p className="text-muted-foreground mb-6 leading-relaxed">
              5本は、構成パターンが重ならないように選んでいます。choiceとnoulを1リクエストで聞く基本形から始め、判断の結果で描画を切り替える形、20件をまとめて採点する形、コードが作った候補をJevが評価関数として採点する形、制御ループの中で判断を繰り返す形へ進みます。5本ともSTEP 18で作るNext.jsプロジェクト「jev-apps」に、
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                lib/
              </code>
              ・
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                app/api/
              </code>
              ・
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                app/
              </code>
              の同じ配置で1本ずつ足していきます。
            </p>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  step: 18,
                  title: "問い合わせの選別",
                  pattern: "基本形: choice + noul",
                  point:
                    "担当チームをchoice、緊急かどうかをnoulで1リクエストに聞く。Route HandlerとReactの画面の基本形をここで作り、確信が低いものと失敗時は人の確認に回す",
                  href: "/ai-ml/jev/jev-triage-app",
                },
                {
                  step: 19,
                  title: "データに合わせて図を選ぶ",
                  pattern: "判断が描画を決める",
                  point:
                    "データから図の種類と強調する点を決め、画面の図がそれに合わせて切り替わる。確信が低いときと失敗時は図を決めず、利用者に選んでもらう",
                  href: "/ai-ml/jev/jev-chart-picker-app",
                },
                {
                  step: 20,
                  title: "ダッシュボードの自動強調",
                  pattern: "20件を一括で採点",
                  point:
                    "20個の指標を1リクエストでscoreにかけ、並びと大きさを組み替える。失敗時は元の並びのまま表示する",
                  href: "/ai-ml/jev/jev-dashboard-app",
                },
                {
                  step: 21,
                  title: "デザイン案の探索",
                  pattern: "生成した候補の評価関数",
                  point:
                    "コードが組み合わせで作ったボタンの案を観点ごとに採点し、重みを掛けて順位を決める。決めきれないときは「決められない」と返す",
                  href: "/ai-ml/jev/jev-design-search-app",
                },
                {
                  step: 22,
                  title: "フライトの自動操縦",
                  pattern: "制御ループの中の判断",
                  point:
                    "飛んでいる間、次の操作と衝突の危険を繰り返し聞く。判断の周期と描画の周期を分け、衝突のような安全の分岐はコードが持つ。失敗時は前回の操作を維持する",
                  href: "/ai-ml/jev/jev-flight-app",
                },
              ].map((app) => (
                <Link key={app.step} href={app.href} className="group block">
                  <div className="rounded-xl border border-border bg-card p-5 h-full hover:shadow-sm transition-shadow">
                    <p className="text-xs font-bold text-primary mb-1">
                      STEP {app.step}
                    </p>
                    <p className="font-bold text-foreground mb-1 group-hover:text-primary transition-colors">
                      {app.title}
                    </p>
                    <p className="text-xs font-medium text-foreground mb-2">
                      {app.pattern}
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {app.point}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <Lightbulb className="text-primary" size={28} />
              アイデア一覧
            </h2>
            <p className="text-muted-foreground mb-6 leading-relaxed">
              各項目の下に、使う質問型を並べています。「講座で作る」と付いた5本は該当ページへ移動できます。
            </p>
            <div className="space-y-8">
              {IDEA_GROUPS.map((g) => (
                <div key={g.group}>
                  <h3 className="text-xl font-bold text-foreground mb-3">
                    {g.group}
                  </h3>
                  <ol className="space-y-2">
                    {g.ideas.map((idea) => {
                      index += 1;
                      return (
                        <li
                          key={idea.title}
                          className="rounded-xl border border-border bg-card p-4"
                        >
                          <div className="flex items-start gap-3">
                            <span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary text-xs font-bold">
                              {index}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2 mb-1">
                                <p className="font-semibold text-foreground">
                                  {idea.title}
                                </p>
                                {idea.buildStep && idea.href && (
                                  <Link
                                    href={idea.href}
                                    className="text-xs font-medium text-primary underline underline-offset-2"
                                  >
                                    講座で作る（STEP {idea.buildStep}）
                                  </Link>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground leading-relaxed">
                                {idea.what}
                              </p>
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {idea.types.map((t) => (
                                  <span
                                    key={t}
                                    className="inline-block px-2 py-0.5 rounded-full text-xs font-mono bg-muted text-foreground border border-border"
                                  >
                                    {TYPE_LABEL[t]}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ))}
            </div>
            <InfoBox type="info" title="自分の題材を選ぶときの見方">
              一覧のどれも「候補が先に決まっている」「同じ形の判断を繰り返す」「確率で行動を変えられる」の
              3条件を満たしています。 自分のサービスで題材を探すときも、この3
              条件を先に確かめてから質問型を選ぶと、Jev
              に向かない仕事（文章を書く、候補を発明する）を避けられます。
            </InfoBox>
          </section>

          {/* コラム: フライトシミュレーターのモックアップ */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <Plane className="text-primary" size={28} />
              コラム: フライトに帰還判断を足す設計例
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              STEP 22のフライトの自動操縦は、地形を避けて目標へ向かう機体に「次の操作（maneuver）」と「衝突の危険（danger）」を聞きます。
              このコラムはそれとは別の設計例で、天候と燃料をstateに足し、「今すぐ基地へ引き返すべきか」も聞く形です。
              同じ題材でも、何を聞くかで質問の組み方が変わることを眺めます。動かせる全文の実装（判断の周期、描画、失敗時に前回の操作を維持する処理）は
              <Link
                href="/ai-ml/jev/jev-flight-app"
                className="text-primary underline underline-offset-2"
              >
                STEP 22
              </Link>
              にあります。
            </p>
            <div className="rounded-xl border border-border bg-card p-6 mb-4">
              <p className="text-sm font-semibold text-foreground mb-3">
                各ティックでJevに渡すもの / 受け取るもの（この設計例の場合）
              </p>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-border bg-muted p-4">
                  <p className="text-xs font-semibold text-foreground mb-2">
                    state（ゲーム側が持っている値の要約）
                  </p>
                  <ul className="text-sm text-muted-foreground space-y-1 font-mono">
                    <li>obstacleAhead: 前方の障害物までの距離</li>
                    <li>weather: 晴れ / 強風 / 雷雨（天候は時間で変わる）</li>
                    <li>fuel: 残燃料の割合</li>
                    <li>distanceHome: 基地までの距離</li>
                  </ul>
                </div>
                <div className="rounded-lg border border-border bg-muted p-4">
                  <p className="text-xs font-semibold text-foreground mb-2">
                    questions
                  </p>
                  <ul className="text-sm text-muted-foreground space-y-1 font-mono">
                    <li>action: choice（hold / climb / descend / turn）</li>
                    <li>returnNow: noul（今すぐ帰還すべきか）</li>
                    <li>risk: score（0安全 〜 2危険）</li>
                  </ul>
                </div>
              </div>
            </div>
            <h3 className="text-xl font-bold text-foreground mt-6 mb-3">
              設計例のRoute Handler
            </h3>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              STEP 22の
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                app/api/flight/route.ts
              </code>
              と重ならないよう、試すときは別のパス
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                app/api/flight-idea/route.ts
              </code>
              に置きます。クライアントはSTEP 18と同じくリクエストの中で作り、ゲームループに合わせて待ち時間を2秒に短くしています。判断が得られないときはholdを返し、ゲーム側は前回の操作を維持します。
            </p>
            <CodeBlock
              language="ts"
              title="app/api/flight-idea/route.ts（STEP 22とは別の設計例）"
              code={`import { TypeSafeClient } from "@typesafe-ai/sdk";

// stateはインデックスシグネチャ付きのオブジェクト型を求めるので、interfaceではなくtypeで書く
type FlightState = {
  obstacleAhead: number; // 前方の障害物までの距離（m）
  weather: "clear" | "wind" | "storm"; // 天候（時間で変わる）
  fuel: number; // 残燃料0〜1
  distanceHome: number; // 基地までの距離（m）
};

const WEATHERS = ["clear", "wind", "storm"];

// ゲームループなので短く待つ。リトライも止める
function createClient() {
  return new TypeSafeClient({ timeout: 2000, retry: { maxRetries: 0 } });
}

function isFlightState(value: unknown): value is FlightState {
  if (typeof value !== "object" || value === null) return false;
  const s = value as Record<string, unknown>;
  return (
    Number.isFinite(s.obstacleAhead) &&
    typeof s.weather === "string" &&
    WEATHERS.includes(s.weather) &&
    Number.isFinite(s.fuel) &&
    Number.isFinite(s.distanceHome)
  );
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!isFlightState(body)) {
    return Response.json(
      { error: "obstacleAhead / weather / fuel / distanceHomeを送る" },
      { status: 400 },
    );
  }
  const state: FlightState = {
    obstacleAhead: body.obstacleAhead,
    weather: body.weather,
    fuel: body.fuel,
    distanceHome: body.distanceHome,
  };
  try {
    const { answers } = await createClient().systemOne({
      state,
      questions: {
        action: {
          type: "choice",
          instructions: "いまの機体を安全に保つための次の操作",
          criteria: {
            hold: "現在の進路と高度を保つ",
            climb: "上昇して障害物や乱気流を越える",
            descend: "降下して悪天候の下に出るか、燃料を節約する",
            turn: "進路を変えて前方の障害物を避ける",
          },
        },
        returnNow: {
          type: "noul",
          instructions: "燃料か天候のために、いますぐ基地へ引き返すべきである",
        },
        risk: {
          type: "score",
          instructions: "いまの状況の危険さ",
          criteria: ["安全", "注意", "危険"],
        },
      },
    });
    return Response.json({
      action: answers.action.choice,
      actionConfidence: answers.action.confidence,
      returnNow: answers.returnNow.noul,
      risk: answers.risk.score,
    });
  } catch (err) {
    console.error(err);
    // 判断が得られないときはholdを返す。ゲーム側は前回の操作を維持してよい
    return Response.json(
      { error: "判断を得られなかった", action: "hold", returnNow: null, risk: null },
      { status: 503 },
    );
  }
}`}
            />
            <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
              jev-appsで
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                npm run dev
              </code>
              を動かしたまま、別のターミナルから状態を1つ送って確かめます。返る値は呼び出しごとに変わります。
            </p>
            <CodeBlock
              language="bash"
              title="ターミナル"
              code={`curl -s -X POST http://localhost:3000/api/flight-idea \\
  -H "Content-Type: application/json" \\
  -d '{"obstacleAhead":700,"weather":"storm","fuel":0.3,"distanceHome":540}'`}
            />
            <CodeBlock
              language="ts"
              title="返る値の型"
              code={`type FlightIdeaResponse =
  | { action: "hold" | "climb" | "descend" | "turn"; actionConfidence: number; returnNow: number; risk: number }
  | { error: string; action: "hold"; returnNow: null; risk: null } // 503のとき
  | { error: string }; // 400のとき（stateの形が違う）`}
            />
            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">
              ブラウザ内シミュレーション
            </h3>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              下はその流れのシミュレーションです。教材のプレビューはAPI
              を呼べないので、Jevの代わりに状態から同じ形の答えを返す関数
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                fakeJev()
              </code>{" "}
              を置いています。本物に差し替えるときは、この関数をRoute Handler
              経由の呼び出しに変えるだけです。 ___
              を埋めると、帰還判断が効いてループが「帰還」で止まります。
            </p>
            <CodingChallenge
              title="シミュレーション: 安全に飛ばして帰還させる"
              description="pilot() の ___ を埋めて、returnNowの確率がRETURN_AT以上のときに 'return_home' を返すようにしてください。プレビューには各ティックの状態と判断が表示されます。"
              preview={true}
              initialCode={`// 天候と障害物が変わっていく6ティック分の状態（ゲーム側から来る想定）
const ticks = [
  { t: 1, obstacleAhead: 900, weather: "clear", fuel: 0.9, distanceHome: 400 },
  { t: 2, obstacleAhead: 300, weather: "clear", fuel: 0.8, distanceHome: 450 },
  { t: 3, obstacleAhead: 120, weather: "wind", fuel: 0.7, distanceHome: 500 },
  { t: 4, obstacleAhead: 800, weather: "storm", fuel: 0.6, distanceHome: 520 },
  { t: 5, obstacleAhead: 700, weather: "storm", fuel: 0.3, distanceHome: 540 },
  { t: 6, obstacleAhead: 600, weather: "wind", fuel: 0.2, distanceHome: 560 },
];

const RETURN_AT = 0.5;

// Jevの代わり。本物はRoute Handler経由でclient.systemOne() を呼ぶ
function fakeJev(s) {
  const danger = (s.obstacleAhead < 200 ? 0.5 : 0) + (s.weather === "storm" ? 0.4 : s.weather === "wind" ? 0.15 : 0);
  const action = s.obstacleAhead < 200 ? "climb" : s.weather === "storm" ? "descend" : "hold";
  const returnP = Math.min(1, (s.fuel < 0.35 ? 0.6 : 0) + (s.weather === "storm" ? 0.3 : 0));
  return {
    action: { type: "choice", choice: action, confidence: 0.85, probabilities: {} },
    returnNow: { type: "noul", noul: returnP },
    risk: { type: "score", score: Math.min(2, danger * 2), confidence: 0.8 },
  };
}

function pilot(answers) {
  if (answers.returnNow.___ >= RETURN_AT) return "return_home";
  return answers.action.choice;
}

function App() {
  const rows = [];
  for (const s of ticks) {
    const a = fakeJev(s);
    const cmd = pilot(a);
    rows.push({ ...s, cmd, risk: a.risk.score, returnP: a.returnNow.noul });
    if (cmd === "return_home") break;
  }
  const last = rows[rows.length - 1];
  return (
    <div style={{ fontFamily: "sans-serif" }}>
      <table style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr><th>tick</th><th>障害物</th><th>天候</th><th>燃料</th><th>危険度</th><th>帰還確率</th><th>操作</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.t}>
              <td style={{ padding: 4 }}>{r.t}</td>
              <td style={{ padding: 4 }}>{r.obstacleAhead}m</td>
              <td style={{ padding: 4 }}>{r.weather}</td>
              <td style={{ padding: 4 }}>{Math.round(r.fuel * 100)}%</td>
              <td style={{ padding: 4 }}>{r.risk.toFixed(1)}</td>
              <td style={{ padding: 4 }}>{Math.round(r.returnP * 100)}%</td>
              <td style={{ padding: 4, fontWeight: 600 }}>{r.cmd}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>{last.cmd === "return_home" ? "帰還を開始しました" : "まだ飛行中です（帰還判断が効いていません）"}</p>
    </div>
  );
}`}
              answer={`// 天候と障害物が変わっていく6ティック分の状態（ゲーム側から来る想定）
const ticks = [
  { t: 1, obstacleAhead: 900, weather: "clear", fuel: 0.9, distanceHome: 400 },
  { t: 2, obstacleAhead: 300, weather: "clear", fuel: 0.8, distanceHome: 450 },
  { t: 3, obstacleAhead: 120, weather: "wind", fuel: 0.7, distanceHome: 500 },
  { t: 4, obstacleAhead: 800, weather: "storm", fuel: 0.6, distanceHome: 520 },
  { t: 5, obstacleAhead: 700, weather: "storm", fuel: 0.3, distanceHome: 540 },
  { t: 6, obstacleAhead: 600, weather: "wind", fuel: 0.2, distanceHome: 560 },
];

const RETURN_AT = 0.5;

// Jevの代わり。本物はRoute Handler経由でclient.systemOne() を呼ぶ
function fakeJev(s) {
  const danger = (s.obstacleAhead < 200 ? 0.5 : 0) + (s.weather === "storm" ? 0.4 : s.weather === "wind" ? 0.15 : 0);
  const action = s.obstacleAhead < 200 ? "climb" : s.weather === "storm" ? "descend" : "hold";
  const returnP = Math.min(1, (s.fuel < 0.35 ? 0.6 : 0) + (s.weather === "storm" ? 0.3 : 0));
  return {
    action: { type: "choice", choice: action, confidence: 0.85, probabilities: {} },
    returnNow: { type: "noul", noul: returnP },
    risk: { type: "score", score: Math.min(2, danger * 2), confidence: 0.8 },
  };
}

function pilot(answers) {
  if (answers.returnNow.noul >= RETURN_AT) return "return_home";
  return answers.action.choice;
}

function App() {
  const rows = [];
  for (const s of ticks) {
    const a = fakeJev(s);
    const cmd = pilot(a);
    rows.push({ ...s, cmd, risk: a.risk.score, returnP: a.returnNow.noul });
    if (cmd === "return_home") break;
  }
  const last = rows[rows.length - 1];
  return (
    <div style={{ fontFamily: "sans-serif" }}>
      <table style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr><th>tick</th><th>障害物</th><th>天候</th><th>燃料</th><th>危険度</th><th>帰還確率</th><th>操作</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.t}>
              <td style={{ padding: 4 }}>{r.t}</td>
              <td style={{ padding: 4 }}>{r.obstacleAhead}m</td>
              <td style={{ padding: 4 }}>{r.weather}</td>
              <td style={{ padding: 4 }}>{Math.round(r.fuel * 100)}%</td>
              <td style={{ padding: 4 }}>{r.risk.toFixed(1)}</td>
              <td style={{ padding: 4 }}>{Math.round(r.returnP * 100)}%</td>
              <td style={{ padding: 4, fontWeight: 600 }}>{r.cmd}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>{last.cmd === "return_home" ? "帰還を開始しました" : "まだ飛行中です（帰還判断が効いていません）"}</p>
    </div>
  );
}`}
              hints={["noulの答えはreturnNow.noulに0〜1で入ります"]}
              keywords={["returnNow.noul"]}
            />
            <InfoBox type="info" title="本物で動かすときの注意">
              ゲームループは1
              秒に何十回も回るので、毎フレーム呼ぶとリクエスト数と料金が伸びます。数フレームに
              1回、または状態が大きく変わったときだけ呼び、
              間はゲーム側のルール（前回の判断を維持する）で埋めます。呼び出しは
              STEP 14のとおりサーバー経由にし、ブラウザからキーを使いません。
              判断の周期の決め方と、衝突のような安全の分岐をコードに持たせる書き方は
              STEP 22で扱います。帰還判断のしきい値（RETURN_AT）は、STEP 23のしきい値を実データで決める手順で、記録したプレイログから決めます。
            </InfoBox>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-6">
              理解度チェック
            </h2>
            <Quiz
              question="「レビュー投稿に『配送』『品質』『価格』のタグを付ける（複数当てはまり得る）」に向く質問の組み方は？"
              options={[
                { label: "choiceでタグを1つ選ばせる" },
                {
                  label: "タグごとにnoulを置き、しきい値以上のものを採用する",
                  correct: true,
                },
                { label: "scoreで3段階に採点する" },
                { label: "LLMに自由記述で書かせる" },
              ]}
              explanation="choiceは1つしか選べません。同時に当てはまり得るタグは、タグごとのnoulにして確率で採否を決めます（STEP 16の内容）。"
            />
          </section>

          <section>
            <ReferenceLinks
              links={[
                {
                  title: "TypeSafe AI Docs — System One",
                  url: "https://docs.typesafe.ai/concepts/system-one",
                  description: "stateとquestionsを渡して型付きの答えを受け取る呼び出しの考え方。",
                },
                {
                  title: "TypeSafe AI Docs — choice",
                  url: "https://docs.typesafe.ai/primitives/choice",
                  description: "決まった選択肢から1つを選ぶ質問型。",
                },
                {
                  title: "TypeSafe AI Docs — Intent routing",
                  url: "https://docs.typesafe.ai/patterns/probability-routing",
                  description: "判断の結果で処理の行き先を分ける組み立て方。",
                },
                {
                  title: "TypeSafe AI Docs — Confidence",
                  url: "https://docs.typesafe.ai/confidence",
                  description: "確信が低いときに何に任せるかの考え方。",
                },
                {
                  title: "Three.jsドキュメント",
                  url: "https://threejs.org/docs/",
                  description: "STEP 22の再生で使う3D描画ライブラリ。機体の描画をThree.jsのシーンに置き換えるときに参照する。",
                },
              ]}
            />
            <PageSources path="/ai-ml/jev/jev-app-ideas" />
          </section>
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
