import { useCallback, useSyncExternalStore } from 'react';
import { createStoredJson } from '@/lib/stored-json';

// 書き込みに失敗しても、このタブの中では完了の印を保つ（lib/stored-json.ts）
export const progressStore = createStoredJson<string[]>('completed-pages', []);

export function useProgress() {
  const completedPaths = useSyncExternalStore(progressStore.subscribe, progressStore.getSnapshot);

  const toggleCompleted = useCallback((path: string) => {
    const current = progressStore.getSnapshot();
    const isCompleted = current.includes(path);
    const next = isCompleted
      ? current.filter((p) => p !== path)
      : [...current, path];
    progressStore.save(next);
  }, []);

  const isCompleted = useCallback(
    (path: string) => completedPaths.includes(path),
    [completedPaths],
  );

  /** 指定したパス一覧のうち、何件完了しているか（進捗率計算用） */
  const getProgressStats = useCallback((paths: string[]) => {
    const count = paths.filter(p => completedPaths.includes(p)).length;
    const total = paths.length;
    const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
    return { count, total, percentage };
  }, [completedPaths]);

  return { completedPaths, toggleCompleted, isCompleted, getProgressStats };
}
