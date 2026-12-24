import { useSyncExternalStore } from "react";
import { createStoredJson } from "@/lib/stored-json";

export interface StreakData {
  /** 最後にアクティビティを記録した日 (YYYY-MM-DD) */
  lastActiveDate: string;
  /** 現在の連続日数 */
  currentStreak: number;
  /** アクティビティを記録した日の一覧 (YYYY-MM-DD[]) */
  activeDates: string[];
}

/** 端末の時計での日付（YYYY-MM-DD）。UTCで区切ると、日本では朝9時まで前の日になる */
function localDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function today(): string {
  return localDate(new Date());
}

function yesterday(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return localDate(d);
}

// 書き込みに失敗しても、このタブの中では記録を保つ（lib/stored-json.ts）
export const streakStore = createStoredJson<StreakData>("streak-data", {
  lastActiveDate: "",
  currentStreak: 0,
  activeDates: [],
});

/** 今日学習したことを残す。ページを完了にしたときと、コード問題を解いたときに呼ぶ */
export function recordActivity(): void {
  const current = streakStore.getSnapshot();
  const t = today();
  // 今日は既に記録済み
  if (current.lastActiveDate === t) return;

  streakStore.save({
    lastActiveDate: t,
    // 昨日も学習していれば1日伸ばし、間が空いていれば今日から数え直す
    currentStreak: current.lastActiveDate === yesterday() ? current.currentStreak + 1 : 1,
    activeDates: current.activeDates.includes(t) ? current.activeDates : [...current.activeDates, t],
  });
}

export function useStreak() {
  const data = useSyncExternalStore(streakStore.subscribe, streakStore.getSnapshot);

  const isActiveToday = data.lastActiveDate === today();

  // ストリークが途切れていないか確認（昨日か今日がlastActiveDateなら有効）
  const currentStreak = (() => {
    if (
      data.lastActiveDate === today() ||
      data.lastActiveDate === yesterday()
    ) {
      return data.currentStreak;
    }
    return 0;
  })();

  return {
    currentStreak,
    isActiveToday,
    activeDates: data.activeDates,
  };
}
