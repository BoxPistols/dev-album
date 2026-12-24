import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { level1Challenges } from "@/pages/Training";
import { level2Challenges } from "@/data/training-level2";
import { level3Challenges } from "@/data/training-level3";
import { level4Challenges } from "@/data/training-level4";
import {
  challengeId,
  clearSolvedChallenges,
  getSolvedAnswers,
  readSolvedCode,
  recordSolved,
  useSolvedChallenges,
} from "./useSolvedChallenges";
import { recordActivity, streakStore, useStreak } from "./useStreak";

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("解いた問題の記録", () => {
  const id = challengeId("/training", "要素の中央寄せ");

  it("初めて解いたときだけtrueを返し、コードは最後に正解したものを残す", () => {
    const { result } = renderHook(() => useSolvedChallenges());
    expect(result.current.isSolved(id)).toBe(false);
    act(() => {
      expect(recordSolved(id, "1回目")).toBe(true);
      expect(recordSolved(id, "2回目")).toBe(false);
    });
    expect(result.current.isSolved(id)).toBe(true);
    expect(readSolvedCode(id)).toBe("2回目");
    expect(getSolvedAnswers()).toEqual({ [id]: "2回目" });
  });

  it("長すぎるコードは、解いたことだけを残す", () => {
    expect(recordSolved(id, "x".repeat(20_001))).toBe(true);
    expect(getSolvedAnswers()).toEqual({ [id]: null });
  });

  it("消すと、一覧もコードも残らず、ほかの記録には触らない", () => {
    recordSolved(id, "コード");
    localStorage.setItem("page-note:/git", "メモ");
    clearSolvedChallenges();
    expect(getSolvedAnswers()).toEqual({});
    expect(readSolvedCode(id)).toBeNull();
    expect(localStorage.getItem("page-note:/git")).toBe("メモ");
  });

  it("トレーニングの題名は重ならない（題名で記録を見分けるため）", () => {
    const titles = [level1Challenges, level2Challenges, level3Challenges, level4Challenges]
      .flat()
      .map((challenge) => challenge.title);
    expect(new Set(titles).size).toBe(titles.length);
  });
});

describe("学習した日の記録", () => {
  it("端末の時計の日付で区切る。日本の朝8時は、その日の記録になる", () => {
    vi.stubEnv("TZ", "Asia/Tokyo");
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-24T08:00:00+09:00"));
    recordActivity();
    expect(streakStore.getSnapshot().lastActiveDate).toBe("2026-12-24");
  });

  it("同じ日は1回だけ数え、次の日は1日伸び、1日空くと1から数え直す", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useStreak());
    const studyOn = (date: string) => {
      vi.setSystemTime(new Date(`${date}T12:00:00`));
      act(() => recordActivity());
      return result.current.currentStreak;
    };
    expect(studyOn("2026-12-01")).toBe(1);
    expect(studyOn("2026-12-01")).toBe(1);
    expect(studyOn("2026-12-02")).toBe(2);
    expect(studyOn("2026-12-04")).toBe(1);
  });
});
