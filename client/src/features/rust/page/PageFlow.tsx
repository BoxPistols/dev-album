import { useMemo, useState } from "react";
import {
  AppWindow,
  ArrowDown,
  ArrowRight,
  Braces,
  Check,
  ChevronRight,
  Cog,
} from "lucide-react";
import { LOAD_FAILED, useMeisai } from "../core/meisai";
import Examples from "../ui/Examples";
import LabFrame from "../ui/LabFrame";
import StepControls from "../ui/StepControls";
import {
  GROUPS,
  STAGES,
  STATEMENTS,
  follow,
  type Followed,
  type Statement,
} from "./flow";

const EXAMPLES = STATEMENTS.map((value) => ({ label: value.label, value }));

const ICON = { JavaScript: Braces, Rust: Cog };

/** 最初の行の終わりまでを、16進数で並べる */
const firstBytes = (bytes: Uint8Array) =>
  [...bytes.slice(0, bytes.indexOf(0x0a))]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join(" ");

const yen = (value: number) => `${value.toLocaleString("ja-JP")}円`;

/** 1つの段階。終わった・いま・これから、を印と文字で示す */
function Step({
  number,
  title,
  state,
}: {
  number: number;
  title: string;
  state: "done" | "now" | "next";
}) {
  return (
    <li
      aria-current={state === "now" ? "step" : undefined}
      className={`flex items-center gap-1 rounded-md px-1 py-1.5 text-sm ${
        state === "now"
          ? "bg-primary/10 font-bold text-foreground"
          : "text-muted-foreground"
      }`}
    >
      <span className="flex w-4 shrink-0 justify-center text-xs tabular-nums text-primary">
        {state === "done" && <Check size={14} aria-hidden="true" />}
        {state === "now" && <ChevronRight size={14} aria-hidden="true" />}
        {state === "next" && number}
      </span>
      {title}
      {state === "done" && <span className="sr-only">（済み）</span>}
    </li>
  );
}

