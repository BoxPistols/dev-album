import { useState, useSyncExternalStore } from "react";
import { achievementStore, noAchievements } from "./achievements";

/** 達成したミッションの読み書き。一度付いた印は、消す操作をするまで残る */
export function useAchievements(labId: string) {
  const store = achievementStore(labId);
  const saved = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    noAchievements,
  );
  const achieved = Array.isArray(saved) ? saved : [];
  const [latest, setLatest] = useState<string[]>([]);
  return {
    achieved,
    /** いちばん最近に達成したもの。画面に文で出すのに使う */
    latest,
    /** 新しく達成したものだけを足し、そのidを返す */
    add(ids: string[]): string[] {
      const fresh = ids.filter((id) => !achieved.includes(id));
      if (fresh.length > 0) {
        store.save([...achieved, ...fresh]);
        setLatest(fresh);
      }
      return fresh;
    },
    clear: () => {
      store.save([]);
      setLatest([]);
    },
  };
}
