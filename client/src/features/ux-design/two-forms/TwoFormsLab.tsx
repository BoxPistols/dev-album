import { useRef, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, RotateCcw } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import UxLab from "../ui/UxLab";
import {
  FIELDS,
  START,
  invalidFields,
  type FieldId,
  type Screen,
  type Values,
} from "./rules";

interface Attempt {
  values: Values;
  submits: number;
  /** 最初に送信した時刻（ミリ秒） */
  startedAt: number | null;
  /** 送信したときに、直す所として出た欄 */
  errors: readonly FieldId[];
  /** 終わるまでにかかった秒数 */
  seconds: number | null;
}

const begin = (screen: Screen): Attempt => ({
  values: START[screen],
  submits: 0,
  startedAt: null,
  errors: [],
  seconds: null,
});

const SCREENS: { label: string; value: Screen }[] = [
  { label: "画面A", value: "A" },
  { label: "画面B", value: "B" },
];

/** 同じ予約を、エラーの出し方だけが違う2つの画面で終わらせる */
export default function TwoFormsLab() {
  const [screen, setScreen] = useState<Screen>("A");
  const [attempts, setAttempts] = useState<Record<Screen, Attempt>>({
    A: begin("A"),
    B: begin("B"),
  });
  const formRef = useRef<HTMLFormElement>(null);
  const attempt = attempts[screen];
  const done = attempt.seconds !== null;
  const failed = attempt.errors.length > 0;

  const update = (change: Partial<Attempt>) =>
    setAttempts((prev) => ({
      ...prev,
      [screen]: { ...prev[screen], ...change },
    }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (done) return;
    const errors = invalidFields(attempt.values).map(({ id }) => id);
    const startedAt = attempt.startedAt ?? Date.now();
    update({
      errors,
      startedAt,
      submits: attempt.submits + 1,
      seconds: errors.length === 0 ? (Date.now() - startedAt) / 1000 : null,
    });
    // 画面Bは、直す欄まで案内する
    if (screen === "B" && errors.length > 0) {
      formRef.current
        ?.querySelector<HTMLInputElement>(`[name="${errors[0]}"]`)
        ?.focus();
    }
  };

  const result = ({ submits, seconds }: Attempt) =>
    seconds === null
      ? submits === 0
        ? "まだ"
        : `送信${submits}回（途中）`
      : `送信${submits}回、${seconds.toFixed(1)}秒`;

  return (
    <UxLab
      title="同じ予約を、2つの画面で終わらせる"
      hint="欄も並びも同じです。違うのは、送信がうまくいかなかったときの伝え方だけです。まず画面Aの「予約する」を押して始めます。"
      missions={[
        {
          text: "画面Aで、予約を終える",
          met: attempts.A.seconds !== null,
        },
        {
          text: "画面Bで、予約を終える",
          met: attempts.B.seconds !== null,
        },
      ]}
      note="名前も番号も作例です。どこにも送りません。直す所は、どちらの画面も2つですが、場所は変えてあります。"
    >
      <Choices label="画面" items={SCREENS} value={screen} onPick={setScreen} />
      <form
        ref={formRef}
        noValidate
        onSubmit={submit}
        aria-label={`予約の画面${screen}`}
        className="space-y-1 rounded-lg border border-border bg-background p-4"
      >
        <div role="alert" className="min-h-12 text-sm text-foreground">
          {done && (
            <p className="flex items-start gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2
                size={16}
                aria-hidden="true"
                className="mt-0.5 shrink-0"
              />
              予約できました（{result(attempt)}）
            </p>
          )}
          {failed && (
            <p className="flex items-start gap-1.5 font-bold text-red-700 dark:text-red-300">
              <AlertCircle
                size={16}
                aria-hidden="true"
                className="mt-0.5 shrink-0"
              />
              {screen === "A"
                ? "入力内容に誤りがあります。"
                : `直す欄が${attempt.errors.length}つあります。欄の下に、書き方を出しました。`}
            </p>
          )}
        </div>
        <div className="grid gap-x-4 @lg:grid-cols-2">
          {FIELDS.map(({ id, label, help }) => {
            const shown = screen === "B" && attempt.errors.includes(id);
            return (
              <div key={id} className="min-w-0">
                <label
                  htmlFor={`two-forms-${id}`}
                  className="mb-1 block text-sm text-foreground"
                >
                  {label}
                </label>
                <input
                  id={`two-forms-${id}`}
                  name={id}
                  value={attempt.values[id]}
                  readOnly={done}
                  autoComplete="off"
                  aria-invalid={shown}
                  aria-describedby={`two-forms-${id}-help`}
                  onChange={(event) =>
                    update({
                      values: { ...attempt.values, [id]: event.target.value },
                    })
                  }
                  className={`min-h-11 w-full rounded-lg border bg-card px-3 text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${shown ? "border-2 border-red-700 dark:border-red-300" : "border-border"}`}
                />
                <p
                  id={`two-forms-${id}-help`}
                  className="min-h-12 py-1 text-xs leading-relaxed text-red-700 dark:text-red-300"
                >
                  {shown && help}
                </p>
              </div>
            );
          })}
        </div>
        <div className="flex min-h-11 flex-wrap items-center gap-3">
          {/* 終わってもボタンを残す。消すと、キーボードの焦点も消える */}
          <button type="submit" aria-disabled={done} className={PRIMARY_BUTTON}>
            予約する
          </button>
          <button
            type="button"
            onClick={() =>
              setAttempts((prev) => ({ ...prev, [screen]: begin(screen) }))
            }
            className={SECONDARY_BUTTON}
          >
            <RotateCcw size={16} aria-hidden="true" />
            この画面を始めから
          </button>
        </div>
      </form>
      {/* 書き方を隠した画面なので、進めなくなった人の出口を用意する */}
      <details className="rounded-lg border border-border bg-card">
        <summary className="min-h-11 cursor-pointer rounded-lg px-3 py-3 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          画面Aで進めないときは、書き方を見る
        </summary>
        <ul className="space-y-1 border-t border-border p-3 text-sm text-foreground">
          {FIELDS.map(({ id, label, help }) => (
            <li key={id}>
              {label}: {help}
            </li>
          ))}
        </ul>
      </details>
      <div
        role="status"
        className="min-h-36 rounded-lg border border-border bg-card p-3 text-sm leading-relaxed text-foreground @lg:min-h-28"
      >
        <p>
          画面A: <strong>{result(attempts.A)}</strong>
        </p>
        <p>
          画面B: <strong>{result(attempts.B)}</strong>
        </p>
        <p className="mt-1 text-muted-foreground">
          {attempts.A.seconds !== null && attempts.B.seconds !== null
            ? "見た目（UI）はほとんど同じです。終わるまでの手間と気持ちの差が、体験（UX）の差です。"
            : "両方を終えると、ここで比べられます。"}
        </p>
      </div>
    </UxLab>
  );
}
