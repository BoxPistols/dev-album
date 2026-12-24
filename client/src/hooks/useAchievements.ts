import { useCallback, useSyncExternalStore } from "react";
import { pages, sections, getSectionPages } from "@/lib/navigation";
import type { ManualId } from "@/lib/navigation";
import { writeStorage } from "@/lib/storage-fallback";
import { createStoredJson } from "@/lib/stored-json";
import { progressStore } from "./useProgress";
import { streakStore, type StreakData } from "./useStreak";

// ── 実績定義 ──

export type AchievementId =
  | "first-step"
  | "git-starter"
  | "react-explorer"
  | "streak-3"
  | "streak-7"
  | "night-owl"
  | "early-bird"
  | "challenge-master"
  | "full-section";

export interface AchievementDef {
  id: AchievementId;
  name: string;
  description: string;
  icon: string; // Lucide icon 名
}

export const achievementDefs: AchievementDef[] = [
  {
    id: "first-step",
    name: "First Step",
    description: "最初のステップを完了した",
    icon: "Star",
  },
  {
    id: "git-starter",
    name: "Git Starter",
    description: "Git ステップを5つ完了した",
    icon: "Zap",
  },
  {
    id: "react-explorer",
    name: "React Explorer",
    description: "React ステップを10個完了した",
    icon: "Award",
  },
  {
    id: "streak-3",
    name: "Streak x3",
    description: "3日連続で学習した",
    icon: "Flame",
  },
  {
    id: "streak-7",
    name: "Streak x7",
    description: "7日連続で学習した",
    icon: "Crown",
  },
  {
    id: "night-owl",
    name: "Night Owl",
    description: "22時以降にステップを完了した",
    icon: "Moon",
  },
  {
    id: "early-bird",
    name: "Early Bird",
    description: "7時前にステップを完了した",
    icon: "Sun",
  },
  {
    id: "challenge-master",
    name: "Challenge Master",
    description: "チャレンジを10回正解した",
    icon: "Trophy",
  },
  {
    id: "full-section",
    name: "Full Section",
    description: "セクションを1つ完全制覇した",
    icon: "Award",
  },
];

// ── localStorage 管理 ──

const STORAGE_KEY = "achievements";
export const CHALLENGE_COUNT_KEY = "challenge-pass-count";

export interface UnlockedAchievement {
  id: AchievementId;
  unlockedAt: string; // ISO string
}

// 書き込みに失敗しても、このタブの中では解除した実績を保つ（lib/stored-json.ts）
const achievementStore = createStoredJson<UnlockedAchievement[]>(STORAGE_KEY, []);

// ── チャレンジ正解カウント ──

// 書き込みに失敗したときの正解数。このタブの中では保存値より優先する
let unsavedPassCount: number | null = null;

export function getChallengePassCount(): number {
  if (unsavedPassCount !== null) return unsavedPassCount;
  try {
    return parseInt(localStorage.getItem(CHALLENGE_COUNT_KEY) || "0", 10);
  } catch {
    return 0;
  }
}

/** 解いた問題の数を1つ増やす。同じ問題を2回数えないように、初めて解いたときだけ呼ぶ */
export function incrementChallengePassCount(): number {
  const count = getChallengePassCount() + 1;
  unsavedPassCount = writeStorage(CHALLENGE_COUNT_KEY, String(count)) ? null : count;
  return count;
}

// ── ヘルパー ──

// 学習記録とストリークは、それぞれのフックと同じものを読む（書き込みに失敗したときの手元の値も含めて）
const getCompletedPaths = (): string[] => progressStore.getSnapshot();
const getStreakData = (): StreakData => streakStore.getSnapshot();

function countByManual(completedPaths: string[], manualId: ManualId): number {
  const manualPaths = new Set(
    pages.filter((p) => p.manualId === manualId).map((p) => p.path),
  );
  return completedPaths.filter((p) => manualPaths.has(p)).length;
}

function hasFullSection(completedPaths: string[]): boolean {
  const completedSet = new Set(completedPaths);
  return sections.some((section) => {
    const sectionPagePaths = getSectionPages(section.id).map((p) => p.path);
    return (
      sectionPagePaths.length > 0 &&
      sectionPagePaths.every((p) => completedSet.has(p))
    );
  });
}

// ── 実績判定 ──

export type NewlyUnlocked = AchievementDef[];

/**
 * 現在の状態をチェックして、新たに解除された実績を返す
 */
export function checkAchievements(): NewlyUnlocked {
  const unlocked = achievementStore.getSnapshot();
  const unlockedIds = new Set(unlocked.map((a) => a.id));
  const completedPaths = getCompletedPaths();
  const streakData = getStreakData();
  const challengeCount = getChallengePassCount();
  const hour = new Date().getHours();

  const newlyUnlocked: AchievementDef[] = [];

  const conditions: Record<AchievementId, () => boolean> = {
    "first-step": () => completedPaths.length >= 1,
    "git-starter": () => countByManual(completedPaths, "git") >= 5,
    "react-explorer": () => countByManual(completedPaths, "react") >= 10,
    "streak-3": () => streakData.currentStreak >= 3,
    "streak-7": () => streakData.currentStreak >= 7,
    "night-owl": () => hour >= 22,
    "early-bird": () => hour < 7,
    "challenge-master": () => challengeCount >= 10,
    "full-section": () => hasFullSection(completedPaths),
  };

  for (const def of achievementDefs) {
    if (unlockedIds.has(def.id)) continue;
    const check = conditions[def.id];
    if (check && check()) {
      newlyUnlocked.push(def);
    }
  }

  if (newlyUnlocked.length > 0) {
    const now = new Date().toISOString();
    const updated = [
      ...unlocked,
      ...newlyUnlocked.map((a) => ({ id: a.id, unlockedAt: now })),
    ];
    achievementStore.save(updated);
  }

  return newlyUnlocked;
}

// ── Hook ──

export function useAchievements() {
  const unlockedAchievements = useSyncExternalStore(
    achievementStore.subscribe,
    achievementStore.getSnapshot,
  );

  const isUnlocked = useCallback(
    (id: AchievementId) => unlockedAchievements.some((a) => a.id === id),
    [unlockedAchievements],
  );

  const getUnlockDate = useCallback(
    (id: AchievementId) => {
      const a = unlockedAchievements.find((x) => x.id === id);
      return a ? new Date(a.unlockedAt) : null;
    },
    [unlockedAchievements],
  );

  return {
    achievements: achievementDefs,
    unlockedAchievements,
    isUnlocked,
    getUnlockDate,
    checkAchievements,
  };
}
