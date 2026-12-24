import { useEffect } from "react";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import { useFocusAfterSwap } from "../ui/useFocusAfterSwap";
import { DELAY, type Action, type Booking, type Fixes } from "./screen";

/** 結果に並べる予約の数。連打しても、欄の高さに収まるようにする */
const LISTED = 3;

/** 予約の画面。直した問題によって、言葉と見た目が変わる */
export default function BookingScreen({
  state,
  fixes,
  dispatch,
}: {
  state: Booking;
  fixes: Fixes;
  dispatch: (action: Action) => void;
}) {
  const { sending, seconds, message, bookings, people } = state;
  const done = seconds !== null;
  // 結果に変わると送信ボタンが消えるので、結果の1行目へ移す
  const result = useFocusAfterSwap<HTMLParagraphElement>(done);

  useEffect(() => {
    if (!sending) return;
    const timer = setTimeout(
      () => dispatch({ type: "finish", now: Date.now() }),
      DELAY,
    );
    return () => clearTimeout(timer);
  }, [sending, dispatch]);

  const clear = () => dispatch({ type: "reset" });

  if (done) {
    return (
      <div className="flex h-76 flex-col justify-center gap-2 rounded-lg border border-border bg-background p-4 text-foreground">
        <p
          ref={result}
          tabIndex={-1}
          className="flex items-center gap-2 text-base font-bold focus:outline-none"
        >
          <CheckCircle2
            size={20}
            aria-hidden="true"
            className="shrink-0 text-emerald-700 dark:text-emerald-300"
          />
          予約を受け付けました
        </p>
        <ul className="list-disc space-y-1 pl-6 text-sm">
          {bookings.slice(0, LISTED).map((booked, i) => (
            <li key={i}>
              1月9日（土） {booked}人（受付番号 {i + 1}）
            </li>
          ))}
          {bookings.length > LISTED && (
            <li>ほか{bookings.length - LISTED}件</li>
          )}
        </ul>
        {bookings.length > 1 && (
          <p className="text-sm">
            予約が{bookings.length}
            件になりました。反応を待つあいだに、もう一度押したためです。
          </p>
        )}
        {bookings.some((booked) => booked !== 2) && (
          <p className="text-sm">
            頼まれたのは2人でした。人数も、確かめる所が要りそうです。
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      noValidate
      aria-label="体験教室の予約の画面"
      onSubmit={(event) => {
        event.preventDefault();
        dispatch({ type: "submit", now: Date.now() });
      }}
      className="flex h-76 flex-col gap-3 overflow-y-auto rounded-lg border border-border bg-background p-4 text-sm text-foreground"
    >
      <p className="text-base font-bold">陶芸の体験教室</p>
      <div>
        <label htmlFor="booking-date" className="mb-1 block">
          希望日
          {fixes.format && (
            <span className="text-muted-foreground">（例: 1/9）</span>
          )}
        </label>
        <input
          id="booking-date"
          value={state.date}
          autoComplete="off"
          aria-describedby="booking-message"
          aria-invalid={message !== ""}
          onChange={(event) =>
            dispatch({
              type: "date",
              value: event.target.value,
              now: Date.now(),
            })
          }
          className="min-h-11 w-full rounded-lg border border-border bg-card px-3 text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
        <p
          id="booking-message"
          role="alert"
          className="min-h-9 pt-1 text-xs leading-relaxed text-red-700 dark:text-red-300"
        >
          {message}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <label htmlFor="booking-people">人数</label>
        <select
          id="booking-people"
          value={people}
          onChange={(event) =>
            dispatch({ type: "people", value: Number(event.target.value) })
          }
          className="min-h-11 rounded-lg border border-border bg-card px-3 text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {[1, 2, 3, 4].map((n) => (
            <option key={n} value={n}>
              {n}人
            </option>
          ))}
        </select>
      </div>
      <div className="flex min-h-11 flex-wrap items-center gap-2">
        {!fixes.reset && (
          <button
            type="button"
            onClick={clear}
            className={`${SECONDARY_BUTTON} flex-1`}
          >
            クリア
          </button>
        )}
        <button
          type="submit"
          aria-disabled={fixes.silent && sending}
          className={`${fixes.reset ? PRIMARY_BUTTON : SECONDARY_BUTTON} flex-1`}
        >
          {fixes.silent && sending ? (
            <>
              <LoaderCircle
                size={16}
                aria-hidden="true"
                className="animate-spin"
              />
              送信しています
            </>
          ) : (
            "送信"
          )}
        </button>
        {fixes.reset && (
          <button
            type="button"
            onClick={clear}
            className="ml-6 min-h-11 rounded px-2 text-xs text-muted-foreground underline underline-offset-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            入力を消す
          </button>
        )}
      </div>
    </form>
  );
}
