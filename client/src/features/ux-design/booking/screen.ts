export type IssueId = "format" | "reset" | "silent";

/** 直した問題。trueなら、直したあとの画面になる */
export type Fixes = Readonly<Record<IssueId, boolean>>;

export const NO_FIX: Fixes = { format: false, reset: false, silent: false };
export const ALL_FIXED: Fixes = { format: true, reset: true, silent: true };

/** 送信してから、結果の画面が出るまで（ミリ秒） */
export const DELAY = 2500;

export interface Booking {
  date: string;
  people: number;
  /** 送信中か。直す前の画面では、見た目に出ない */
  sending: boolean;
  /** 受け付けた予約の件数。送信中にもう一度押すと増える */
  bookings: number;
  submits: number;
  errors: number;
  resets: number;
  message: string;
  startedAt: number | null;
  /** 終わるまでの秒数。終わっていなければnull */
  seconds: number | null;
}

export const NEW_BOOKING: Booking = {
  date: "",
  people: 1,
  sending: false,
  bookings: 0,
  submits: 0,
  errors: 0,
  resets: 0,
  message: "",
  startedAt: null,
  seconds: null,
};

/** 直した画面が受け付ける日付の書き方。年は省ける */
const FRIENDLY =
  /^(?:2027\s*[/.\-年]\s*)?0?1\s*[/.\-月]\s*0?9\s*日?(?:\s*[（(]?土[)）]?)?$/;
const STRICT = "2027/01/09";

const toHalf = (text: string) =>
  text.replace(/[０-９／．－]/g, (c) =>
    String.fromCharCode(c.charCodeAt(0) - 0xfee0),
  );

/** 1月9日（土）として読めるか */
export function readsAsTheDay(text: string, friendly: boolean): boolean {
  return friendly ? FRIENDLY.test(toHalf(text).trim()) : text.trim() === STRICT;
}

export type Action =
  | { type: "date"; value: string; now: number }
  | { type: "people"; value: number }
  | { type: "submit"; now: number }
  | { type: "reset" }
  | { type: "finish"; now: number }
  | { type: "restart" };

/** 予約の画面の動き。直した問題によって、同じ操作の結果が変わる */
export function step(state: Booking, action: Action, fixes: Fixes): Booking {
  if (action.type === "restart") return NEW_BOOKING;
  if (state.seconds !== null) return state;
  switch (action.type) {
    case "date":
      return {
        ...state,
        date: action.value,
        startedAt: state.startedAt ?? action.now,
      };
    case "people":
      return { ...state, people: action.value };
    case "reset":
      // 送信の途中では、予約は取り消されない
      return {
        ...state,
        date: "",
        people: 1,
        message: "",
        resets: state.resets + 1,
      };
    case "submit": {
      if (state.sending) {
        // 直した画面は、送信中のボタンを受け付けない
        return fixes.silent
          ? state
          : {
              ...state,
              submits: state.submits + 1,
              bookings: state.bookings + 1,
            };
      }
      const tried = {
        ...state,
        submits: state.submits + 1,
        startedAt: state.startedAt ?? action.now,
      };
      if (!readsAsTheDay(state.date, fixes.format)) {
        return {
          ...tried,
          errors: state.errors + 1,
          message: fixes.format
            ? "希望日を「1/9」のように書きます。空きがあるのは、1月9日（土）です。"
            : "入力エラー",
        };
      }
      return { ...tried, message: "", sending: true, bookings: 1 };
    }
    case "finish":
      return state.sending
        ? {
            ...state,
            sending: false,
            seconds: (action.now - (state.startedAt ?? action.now)) / 1000,
          }
        : state;
  }
}
