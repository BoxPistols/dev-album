import { useCallback, useState } from "react";
import { RotateCcw } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import CheckField from "../ui/CheckField";
import UxLab from "../ui/UxLab";
import BookingScreen from "./BookingScreen";
import {
  DECOYS,
  ISSUES,
  LEVELS,
  PRIORITY,
  type Issue,
  type Level,
} from "./issues";
import {
  NEW_BOOKING,
  NO_FIX,
  step,
  type Action,
  type Booking,
  type Fixes,
  type IssueId,
} from "./screen";

type Rating = Partial<Record<"impact" | "frequency", Level>>;

/** 選択肢の並び。本当の問題と、まぎらわしいものを混ぜる */
const OPTIONS = [
  ISSUES[1].text,
  DECOYS[0],
  ISSUES[0].text,
  ISSUES[2].text,
  DECOYS[1],
];

const isReal = (text: string) => ISSUES.some((issue) => issue.text === text);

function summaryOf(run: Booking | null): string {
  if (!run) return "まだ";
  return `送信${run.submits}回、エラー${run.errors}回、予約${run.bookings.length}件、${(run.seconds ?? 0).toFixed(1)}秒`;
}

/** 見つけた問題に、影響と頻度を付ける */
function IssueRating({
  issue,
  rating,
  onRate,
}: {
  issue: Issue;
  rating: Rating;
  onRate: (rating: Rating) => void;
}) {
  const { impact, frequency } = rating;
  const decided = impact && frequency;
  const { team } = issue;
  return (
    <li className="space-y-2 rounded-lg border border-border bg-card p-3">
      <p className="text-sm font-bold text-foreground">{issue.text}</p>
      <p className="text-xs text-muted-foreground">
        作例の5人の記録: {issue.record}
      </p>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <Choices<Level | undefined>
          label="影響"
          showLabel
          items={LEVELS}
          value={impact}
          onPick={(value) => onRate({ ...rating, impact: value })}
        />
        <Choices<Level | undefined>
          label="頻度"
          showLabel
          items={LEVELS}
          value={frequency}
          onPick={(value) => onRate({ ...rating, frequency: value })}
        />
      </div>
      <p
        role="status"
        className="min-h-16 text-sm leading-relaxed text-foreground"
      >
        {decided && (
          <>
            あなたの判断は<strong>「{PRIORITY[impact][frequency]}」</strong>
            。作例のチームは「{PRIORITY[team.impact][team.frequency]}
            」にしました。理由は、{issue.why}ためです。
          </>
        )}
      </p>
    </li>
  );
}

