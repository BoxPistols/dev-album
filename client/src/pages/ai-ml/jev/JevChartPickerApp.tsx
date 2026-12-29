import { BarChart3, LayoutPanelTop, Server, Ruler } from "lucide-react";
import CodeBlock from "@/components/CodeBlock";
import CodePreview from "@/components/CodePreview";
import CodingChallenge from "@/components/CodingChallenge";
import SliderChallenge from "@/components/SliderChallenge";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import StepBadge from "@/components/StepBadge";
import Quiz from "@/components/Quiz";
import ReferenceLinks from "@/components/ReferenceLinks";

/**
 * サンプルアプリ2: データに合わせて図を選ぶ
 * STEP 19: Jevセクション
 * - 判断の結果で画面の描画が切り替わる題材。分類して終わりにしない
 * - 要約はコードが計算し、Jevは「どの図か」「何を強調するか」だけを決める
 * - 質問を1問1事に分けると何に反応しているかが見える、を実測で示す
 * - 数値は2026-09-20にjev-1.13.0を実際に呼んで得たもの
 */

/**
 * 注意書きの判定（2026-09-20、jev-1.13.0で実測）。
 * combinedは「点が少ない、または偏りが強い」の1問、fewとskewは2問に分けた場合。
 * wantは、ページ本文が「注意書きが要る」と読んだデータかどうか。
 */
const WARNING_MEASURED = [
  { name: "月次の売上12点", combined: 0.72, few: 0.18, skew: 0.55, want: true },
  {
    name: "カテゴリ別の件数6件",
    combined: 0.84,
    few: 0.59,
    skew: 0.81,
    want: true,
  },
  {
    name: "四半期×セグメント",
    combined: 0.65,
    few: 0.18,
    skew: 0.2,
    want: false,
  },
  {
    name: "3点しかないデータ",
    combined: 0.92,
    few: 0.62,
    skew: 0.58,
    want: true,
  },
];