/** 図の幅が広ければ横に、狭ければ縦に進む流れ */
function Pipeline({ index }: { index: number }) {
  return (
    <div className="rounded-xl border border-border bg-background p-3">
      <p className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        <AppWindow size={16} aria-hidden="true" className="text-primary" />
        明細を選んだブラウザの中
      </p>
      <ol className="grid grid-cols-1 gap-6 @min-[40rem]:grid-cols-3">
        {GROUPS.map(({ by, stages }, group) => {
          const Icon = ICON[by];
          const first = GROUPS.slice(0, group).flatMap((g) => g.stages).length;
          return (
            <li
              key={group}
              className="relative rounded-lg border border-border bg-card p-2"
            >
              {group > 0 && (
                <span aria-hidden="true" className="text-primary">
                  <ArrowDown
                    size={16}
                    className="absolute -top-5 left-1/2 -translate-x-1/2 @min-[40rem]:hidden"
                  />
                  <ArrowRight
                    size={16}
                    className="absolute top-1/2 -left-5 hidden -translate-y-1/2 @min-[40rem]:block"
                  />
                </span>
              )}
              <p className="mb-1 flex items-center gap-1.5 px-1 text-xs font-bold text-foreground">
                <Icon size={14} aria-hidden="true" className="text-primary" />
                {by}
              </p>
              <ol
                start={first + 1}
                className="grid grid-cols-2 gap-1 @min-[40rem]:grid-cols-1"
              >
                {stages.map(({ title }, i) => (
                  <Step
                    key={title}
                    number={first + i + 1}
                    title={title}
                    state={
                      first + i === index
                        ? "now"
                        : first + i < index
                          ? "done"
                          : "next"
                    }
                  />
                ))}
              </ol>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Value({ name, text }: { name: string; text: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{name}</p>
      <pre className="mt-1 whitespace-pre-wrap break-all rounded-lg border border-border bg-background p-2 font-mono text-xs leading-relaxed">
        {text}
      </pre>
    </div>
  );
}

/** docs/main.jsのshowが並べるものと同じ */
function Screen({ note, report }: Followed) {
  const yearly = report.recurring.reduce((sum, item) => sum + item.yen * 12, 0);
  return (
    <div>
      <p className="text-xs text-muted-foreground">画面</p>
      <div className="mt-1 space-y-2 rounded-lg border border-border bg-background p-3 text-sm">
        <p>{report.count}件を集計しました</p>
        {note.message && (
          <p>
            {note.name}: {note.message}
          </p>
        )}
        {report.count > 0 && (
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="font-bold">毎月続いている支払い</p>
            <p className="text-muted-foreground">
              1年続けると
              <strong className="block text-xl text-foreground">
                {yen(yearly)}
              </strong>
            </p>
            <ul className="mt-1">
              {report.recurring.map((item) => (
                <li key={item.shop} className="flex flex-wrap justify-between">
                  <span>{item.shop}</span>
                  <span>月{yen(item.yen)}</span>
                  <span className="basis-full text-xs text-muted-foreground">
                    {item.months}か月連続
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

/** その段階が終わったときに、手元にある値 */
function Result({
  index,
  statement: { bytes, rows },
  followed,
}: {
  index: number;
  statement: Statement;
  followed: Followed;
}) {
  const { text, note, report } = followed;
  switch (index) {
    case 0:
      return (
        <Value
          name={`${bytes.length}バイトのうち、1行目`}
          text={firstBytes(bytes)}
        />
      );
    case 1:
      return <Value name="text" text={text} />;
    case 2:
      return note.message ? (
        <Value name="error.message" text={note.message} />
      ) : (
        <Value
          name={`rows（${rows.length}件）`}
          text={rows.map((r) => `${r.month} ${r.shop} ${r.yen}円`).join("\n")}
        />
      );
    case 3:
      return <Value name="返ってきた文字列" text={JSON.stringify(report)} />;
    case 4:
      return (
        <Value
          name="report"
          text={[
            `report.count → ${report.count}`,
            `report.recurring[0] → ${JSON.stringify(report.recurring[0]) ?? "なし"}`,
          ].join("\n")}
        />
      );
    default:
      return <Screen {...followed} />;
  }
}

/** 選んだファイルが、main.jsとRustを通って画面に出るまで */
export default function PageFlow() {
  const state = useMeisai();
  const [statement, setStatement] = useState(STATEMENTS[0]);
  const [index, setIndex] = useState(0);
  const followed = useMemo(
    () => (state === "ready" ? follow(statement) : null),
    [state, statement],
  );
  const { title, code } = STAGES[index];
  return (
    <LabFrame
      title="選んだファイルが、画面に出るまで"
      hint="「次へ」を押すと、明細の形が変わっていく順番が分かります。例を切り替えると、同じ段階の値を比べられます。"
    >
      <Examples items={EXAMPLES} value={statement} onPick={setStatement} />
      <div className="@container space-y-4">
        <Pipeline index={index} />
        <StepControls index={index} count={STAGES.length} onChange={setIndex} />
        <div
          role="status"
          className="grid min-h-88 content-start gap-3 rounded-lg border border-border bg-card p-3 text-foreground @min-[40rem]:min-h-60 @min-[40rem]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
        >
          <div className="space-y-2">
            <p className="text-sm font-bold">
              {index + 1}. {title}
            </p>
            <code className="block break-words text-xs text-muted-foreground">
              {code}
            </code>
            <p className="text-sm leading-relaxed">{statement.notes[index]}</p>
          </div>
          {followed ? (
            <Result index={index} statement={statement} followed={followed} />
          ) : (
            <p className="text-sm text-muted-foreground">
              {state === "failed" ? LOAD_FAILED : "読み込んでいます"}
            </p>
          )}
        </div>
      </div>
    </LabFrame>
  );
}