/** 問題のある予約画面を操作し、つまずきを記録して、直した画面と比べる */
export default function BookingLab() {
  const [state, setState] = useState(NEW_BOOKING);
  const [fixes, setFixes] = useState<Fixes>(NO_FIX);
  const [before, setBefore] = useState<Booking | null>(null);
  const [after, setAfter] = useState<Booking | null>(null);
  const [marked, setMarked] = useState<ReadonlySet<string>>(new Set());
  const [ratings, setRatings] = useState<Partial<Record<IssueId, Rating>>>({});

  const allFixed = Object.values(fixes).every(Boolean);
  const noneFixed = !Object.values(fixes).some(Boolean);

  const dispatch = useCallback(
    (action: Action) => setState((prev) => step(prev, action, fixes)),
    [fixes],
  );

  // 終わった予約の記録を、直す前と直したあとに分けて残す
  if (state.seconds !== null) {
    if (noneFixed && before !== state) setBefore(state);
    if (allFixed && after !== state) setAfter(state);
  }

  const missing = ISSUES.filter(({ text }) => !marked.has(text)).length;
  const extra = [...marked].filter((text) => !isReal(text)).length;
  const found = missing === 0 && extra === 0;
  const rated = ISSUES.filter(({ id }) => {
    const rating = ratings[id];
    return rating?.impact && rating.frequency;
  }).length;

  return (
    <UxLab
      title="参加者になって予約し、つまずきを記録する"
      hint="この画面には、使いにくい所が3つあります。頼まれたとおりに予約して、手が止まった所を記録します。"
      missions={[
        { text: "頼まれた予約を、最後まで終える", met: before !== null },
        {
          text: "3つの問題を見つけて、全部に影響と頻度を付ける",
          met: found && rated === ISSUES.length,
        },
        {
          text: "3つとも直した画面で予約し直し、記録を比べる",
          met: after !== null && before !== null,
        },
      ]}
      note="予約はどこにも送りません。5人の記録とチームの判断は作例です。実際のテストでは、作った人ではなく、使う人に操作してもらいます。自分で試すと、答えを知っているぶん速くなります。"
    >
      <div className="grid gap-4 @2xl:grid-cols-2">
        <div className="space-y-3">
          <p className="rounded-lg bg-primary/10 p-3 text-sm font-bold leading-relaxed text-foreground">
            お願い: 1月9日（土）の陶芸の体験教室を、2人で予約してください。
          </p>
          <BookingScreen state={state} fixes={fixes} dispatch={dispatch} />
          <p role="status" className="sr-only">
            {state.seconds !== null &&
              `予約を${state.bookings.length}件受け付けました`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => dispatch({ type: "restart" })}
              className={SECONDARY_BUTTON}
            >
              <RotateCcw size={16} aria-hidden="true" />
              予約をやり直す
            </button>
            <details className="min-w-0 flex-1 basis-40 text-sm text-foreground">
              <summary className="min-h-11 cursor-pointer rounded py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                日付で進めないとき
              </summary>
              {/* 書き方の問題を直した画面では、ほかの書き方も通る */}
              {fixes.format ? (
                <p>
                  <code className="mr-1 font-mono">1/9</code>
                  や「1月9日」のように書けます。
                </p>
              ) : (
                <p>
                  この画面が受け付けるのは
                  <code className="mx-1 font-mono">2027/01/09</code>
                  だけです。
                </p>
              )}
            </details>
          </div>
          <div role="status">
            <dl className="grid grid-cols-3 gap-2 text-center text-xs text-muted-foreground">
              {[
                { label: "送信", value: state.submits },
                { label: "エラー", value: state.errors },
                { label: "クリア", value: state.resets },
              ].map(({ label, value }) => (
                <div
                  key={label}
                  className="rounded-lg border border-border bg-card py-2"
                >
                  <dt>{label}</dt>
                  <dd className="text-lg font-bold tabular-nums text-foreground">
                    {value}回
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-bold text-foreground">
            この画面で起きる問題に、印を付ける
          </legend>
          {OPTIONS.map((text) => (
            <CheckField
              key={text}
              label={text}
              checked={marked.has(text)}
              onChange={(on) => {
                const next = new Set(marked);
                if (on) next.add(text);
                else next.delete(text);
                setMarked(next);
              }}
            />
          ))}
          <p
            role="status"
            className="min-h-12 text-sm leading-relaxed text-foreground"
          >
            {marked.size === 0
              ? "3つ選ぶと、影響と頻度を付けられます。"
              : found
                ? "3つともそろいました。下で、影響と頻度を付けます。"
                : [
                    missing > 0 && `まだ見つけていない問題が${missing}つ`,
                    extra > 0 && `この画面では起きないものが${extra}つ`,
                  ]
                    .filter(Boolean)
                    .join("、") + "あります。"}
          </p>
        </fieldset>
      </div>
      {found && (
        <ul className="space-y-2">
          {ISSUES.map((issue) => (
            <IssueRating
              key={issue.id}
              issue={issue}
              rating={ratings[issue.id] ?? {}}
              onRate={(rating) =>
                setRatings((prev) => ({ ...prev, [issue.id]: rating }))
              }
            />
          ))}
        </ul>
      )}
      <fieldset
        disabled={before === null}
        className="grid gap-2 @2xl:grid-cols-3 disabled:[&_label]:cursor-not-allowed disabled:[&_label]:border-dashed"
      >
        <legend className="mb-1 text-sm font-bold text-foreground">
          {before
            ? "直す所を選ぶ（上の画面が変わります）"
            : "予約を1回終えると、直す所を選べます"}
        </legend>
        {ISSUES.map(({ id, fix }) => (
          <CheckField
            key={id}
            label={fix}
            checked={fixes[id]}
            onChange={(on) => {
              setFixes((prev) => ({ ...prev, [id]: on }));
              setState(NEW_BOOKING);
            }}
          />
        ))}
      </fieldset>
      <dl className="space-y-1 rounded-lg border border-border bg-card p-3 text-sm leading-relaxed text-foreground">
        {[
          { label: "直す前", run: before },
          { label: "3つとも直したあと", run: after },
        ].map(({ label, run }) => (
          <div key={label} className="flex flex-wrap gap-x-2">
            <dt className="text-muted-foreground">{label}:</dt>
            <dd className="font-bold tabular-nums">{summaryOf(run)}</dd>
          </div>
        ))}
      </dl>
    </UxLab>
  );
}
