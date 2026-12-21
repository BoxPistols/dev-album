import { useCallback, useSyncExternalStore } from "react";
import { createStoredJson } from "@/lib/stored-json";

export interface StreakData {
  /** 最後にアクティビティを記録した日 (YYYY-MM-DD) */
  lastActiveDate: string;
  /** 現在の連続日数 */
  currentStreak: number;
  /** アクティビティを記録した日の一覧 (YYYY-MM-DD[]) */
  activeDates: string[];
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function yesterday(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

// 書き込みに失敗しても、このタブの中では記録を保つ（lib/stored-json.ts）
export const streakStore = createStoredJson<StreakData>("streak-data", {
  lastActiveDate: "",
  currentStreak: 0,
  activeDates: [],
});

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

  const recordActivity = useCallback(() => {
    const current = streakStore.getSnapshot();
    const t = today();
    const y = yesterday();

    if (current.lastActiveDate === t) {
      // 今日は既に記録済み
      return;
    }

    let newStreak: number;
    if (current.lastActiveDate === y) {
      // 昨日もアクティブだった: ストリーク継続
      newStreak = current.currentStreak + 1;
    } else {
      // ストリークリセット: 今日から1日目
      newStreak = 1;
    }

    const activeDates = current.activeDates.includes(t)
      ? current.activeDates
      : [...current.activeDates, t];

    streakStore.save({
      lastActiveDate: t,
      currentStreak: newStreak,
      activeDates,
    });
  }, []);

  return {
    currentStreak,
    isActiveToday,
    recordActivity,
    activeDates: data.activeDates,
  };
}
