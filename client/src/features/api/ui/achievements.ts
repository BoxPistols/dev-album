import { createStoredJson, type StoredJson } from "@/lib/stored-json";

const NONE: string[] = [];
const stores = new Map<string, StoredJson<string[]>>();

/** 演習ごとの、達成したミッションのid。ブラウザに残し、次に開いたときも印を付ける */
export function achievementStore(labId: string): StoredJson<string[]> {
  const known = stores.get(labId);
  if (known) return known;
  const store = createStoredJson<string[]>(`api-lab:${labId}`, NONE);
  stores.set(labId, store);
  return store;
}

export const noAchievements = () => NONE;