export default function JevChartPickerApp() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="mb-4">
          <StepBadge />
        </div>

        <h1 className="text-3xl md:text-4xl font-extrabold text-foreground mb-6">
          サンプルアプリ2: データに合わせて図を選ぶ
        </h1>
        <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
          手元のデータを渡すと、折れ線・棒・散布・積み上げ帯のどれで見せるかと、読み手が最初に気づくべき点をJevが決め、画面の図がそれに合わせて切り替わります。判断の結果が、文字ではなく見た目に出るアプリです。
        </p>

        <WhyNowBox
          tags={["可視化", "choice", "noul", "描画の切り替え", "実測値つき"]}
        >
          <p>
            どの図で見せるかは、データの形が決まれば大体決まります。点の数、列の種類、外れ値の有無を数えるところまではコードでできますが、「この形ならこの図」「ここを先に見せるべき」は基準を書き切れません。人が数秒で決められて、コードには書きにくい判断が残ります。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">0. 前提</h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              STEP
              18で作ったjev-appsプロジェクトに、3つのファイルを足します。.env.localのTYPESAFE_API_KEYと、app/page.tsxの/chartへのリンクはSTEP 18で用意済みです。
            </p>
            <h3 className="text-lg font-bold text-foreground mb-3">作るファイル</h3>
            <ul className="list-disc pl-6 space-y-1 text-muted-foreground mb-4">
              <li>
                <code className="text-sm bg-muted px-1.5 py-0.5 rounded mx-1">lib/chart.ts</code>
                型、要約、質問、判断を描画の計画に変える関数（Jevを呼ばない純粋な処理）
              </li>
              <li>
                <code className="text-sm bg-muted px-1.5 py-0.5 rounded mx-1">app/api/chart/route.ts</code>
                POSTを受けてJevを呼ぶRoute Handler
              </li>
              <li>
                <code className="text-sm bg-muted px-1.5 py-0.5 rounded mx-1">app/chart/page.tsx</code>
                データを選んで送り、返った計画を表示する画面
              </li>
            </ul>
            <InfoBox type="info" title="図は渡さず、要約を渡す">
              Jevは画像も受け取りますが、専用のヘッダーを付けて使う実験的な機能で、公式ドキュメントは本番向けの水準にはまだ達していないとしています（2026年12月時点）。このアプリでは、画面を見せて「この図は読みやすいか」を聞く代わりに、コードが計算した要約を渡して「この形のデータに合う図はどれか」を聞きます。描くのはコードの仕事です。
            </InfoBox>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <Ruler className="text-primary" size={28} />
              1. 要約はコードが計算する
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              点の数、最小と最大、標準偏差、外れ値の個数は、数えれば分かります。数え上げはコードの仕事で、モデルに任せる部分ではありません。Jevに渡すのは、その要約です。
            </p>
            <CodeBlock
              language="ts"
              title="lib/chart.ts（抜粋: 要約の部分。ファイル全文は3で載せる）"
              code={`/** 要約はコードが計算する。数え上げと統計をモデルに任せない */
export function summarize(rows: Row[], fields: Record<string, FieldKind>): Summary {
  const summary: Summary = { 行数: rows.length };
  const columns: Summary = {};
  for (const [key, kind] of Object.entries(fields)) {
    if (kind === "number") {
      const values = rows.map((r) => Number(r[key])).filter(Number.isFinite);
      const sorted = [...values].sort((a, b) => a - b);
      const at = (p: number) =>
        sorted[Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1)))];
      const mean = values.reduce((a, b) => a + b, 0) / values.length;
      const iqr = at(0.75) - at(0.25);
      columns[key] = {
        種類: "数値",
        n: values.length,
        min: sorted[0],
        max: sorted[sorted.length - 1],
        mean: Number(mean.toFixed(2)),
        outliers: values.filter(
          (v) => v > at(0.75) + 1.5 * iqr || v < at(0.25) - 1.5 * iqr,
        ).length,
      };
    } else if (kind === "time") {
      columns[key] = {
        種類: "時間の並び",
        最初: String(rows[0]?.[key] ?? ""),
        最後: String(rows[rows.length - 1]?.[key] ?? ""),
        点の数: rows.length,
      };
    } else {
      const uniq = [...new Set(rows.map((r) => String(r[key])))];
      columns[key] = { 種類: "区分", 値の数: uniq.length, 値: uniq.slice(0, 6) };
    }
  }
  summary.列 = columns;
  return summary;
}`}
            />
            <p className="text-muted-foreground mt-4 leading-relaxed">
              月次の売上12件を渡すと、要約はこうなります。この形がstateです。
            </p>
            <CodeBlock
              language="json"
              title="Jevに渡すstate（実際に送ったもの）"
              code={`{"行数":12,"列":{
  "month":{"種類":"時間の並び","最初":"2025-10","最後":"2026-09","点の数":12},
  "sales":{"種類":"数値","n":12,"min":610,"max":980,"mean":892.5,"outliers":1}}}`}
            />
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              2. 質問は1問につき1つのことだけ聞く
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              最初は注意書きの判定を「点の数が少ない、または偏りが強く、この図から結論を出すのは危うい」という1問で聞いていました。5つのデータで試すと、すべて0.65以上になり、どのデータも危ういという結果になりました。質問を2つに分けると、何に反応していたのかが分かります。
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <caption className="text-left text-muted-foreground mb-2">
                  同じデータに、まとめて1問で聞いた場合と、2問に分けた場合（2026-09-20、jev-1.13.0で実測）
                </caption>
                <thead className="bg-muted">
                  <tr>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      データ
                    </th>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      まとめて1問
                    </th>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      点が少ない
                    </th>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      偏り
                    </th>
                  </tr>
                </thead>
                <tbody className="text-muted-foreground">
                  <tr>
                    <td className="p-3 border-b border-border">
                      月次の売上12点
                    </td>
                    <td className="p-3 border-b border-border">0.72</td>
                    <td className="p-3 border-b border-border">0.18</td>
                    <td className="p-3 border-b border-border">0.55</td>
                  </tr>
                  <tr>
                    <td className="p-3 border-b border-border">
                      カテゴリ別の件数6件
                    </td>
                    <td className="p-3 border-b border-border">0.84</td>
                    <td className="p-3 border-b border-border">0.59</td>
                    <td className="p-3 border-b border-border">0.81</td>
                  </tr>
                  <tr>
                    <td className="p-3 border-b border-border">
                      四半期×セグメント
                    </td>
                    <td className="p-3 border-b border-border">0.65</td>
                    <td className="p-3 border-b border-border">0.18</td>
                    <td className="p-3 border-b border-border">0.20</td>
                  </tr>
                  <tr>
                    <td className="p-3">3点しかないデータ</td>
                    <td className="p-3">0.92</td>
                    <td className="p-3">0.62</td>
                    <td className="p-3">0.58</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-muted-foreground mt-4 leading-relaxed">
              月次の売上は、点の数では0.18、偏りでは0.55でした。まとめて聞いたときの0.72は、点の数ではなく偏りのほうに反応していたと分かります。四半期のデータは、分ければどちらも低く、注意書きは要りません。
            </p>
            <SliderChallenge
              title="しきい値を1本動かして、2つの聞き方を並べる"
              description="注意書きを出す線を動かします。左は「まとめて1問」の値、右は2問に分けたときの高いほうの値で判定します。狙いは、四半期だけ注意書きを出さないことです。"
              layout="stacked"
              sliders={[
                {
                  id: "t",
                  label: "注意書きを出す線",
                  min: 0,
                  max: 1,
                  step: 0.01,
                  defaultValue: 0.5,
                },
              ]}
              render={(v) => {
                const t = v.t;
                const rows = WARNING_MEASURED.map((d) => {
                  const split = Math.max(d.few, d.skew);
                  return {
                    ...d,
                    combinedWarn: d.combined >= t,
                    splitWarn: split >= t,
                    reason: d.skew >= d.few ? "偏り" : "点が少ない",
                  };
                });
                const combinedOk = rows.every((r) => r.combinedWarn === r.want);
                const splitOk = rows.every((r) => r.splitWarn === r.want);
                return (
                  <div className="w-full">
                    <div
                      className="overflow-x-auto"
                      tabIndex={0}
                      role="region"
                      aria-label="データごとの、1問で聞いた場合と2問に分けた場合の判定"
                    >
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-muted-foreground">
                            <th scope="col" className="pb-2 font-medium">
                              データ
                            </th>
                            <th scope="col" className="pb-2 font-medium">
                              まとめて1問
                            </th>
                            <th scope="col" className="pb-2 font-medium">
                              2問に分けた
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((r) => (
                            <tr key={r.name} className="border-t border-border">
                              <th
                                scope="row"
                                className="py-2 pr-3 text-left font-normal text-foreground"
                              >
                                {r.name}
                                <span className="block text-xs text-muted-foreground">
                                  {r.want
                                    ? "注意書きが要る"
                                    : "注意書きは要らない"}
                                </span>
                              </th>
                              <td className="py-2 pr-3 font-mono tabular-nums text-muted-foreground">
                                {r.combined.toFixed(2)}
                                <span className="ml-2 font-sans text-foreground">
                                  {r.combinedWarn ? "出す" : "出さない"}
                                </span>
                              </td>
                              <td className="py-2 font-mono tabular-nums text-muted-foreground">
                                {Math.max(r.few, r.skew).toFixed(2)}
                                <span className="ml-2 font-sans text-foreground">
                                  {r.splitWarn
                                    ? `出す（${r.reason}）`
                                    : "出さない"}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
                      この線での結果: まとめて1問は
                      {combinedOk ? "狙いどおり" : "狙いと違う"}
                      、2問に分けた場合は
                      {splitOk ? "狙いどおり" : "狙いと違う"}。
                    </p>
                  </div>
                );
              }}
              explanation="狙いどおりになる線の幅が違います。まとめて1問では0.65より上、0.72以下の0.07しかありません。2問に分けると0.20より上、0.55以下で0.35あります。幅が狭いほど、データが少し変わっただけで結果がひっくり返ります。さらに、まとめて聞いた値が高いときは、点の数と偏りのどちらに反応したのかが読めません。"
            />
            <CodeBlock
              language="ts"
              title="lib/chart.ts（抜粋: 質問の定義。ファイル全文は3で載せる）"
              code={`/** Jevへの質問。リテラルで書くと、答えの型をSDKが推論できる */
export const QUESTIONS = {
  chart: {
    type: "choice",
    instructions: "この要約のデータを1枚で見せるとき、最も適した図",
    criteria: {
      line: "時間に沿った推移を見せる折れ線",
      bar: "区分ごとの大きさを比べる棒",
      scatter: "2つの数値の関係を見せる散布図",
      stacked: "区分の構成比の移り変わりを見せる積み上げ帯",
      table: "図にせず表のまま出す",
    },
  },
  emphasis: {
    type: "choice",
    instructions: "読み手が最初に気づくべき点",
    criteria: {
      latest: "直近の変化",
      max: "最も大きい値",
      outlier: "外れ値",
      gap: "群どうしの差",
      none: "特に強調すべき点はない",
    },
  },
  // 質問は1つのことだけを聞く。2つの条件を1問にまとめると、
  // どちらで高いのか分からなくなる
  few: { type: "noul", instructions: "点の数が少なすぎて、この図から傾向を読み取れない" },
  skewed: { type: "noul", instructions: "一部の値に偏っていて、図の縮尺が他の値を潰す" },
} as const;`}
            />
            <InfoBox
              type="warning"
              title="質問を動的に組み立てると型が効かなくなる"
            >
              質問をObject.fromEntriesで作ると、キーの型がstringに広がり、答えの型をSDKが推論できなくなります。answers.chart.choiceが型エラーになるので、質問はリテラルで書き、as constを付けます。図の種類（ChartKind）と強調（Emphasis）の型も、この定義から取り出します。
            </InfoBox>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <Server className="text-primary" size={28} />
              3. 判断を「何を描くか」に翻訳する
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              Jevが返すのは選ばれたラベルと確率です。それを画面の指示に変えるのはコードの仕事で、しきい値も文言もこちら側に置きます。confidenceが低いときは図を決めず、人に選んでもらいます。中心になるのは、答えを詰め直したDecisionと、画面に渡すPlanの2つの型です。
            </p>
            <CodeBlock
              language="ts"
              title="lib/chart.ts（抜粋: 判断を描画の計画に変える）"
              code={`/** Jevの答えを、コードが扱いやすい形に詰め直したもの */
export type Decision = {
  chart: ChartKind;
  chartConfidence: number;
  emphasis: Emphasis;
  emphasisConfidence: number;
  few: number;
  skewed: number;
};

/** 画面に渡す描画の計画。"ask"は図を決めず人に選んでもらう */
export type Plan = {
  chart: ChartKind | "ask";
  emphasis: Emphasis;
  notes: string[];
};

/** confidenceが低い判定は、図を決めずに人へ渡す */
export const CHART_CONFIDENCE_MIN = 0.6;
/** 注意書きを出すしきい値。手元の測定で、点が3件のデータが0.62だった */
export const CAUTION_MIN = 0.6;

/** 判断が取れなかったときの計画。表は出せるので、図の選択だけを人に渡す */
export const FALLBACK_PLAN: Plan = { chart: "ask", emphasis: "none", notes: [] };

export function planFrom(decision: Decision): Plan {
  const notes: string[] = [];
  if (decision.few >= CAUTION_MIN) notes.push("点の数が少ないため、傾向としては読まない");
  if (decision.skewed >= CAUTION_MIN) notes.push("一部の値に偏っている。縮尺に注意する");
  return {
    chart: decision.chartConfidence >= CHART_CONFIDENCE_MIN ? decision.chart : "ask",
    emphasis:
      decision.emphasisConfidence >= CHART_CONFIDENCE_MIN ? decision.emphasis : "none",
    notes,
  };
}`}
            />
            <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
              ここまでの抜粋をまとめた全文です。このままlib/chart.tsとして保存します。受け取った本文の形を確かめるisChartRequestと、強調する点の位置を決めるhotIndexも入っています。
            </p>
            <CodeBlock
              language="ts"
              title="lib/chart.ts（全文）"
              code={`export type FieldKind = "number" | "time" | "category";
export type Row = Record<string, string | number>;

/** /api/chartに送る本文。fieldsは列名と、その列の種類 */
export type ChartRequest = {
  rows: Row[];
  fields: Record<string, FieldKind>;
};

/** stateに渡せる形。SDKのEntryTypeと同じ範囲に収める */
export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type Summary = { [key: string]: JsonValue };

const FIELD_KINDS: readonly string[] = ["number", "time", "category"];

/** 受け取った本文の形を確かめる。崩れていたらroute.tsが400を返す */
export function isChartRequest(value: unknown): value is ChartRequest {
  if (typeof value !== "object" || value === null) return false;
  const { rows, fields } = value as { rows?: unknown; fields?: unknown };
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > 500) return false;
  if (!rows.every((r) => typeof r === "object" && r !== null && !Array.isArray(r))) {
    return false;
  }
  if (typeof fields !== "object" || fields === null || Array.isArray(fields)) return false;
  const kinds = Object.values(fields);
  return kinds.length > 0 && kinds.every((k) => FIELD_KINDS.includes(String(k)));
}

/** 要約はコードが計算する。数え上げと統計をモデルに任せない */
export function summarize(rows: Row[], fields: Record<string, FieldKind>): Summary {
  const summary: Summary = { 行数: rows.length };
  const columns: Summary = {};
  for (const [key, kind] of Object.entries(fields)) {
    if (kind === "number") {
      const values = rows.map((r) => Number(r[key])).filter(Number.isFinite);
      const sorted = [...values].sort((a, b) => a - b);
      const at = (p: number) =>
        sorted[Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1)))];
      const mean = values.reduce((a, b) => a + b, 0) / values.length;
      const iqr = at(0.75) - at(0.25);
      columns[key] = {
        種類: "数値",
        n: values.length,
        min: sorted[0],
        max: sorted[sorted.length - 1],
        mean: Number(mean.toFixed(2)),
        outliers: values.filter(
          (v) => v > at(0.75) + 1.5 * iqr || v < at(0.25) - 1.5 * iqr,
        ).length,
      };
    } else if (kind === "time") {
      columns[key] = {
        種類: "時間の並び",
        最初: String(rows[0]?.[key] ?? ""),
        最後: String(rows[rows.length - 1]?.[key] ?? ""),
        点の数: rows.length,
      };
    } else {
      const uniq = [...new Set(rows.map((r) => String(r[key])))];
      columns[key] = { 種類: "区分", 値の数: uniq.length, 値: uniq.slice(0, 6) };
    }
  }
  summary.列 = columns;
  return summary;
}

/** Jevへの質問。リテラルで書くと、答えの型をSDKが推論できる */
export const QUESTIONS = {
  chart: {
    type: "choice",
    instructions: "この要約のデータを1枚で見せるとき、最も適した図",
    criteria: {
      line: "時間に沿った推移を見せる折れ線",
      bar: "区分ごとの大きさを比べる棒",
      scatter: "2つの数値の関係を見せる散布図",
      stacked: "区分の構成比の移り変わりを見せる積み上げ帯",
      table: "図にせず表のまま出す",
    },
  },
  emphasis: {
    type: "choice",
    instructions: "読み手が最初に気づくべき点",
    criteria: {
      latest: "直近の変化",
      max: "最も大きい値",
      outlier: "外れ値",
      gap: "群どうしの差",
      none: "特に強調すべき点はない",
    },
  },
  // 質問は1つのことだけを聞く。2つの条件を1問にまとめると、
  // どちらで高いのか分からなくなる
  few: { type: "noul", instructions: "点の数が少なすぎて、この図から傾向を読み取れない" },
  skewed: { type: "noul", instructions: "一部の値に偏っていて、図の縮尺が他の値を潰す" },
} as const;

export type ChartKind = keyof typeof QUESTIONS.chart.criteria;
export type Emphasis = keyof typeof QUESTIONS.emphasis.criteria;

/** Jevの答えを、コードが扱いやすい形に詰め直したもの */
export type Decision = {
  chart: ChartKind;
  chartConfidence: number;
  emphasis: Emphasis;
  emphasisConfidence: number;
  few: number;
  skewed: number;
};

/** 画面に渡す描画の計画。"ask"は図を決めず人に選んでもらう */
export type Plan = {
  chart: ChartKind | "ask";
  emphasis: Emphasis;
  notes: string[];
};

/** confidenceが低い判定は、図を決めずに人へ渡す */
export const CHART_CONFIDENCE_MIN = 0.6;
/** 注意書きを出すしきい値。手元の測定で、点が3件のデータが0.62だった */
export const CAUTION_MIN = 0.6;

/** 判断が取れなかったときの計画。表は出せるので、図の選択だけを人に渡す */
export const FALLBACK_PLAN: Plan = { chart: "ask", emphasis: "none", notes: [] };

export function planFrom(decision: Decision): Plan {
  const notes: string[] = [];
  if (decision.few >= CAUTION_MIN) notes.push("点の数が少ないため、傾向としては読まない");
  if (decision.skewed >= CAUTION_MIN) notes.push("一部の値に偏っている。縮尺に注意する");
  return {
    chart: decision.chartConfidence >= CHART_CONFIDENCE_MIN ? decision.chart : "ask",
    emphasis:
      decision.emphasisConfidence >= CHART_CONFIDENCE_MIN ? decision.emphasis : "none",
    notes,
  };
}

/** 強調する点の位置。gapとnoneは1点に絞らないので-1を返す */
export function hotIndex(values: number[], emphasis: Emphasis): number {
  if (values.length === 0) return -1;
  if (emphasis === "latest") return values.length - 1;
  if (emphasis === "max") return values.indexOf(Math.max(...values));
  if (emphasis === "outlier") {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    let far = 0;
    values.forEach((v, i) => {
      if (Math.abs(v - mean) > Math.abs(values[far] - mean)) far = i;
    });
    return far;
  }
  return -1;
}`}
            />
            <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
              Route Handlerは、STEP
              18と同じ形にそろえます。クライアントはリクエストの中で作り、本文の形が崩れていれば400、Jevの呼び出しが失敗したら503と一緒に
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded mx-1">plan.chart: &quot;ask&quot;</code>
              を返します。判断が取れなくても表は出せるので、図の選択だけを人に渡すのがこのアプリのフェイルセーフです。
            </p>
            <CodeBlock
              language="ts"
              title="app/api/chart/route.ts（全文）"
              code={`import { TypeSafeClient } from "@typesafe-ai/sdk";
import {
  FALLBACK_PLAN,
  QUESTIONS,
  isChartRequest,
  planFrom,
  summarize,
  type Decision,
} from "@/lib/chart";

// timeoutは1回あたりの値。リトライを止めて、待ち時間の上限を5秒にする
function createClient() {
  return new TypeSafeClient({ timeout: 5000, retry: { maxRetries: 0 } });
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!isChartRequest(body)) {
    return Response.json(
      { error: "rowsは1〜500件の配列、fieldsは列名とnumber / time / categoryの組で送る" },
      { status: 400 },
    );
  }
  // 要約はコードが計算し、Jevにはその要約だけを渡す
  const state = summarize(body.rows, body.fields);
  try {
    const response = await createClient().systemOne({ state, questions: QUESTIONS });
    const { chart, emphasis, few, skewed } = response.answers;
    const decision: Decision = {
      chart: chart.choice,
      chartConfidence: chart.confidence,
      emphasis: emphasis.choice,
      emphasisConfidence: emphasis.confidence,
      few: few.noul,
      skewed: skewed.noul,
    };
    return Response.json({ decision, plan: planFrom(decision), state, model: response.model });
  } catch (err) {
    // 判断が取れなくても表は出せる。原因はログに残し、図の選択だけを人に渡す
    console.error(err);
    return Response.json({ error: "判定できなかった", plan: FALLBACK_PLAN }, { status: 503 });
  }
}`}
            />
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <LayoutPanelTop className="text-primary" size={28} />
              4. 画面を作る
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              STEP
              18の画面と同じ作りです。データの例を選ぶか、JSONを直接書き換えて/api/chartへPOSTし、返った計画（図の種類、強調、注意書き）を表示します。値は横棒で並べ、強調する点は濃い色と「←強調」の文字の両方で示します。503や400のとき、サーバーに届かなかったときは、図を「決めない（人が選ぶ）」として見せます。
            </p>
            <CodeBlock
              language="tsx"
              title="app/chart/page.tsx（全文）"
              code={`"use client";

import { useState } from "react";
import {
  hotIndex,
  isChartRequest,
  type ChartKind,
  type ChartRequest,
  type Decision,
  type Emphasis,
  type Plan,
} from "@/lib/chart";

type ChartResponse = { decision: Decision; plan: Plan; model: string };
type ChartError = { error: string; plan?: Plan };

const CHART_LABELS: Record<ChartKind | "ask", string> = {
  line: "折れ線",
  bar: "棒",
  scatter: "散布図",
  stacked: "積み上げ帯",
  table: "表のまま",
  ask: "決めない（人が選ぶ）",
};

const EMPHASIS_LABELS: Record<Emphasis, string> = {
  latest: "直近の変化",
  max: "最も大きい値",
  outlier: "外れ値",
  gap: "群どうしの差",
  none: "特になし",
};

const SALES = [820, 860, 910, 880, 900, 940, 930, 960, 980, 950, 970, 610];
const MONTHS = ["2025-10", "2025-11", "2025-12", "2026-01", "2026-02", "2026-03",
  "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09"];
const CATEGORIES = ["問い合わせ", "不具合", "要望", "解約", "請求", "その他"];
const COUNTS = [412, 97, 88, 61, 55, 34];

const PRESETS: Record<string, { label: string; body: ChartRequest }> = {
  sales: {
    label: "月次の売上（12件）",
    body: {
      fields: { month: "time", sales: "number" },
      rows: MONTHS.map((month, i) => ({ month, sales: SALES[i] })),
    },
  },
  cats: {
    label: "カテゴリ別の件数（6件）",
    body: {
      fields: { category: "category", count: "number" },
      rows: CATEGORIES.map((category, i) => ({ category, count: COUNTS[i] })),
    },
  },
  weekly: {
    label: "週次の登録数（3件）",
    body: {
      fields: { week: "time", signups: "number" },
      rows: [
        { week: "W1", signups: 12 },
        { week: "W2", signups: 19 },
        { week: "W3", signups: 9 },
      ],
    },
  },
};

function toText(body: ChartRequest) {
  return JSON.stringify(body, null, 2);
}

export default function ChartPage() {
  const [text, setText] = useState(toText(PRESETS.sales.body));
  const [sent, setSent] = useState<ChartRequest | null>(null);
  const [result, setResult] = useState<ChartResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function send() {
    setResult(null);
    setError(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      setError("JSONとして読めなかった");
      return;
    }
    // 形が崩れたまま描画に使うと画面が止まるので、送る前にサーバーと同じ確認をする
    if (!isChartRequest(parsed)) {
      setError("rowsは1〜500件の配列、fieldsは列名とnumber / time / categoryの組で書く");
      return;
    }
    const body = parsed;
    setLoading(true);
    setSent(body);
    try {
      const res = await fetch("/api/chart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as ChartResponse | ChartError;
      if (!res.ok || "error" in data) {
        setError("error" in data ? data.error : \`HTTP \${res.status}\`);
        return;
      }
      setResult(data);
    } catch {
      // サーバーに届かなかったときも、図は人が選ぶ側に倒す
      setError("サーバーに届かなかった");
    } finally {
      setLoading(false);
    }
  }

  // 描くのはコードの仕事。最初の数値列を値に、それ以外の最初の列をラベルに使う
  const fieldNames = sent ? Object.keys(sent.fields) : [];
  const valueKey = fieldNames.find((k) => sent?.fields[k] === "number");
  const labelKey = fieldNames.find((k) => sent?.fields[k] !== "number");
  const values = sent && valueKey ? sent.rows.map((r) => Number(r[valueKey])) : [];
  const labels = sent && labelKey ? sent.rows.map((r) => String(r[labelKey])) : [];
  const plan = result?.plan;
  const hot = plan ? hotIndex(values, plan.emphasis) : -1;
  const max = Math.max(1, ...values.filter(Number.isFinite));

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="mb-4 text-2xl font-bold">データに合わせて図を選ぶ</h1>
      <fieldset className="mb-3 flex flex-wrap gap-2">
        <legend className="mb-2 text-sm font-medium">データの例</legend>
        {Object.entries(PRESETS).map(([key, preset]) => (
          <button
            key={key}
            type="button"
            onClick={() => setText(toText(preset.body))}
            className="rounded border border-foreground/20 px-3 py-1 text-sm"
          >
            {preset.label}
          </button>
        ))}
      </fieldset>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
        className="space-y-3"
      >
        <label htmlFor="body" className="block text-sm font-medium">
          送るJSON（rowsとfields）
        </label>
        <textarea
          id="body"
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={10}
          className="w-full rounded border border-foreground/20 bg-background p-3 font-mono text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded bg-foreground px-4 py-2 text-background disabled:opacity-50"
        >
          {loading ? "判定中…" : "図を選ぶ"}
        </button>
      </form>

      <div aria-live="polite" className="mt-6 space-y-4">
        {error && (
          <div className="rounded border border-foreground/20 p-4">
            <p className="font-bold">図: {CHART_LABELS.ask}</p>
            <p className="text-sm opacity-70">理由: {error}</p>
          </div>
        )}
        {result && plan && (
          <>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded border border-foreground/20 p-4">
              <dt className="opacity-70">図</dt>
              <dd className="font-bold">
                {CHART_LABELS[plan.chart]}
                <span className="ml-2 font-mono text-sm font-normal opacity-70">
                  {result.decision.chart} {result.decision.chartConfidence.toFixed(2)}
                </span>
              </dd>
              <dt className="opacity-70">強調</dt>
              <dd>
                {EMPHASIS_LABELS[plan.emphasis]}
                <span className="ml-2 font-mono text-sm opacity-70">
                  {result.decision.emphasis} {result.decision.emphasisConfidence.toFixed(2)}
                </span>
              </dd>
              <dt className="opacity-70">注意書き</dt>
              <dd>{plan.notes.length > 0 ? plan.notes.join(" / ") : "なし"}</dd>
              <dt className="opacity-70">model</dt>
              <dd className="font-mono">{result.model}</dd>
            </dl>
            {/* 図ライブラリの代わりに、値の大きさを横棒で並べる簡易表示 */}
            <ul className="space-y-1" aria-label={\`\${valueKey ?? "値"}の簡易表示\`}>
              {values.map((v, i) => (
                <li key={i} className="grid grid-cols-[6rem_1fr_4rem] items-center gap-2 text-sm">
                  <span className="truncate">{labels[i] ?? i + 1}</span>
                  <span className="h-3 rounded bg-foreground/10">
                    <span
                      className={\`block h-3 rounded \${i === hot ? "bg-foreground" : "bg-foreground/40"}\`}
                      style={{ width: \`\${Math.max(0, (v / max) * 100)}%\` }}
                    />
                  </span>
                  <span className={\`text-right font-mono \${i === hot ? "font-bold" : ""}\`}>
                    {v}
                    {i === hot ? " ←強調" : ""}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </main>
  );
}`}
            />
            <InfoBox type="info" title="図のライブラリにつなぐ場合">
              この画面は図のライブラリを使わず、値の大きさを横棒で並べるだけにしています。RechartsやChart.jsなどで実際の折れ線や棒を描くときは、
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded mx-1">plan.chart</code>
              でコンポーネントを切り替え、
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded mx-1">hotIndex(values, plan.emphasis)</code>
              が返す位置の点だけ色と太さを変えます。
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded mx-1">&quot;ask&quot;</code>
              のときは図を描かず、表と図の候補を並べて人に選んでもらいます。この切り替えは、6の課題で試せます。
            </InfoBox>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              5. 実行して確認する
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              jev-appsで
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded mx-1">npm run dev</code>
              を起動し、ブラウザで
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded mx-1">http://localhost:3000/chart</code>
              を開きます。「月次の売上（12件）」を選んで「図を選ぶ」を押すと、計画が表示されます。APIだけを確かめるときはcurlで送ります。下の本文は、1で示したstateを作った12件と同じデータです。
            </p>
            <CodeBlock
              language="bash"
              title="月次の売上12件を送る"
              code={`curl -sS http://localhost:3000/api/chart \\
  -H "Content-Type: application/json" \\
  -d '{"fields":{"month":"time","sales":"number"},
       "rows":[
         {"month":"2025-10","sales":820}, {"month":"2025-11","sales":860}, {"month":"2025-12","sales":910},
         {"month":"2026-01","sales":880}, {"month":"2026-02","sales":900}, {"month":"2026-03","sales":940},
         {"month":"2026-04","sales":930}, {"month":"2026-05","sales":960}, {"month":"2026-06","sales":980},
         {"month":"2026-07","sales":950}, {"month":"2026-08","sales":970}, {"month":"2026-09","sales":610}]}'`}
            />
            <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
              成功したときの応答は次の形です。値は呼び出しごとに揺れます。stateには1の要約がそのまま入ります。
            </p>
            <CodeBlock
              language="ts"
              title="200で返る応答の型"
              code={`import type { Decision, Plan, Summary } from "@/lib/chart";

type ChartResponse = {
  decision: Decision;
  plan: Plan;
  state: Summary;
  model: string;
};`}
            />
            <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
              下の応答例は、2026-09-20に、月次の売上のうち4件（820、860、970、610）だけを送って測ったものです。12件を送ったときとはデータが違うので、数値は一致しません。12点で測った値は、2の表の「月次の売上12点」の行（点が少ない0.18、偏り0.55）です。
            </p>
            <CodeBlock
              language="bash"
              title="応答例を測ったときに送った4件"
              code={`curl -sS http://localhost:3000/api/chart \\
  -H "Content-Type: application/json" \\
  -d '{"fields":{"month":"time","sales":"number"},
       "rows":[{"month":"2025-10","sales":820},{"month":"2025-11","sales":860},
               {"month":"2026-08","sales":970},{"month":"2026-09","sales":610}]}'`}
            />
            <CodeBlock
              language="json"
              title="返ってきた応答（2026-09-20の実測。decisionとplanの部分だけを載せ、行は読みやすさのため折った）"
              code={`{"decision":{"chart":"line","chartConfidence":0.99,
  "emphasis":"outlier","emphasisConfidence":0.99,"few":0.2,"skewed":0.49},
 "plan":{"chart":"line","emphasis":"outlier","notes":[]}}`}
            />
            <p className="text-muted-foreground mt-4 leading-relaxed">
              キーが無い、または通信が切れていると、503と
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded mx-1">{'{"error":"判定できなかった","plan":{"chart":"ask","emphasis":"none","notes":[]}}'}</code>
              が返ります。原因はnpm run devを動かしている端末のログに出ます。
            </p>
            <div className="overflow-x-auto mt-6">
              <table className="w-full text-sm border border-border">
                <caption className="text-left text-muted-foreground mb-2">
                  5つのデータで測った結果（2026-09-20、jev-1.13.0）
                </caption>
                <thead className="bg-muted">
                  <tr>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      データ
                    </th>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      選ばれた図
                    </th>
                    <th
                      scope="col"
                      className="text-left p-3 border-b border-border"
                    >
                      強調
                    </th>
                  </tr>
                </thead>
                <tbody className="text-muted-foreground">
                  <tr>
                    <td className="p-3 border-b border-border">
                      月次の売上（直近に急落）
                    </td>
                    <td className="p-3 border-b border-border">
                      折れ線（1.00）
                    </td>
                    <td className="p-3 border-b border-border">直近の変化</td>
                  </tr>
                  <tr>
                    <td className="p-3 border-b border-border">
                      カテゴリ別の件数（1つ突出）
                    </td>
                    <td className="p-3 border-b border-border">棒（0.98）</td>
                    <td className="p-3 border-b border-border">外れ値</td>
                  </tr>
                  <tr>
                    <td className="p-3 border-b border-border">
                      広告費と成約数
                    </td>
                    <td className="p-3 border-b border-border">散布（0.81）</td>
                    <td className="p-3 border-b border-border">外れ値</td>
                  </tr>
                  <tr>
                    <td className="p-3 border-b border-border">
                      四半期×セグメントの構成比
                    </td>
                    <td className="p-3 border-b border-border">
                      積み上げ帯（0.43）
                    </td>
                    <td className="p-3 border-b border-border">直近の変化</td>
                  </tr>
                  <tr>
                    <td className="p-3">3点しかないデータ</td>
                    <td className="p-3">折れ線（0.98）</td>
                    <td className="p-3">直近の変化</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-muted-foreground mt-4 leading-relaxed">
              積み上げ帯だけconfidenceが0.43で、しきい値の0.6を下回ります。この1件では図が決まらず、人に選んでもらう分岐に入ります。図の選択はデータの形だけで決まるわけではないので、迷う場合があること自体を受け止める設計にします。
            </p>
          </section>

          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <BarChart3 className="text-primary" size={28} />
              6. 判断で図を切り替える
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              判断の結果を受けて描き分けます。強調する点だけ色と太さを変え、色だけに頼らないよう値のラベルも添えます。下のコードは、判断の部分を固定値にしたものです。planのchartを差し替えると、図が入れ替わります。
            </p>
            <CodePreview
              title="判断が変わると図が変わる（Jevは呼ばない。判断は実測値を固定で持つ）"
              previewHeight={300}
              code={`// 3つのデータと、それぞれに対するJevの判断（2026-09-20の実測値）。
// ボタンで切り替えると、判断に応じて図と強調の位置が変わる
const DATASETS = {
  sales: {
    name: "月次の売上",
    values: [820, 860, 910, 880, 900, 940, 930, 960, 980, 950, 970, 610],
    labels: ["10","11","12","1","2","3","4","5","6","7","8","9"],
    plan: { chart: "line", emphasis: "latest", note: "" },
  },
  cats: {
    name: "カテゴリ別の件数",
    values: [412, 97, 88, 61, 55, 34],
    labels: ["問い合わせ","不具合","要望","解約","請求","その他"],
    plan: { chart: "bar", emphasis: "max", note: "一部の値に偏っている。縮尺に注意する" },
  },
  weekly: {
    name: "週次の登録数",
    values: [12, 19, 9],
    labels: ["W1","W2","W3"],
    plan: { chart: "line", emphasis: "latest", note: "点の数が少ないため、傾向としては読まない" },
  },
};

const W = 460, H = 190, PAD = 30;

function Chart({ data }) {
  const { values, labels, plan } = data;
  const max = Math.max(...values);
  const hot = plan.emphasis === "latest" ? values.length - 1 : values.indexOf(max);
  const x = (i) => PAD + (i * (W - PAD * 2)) / Math.max(1, values.length - 1);
  const y = (v) => H - PAD - (v / max) * (H - PAD * 2);
  const bw = (W - PAD * 2) / values.length - 8;
  return (
    <svg viewBox={"0 0 " + W + " " + H} width="100%" role="img" aria-label={data.name + "の" + (plan.chart === "line" ? "折れ線" : "棒")}>
      <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" strokeWidth="1" />
      {plan.chart === "line" ? (
        <g>
          <path d={values.map((v, i) => (i ? "L" : "M") + x(i) + " " + y(v)).join(" ")}
            fill="none" stroke="var(--text-muted)" strokeWidth="2" />
          {values.map((v, i) => (
            <circle key={i} cx={x(i)} cy={y(v)} r={i === hot ? 6 : 4}
              fill={i === hot ? "var(--text-danger)" : "var(--text-muted)"} />
          ))}
        </g>
      ) : (
        <g>
          {values.map((v, i) => (
            <rect key={i} x={PAD + i * (bw + 8)} y={y(v)} width={bw} height={H - PAD - y(v)} rx="4"
              fill={i === hot ? "var(--text-danger)" : "var(--text-muted)"} />
          ))}
        </g>
      )}
      <text
        x={Math.min(W - PAD, Math.max(PAD, plan.chart === "line" ? x(hot) : PAD + hot * (bw + 8) + bw / 2))}
        y={Math.max(14, y(values[hot]) - 16)}
        textAnchor={hot === values.length - 1 ? "end" : hot === 0 ? "start" : "middle"}
        fontSize="13" fill="var(--text)">
        {values[hot]}
      </text>
      {labels.map((l, i) => (
        <text key={i} x={plan.chart === "line" ? x(i) : PAD + i * (bw + 8) + bw / 2} y={H - PAD + 14}
          textAnchor="middle" fontSize="12" fill="var(--text-muted)">{l}</text>
      ))}
    </svg>
  );
}

function App() {
  const [key, setKey] = useState("sales");
  const data = DATASETS[key];
  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        {Object.keys(DATASETS).map((k) => (
          <button key={k} onClick={() => setKey(k)}
            aria-pressed={k === key}
            style={{ fontSize: 13, fontWeight: k === key ? 700 : 400 }}>
            {DATASETS[k].name}
          </button>
        ))}
      </div>
      <h2 style={{ fontSize: 16, marginBottom: 2 }}>{data.name}</h2>
      <p style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 6 }}>
        Jevの判断: {data.plan.chart === "line" ? "折れ線" : "棒"} ／ 強調は{data.plan.emphasis === "latest" ? "直近の変化" : "最も大きい値"}
      </p>
      <Chart data={data} />
      {data.plan.note ? (
        <p style={{ fontSize: 13, marginTop: 6 }}>注意: {data.plan.note}</p>
      ) : null}
    </div>
  );
}`}
            />
            <p className="text-muted-foreground mt-4 mb-4 leading-relaxed">
              下の課題では、強調する位置を決める部分を自分で書きます。
            </p>
            <CodingChallenge
              title="シミュレーション: 判断で図を切り替える（Jevは呼ばない）"
              description="CHARTSから図を選ぶ行の ___ を埋めて、planの判断どおりに描き分けてください。埋めるまでは「人が選びます」と出ます。"
              preview={true}
              initialCode={`// /api/chartが返すのと同じ形の固定データ（シミュレーション用。値は実測）
const plan = { chart: "line", emphasis: "max", notes: [] };
const sales = [820, 860, 910, 880, 900, 940, 930, 960, 980, 950, 970, 610];
const cats = [412, 97, 88, 61, 55, 34];

const W = 460, H = 180, PAD = 28;
const x = (i, n) => PAD + (i * (W - PAD * 2)) / (n - 1);
const y = (v, max) => H - PAD - (v / max) * (H - PAD * 2);

function Line({ hot }) {
  const max = Math.max(...sales);
  const d = sales.map((v, i) => (i ? "L" : "M") + x(i, sales.length) + " " + y(v, max)).join(" ");
  return (
    <g>
      <path d={d} fill="none" stroke="var(--text-muted)" strokeWidth="2" />
      {sales.map((v, i) => (
        <circle key={i} cx={x(i, sales.length)} cy={y(v, max)} r={i === hot ? 6 : 4}
          fill={i === hot ? "var(--text-danger)" : "var(--text-muted)"} />
      ))}
      <text x={x(hot, sales.length)} y={y(sales[hot], max) - 12} textAnchor="middle"
        fontSize="13" fill="var(--text)">{sales[hot]}</text>
    </g>
  );
}

function Bar({ hot }) {
  const max = Math.max(...cats), bw = (W - PAD * 2) / cats.length - 8;
  return (
    <g>
      {cats.map((v, i) => (
        <rect key={i} x={PAD + i * (bw + 8)} y={y(v, max)} width={bw} height={H - PAD - y(v, max)}
          rx="4" fill={i === hot ? "var(--text-danger)" : "var(--text-muted)"} />
      ))}
      <text x={PAD + hot * (bw + 8) + bw / 2} y={y(cats[hot], max) - 8} textAnchor="middle"
        fontSize="13" fill="var(--text)">{cats[hot]}</text>
    </g>
  );
}

const CHARTS = { line: Line, bar: Bar };

function App() {
  const Chart = CHARTS[plan.___] ?? null;
  const values = plan.chart === "line" ? sales : cats;
  const hot = plan.emphasis === "latest" ? values.length - 1 : values.indexOf(Math.max(...values));
  return (
    <div>
      <h2 style={{ fontSize: 16, marginBottom: 4 }}>
        {plan.chart === "line" ? "月次の売上" : "カテゴリ別の件数"}
      </h2>
      <p style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 8 }}>
        強調: {plan.emphasis}
      </p>
      <svg viewBox={"0 0 " + W + " " + H} width="100%" role="img"
        aria-label={plan.chart === "line" ? "月次の売上の折れ線" : "カテゴリ別の件数の棒"}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" strokeWidth="1" />
        {Chart ? <Chart hot={hot} /> : null}
      </svg>
      {Chart ? null : <p style={{ fontSize: 13 }}>図が決まらなかったので、人が選びます</p>}
    </div>
  );
}`}
              answer={`// /api/chartが返すのと同じ形の固定データ（シミュレーション用。値は実測）
const plan = { chart: "line", emphasis: "max", notes: [] };
const sales = [820, 860, 910, 880, 900, 940, 930, 960, 980, 950, 970, 610];
const cats = [412, 97, 88, 61, 55, 34];

const W = 460, H = 180, PAD = 28;
const x = (i, n) => PAD + (i * (W - PAD * 2)) / (n - 1);
const y = (v, max) => H - PAD - (v / max) * (H - PAD * 2);

function Line({ hot }) {
  const max = Math.max(...sales);
  const d = sales.map((v, i) => (i ? "L" : "M") + x(i, sales.length) + " " + y(v, max)).join(" ");
  return (
    <g>
      <path d={d} fill="none" stroke="var(--text-muted)" strokeWidth="2" />
      {sales.map((v, i) => (
        <circle key={i} cx={x(i, sales.length)} cy={y(v, max)} r={i === hot ? 6 : 4}
          fill={i === hot ? "var(--text-danger)" : "var(--text-muted)"} />
      ))}
      <text x={x(hot, sales.length)} y={y(sales[hot], max) - 12} textAnchor="middle"
        fontSize="13" fill="var(--text)">{sales[hot]}</text>
    </g>
  );
}

function Bar({ hot }) {
  const max = Math.max(...cats), bw = (W - PAD * 2) / cats.length - 8;
  return (
    <g>
      {cats.map((v, i) => (
        <rect key={i} x={PAD + i * (bw + 8)} y={y(v, max)} width={bw} height={H - PAD - y(v, max)}
          rx="4" fill={i === hot ? "var(--text-danger)" : "var(--text-muted)"} />
      ))}
      <text x={PAD + hot * (bw + 8) + bw / 2} y={y(cats[hot], max) - 8} textAnchor="middle"
        fontSize="13" fill="var(--text)">{cats[hot]}</text>
    </g>
  );
}

const CHARTS = { line: Line, bar: Bar };

function App() {
  const Chart = CHARTS[plan.chart] ?? null;
  const values = plan.chart === "line" ? sales : cats;
  const hot = plan.emphasis === "latest" ? values.length - 1 : values.indexOf(Math.max(...values));
  return (
    <div>
      <h2 style={{ fontSize: 16, marginBottom: 4 }}>
        {plan.chart === "line" ? "月次の売上" : "カテゴリ別の件数"}
      </h2>
      <p style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 8 }}>
        強調: {plan.emphasis}
      </p>
      <svg viewBox={"0 0 " + W + " " + H} width="100%" role="img"
        aria-label={plan.chart === "line" ? "月次の売上の折れ線" : "カテゴリ別の件数の棒"}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" strokeWidth="1" />
        {Chart ? <Chart hot={hot} /> : null}
      </svg>
      {Chart ? null : <p style={{ fontSize: 13 }}>図が決まらなかったので、人が選びます</p>}
    </div>
  );
}`}
              hints={[
                "planのどのキーが図の種類を持っているかを見ます。CHARTSのキーはline / barです。",
              ]}
              keywords={["CHARTS[plan.chart]"]}
            />
            <p className="text-muted-foreground mt-4 leading-relaxed">
              planのchartを
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded mx-1">
                bar
              </code>
              に、emphasisを
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded mx-1">
                max
              </code>
              に書き換えると、同じコードで棒が描かれます。判断が変わると画面が変わる、という関係がここで閉じます。
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-6">
              確認クイズ
            </h2>
            <Quiz
              question="注意書きの判定を「点が少ない、または偏りが強い」の1問で聞いたところ、5つのデータすべてが0.65以上になりました。最初に試すことは？"
              options={[
                { label: "しきい値を0.9に上げる" },
                {
                  label: "質問を「点が少ない」と「偏りが強い」の2問に分ける",
                  correct: true,
                },
                { label: "データを増やしてから聞き直す" },
                { label: "noulをchoiceに変える" },
              ]}
              explanation="1つの質問で2つのことを聞くと、どちらで高いのかが分かりません。実測では、分けたことで月次の売上が「点が少ない」0.18、「偏り」0.55となり、偏りのほうに反応していたと判明しました。しきい値の調整は、何に反応しているか分かってからの作業です。"
            />
          </section>

          <section>
            <ReferenceLinks
              links={[
                {
                  title: "TypeSafe AI Docs — Introduction",
                  url: "https://docs.typesafe.ai/introduction",
                  description:
                    "質問は1つのことだけを聞き、複数の要素が絡むなら分けてコードで合成する、という設計の説明。",
                },
                {
                  title: "TypeSafe AI Docs — Choice",
                  url: "https://docs.typesafe.ai/primitives/choice",
                  description:
                    "選択肢の書き方と、probabilitiesとconfidenceの読み方。",
                },
                {
                  title: "TypeSafe AI Docs — Confidence",
                  url: "https://docs.typesafe.ai/confidence",
                  description: "confidenceで自動処理と人の確認を分ける考え方。",
                },
              ]}
            />
          </section>
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
