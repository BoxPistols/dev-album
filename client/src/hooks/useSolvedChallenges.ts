import { useCallback, useSyncExternalStore } from 'react';
import { createStoredJson } from '@/lib/stored-json';
import { readStorage, removeFromStorage, writeStorage } from '@/lib/storage-fallback';

/**
 * 解いたコード問題の記録。仕様はspecs/learning-records.md。
 * 一覧とコードは別のキーに分ける（一覧は、問題の数だけある部品が描画のたびに読むため）。
 */

export const SOLVED_KEY = 'solved-challenges';
export const CHALLENGE_ANSWER_PREFIX = 'challenge-answer:';

/** これより長いコードは残さない（貼り付けた大きなデータで保存領域を使い切らないため） */
const MAX_ANSWER_LENGTH = 20_000;

export const solvedStore = createStoredJson<string[]>(SOLVED_KEY, []);

export function challengeId(path: string, title: string): string {
  return `${path}#${title}`;
}

/** 解いたことと、そのときのコードを残す。初めて解いた問題ならtrueを返す */
export function recordSolved(id: string, code: string): boolean {
  if (code.length <= MAX_ANSWER_LENGTH) writeStorage(CHALLENGE_ANSWER_PREFIX + id, code);
  const solved = solvedStore.getSnapshot();
  if (solved.includes(id)) return false;
  solvedStore.save([...solved, id]);
  return true;
}

/** 前に正解したときのコード。残っていなければnull */
export function readSolvedCode(id: string): string | null {
  return readStorage(CHALLENGE_ANSWER_PREFIX + id);
}

/** 解いた問題のコードを、問題ごとにまとめて返す（バックアップ用） */
export function getSolvedAnswers(): Record<string, string | null> {
  return Object.fromEntries(solvedStore.getSnapshot().map((id) => [id, readSolvedCode(id)]));
}

export function clearSolvedChallenges(): void {
  // 先にキーを集めてから消す（削除に失敗しても同じキーを見続けないように）
  const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
  for (const key of keys) {
    if (key?.startsWith(CHALLENGE_ANSWER_PREFIX)) removeFromStorage(key);
  }
  removeFromStorage(SOLVED_KEY);
}

export function useSolvedChallenges() {
  const solved = useSyncExternalStore(solvedStore.subscribe, solvedStore.getSnapshot);
  const isSolved = useCallback((id: string) => solved.includes(id), [solved]);
  return { solved, isSolved };
}
