import { useCallback, useSyncExternalStore } from 'react';
import { createStoredJson } from '@/lib/stored-json';

// 書き込みに失敗しても、このタブの中ではブックマークを保つ（lib/stored-json.ts）
export const bookmarkStore = createStoredJson<string[]>('bookmarked-pages', []);

export function useBookmarks() {
  const bookmarks = useSyncExternalStore(bookmarkStore.subscribe, bookmarkStore.getSnapshot);

  const toggle = useCallback((path: string) => {
    const current = bookmarkStore.getSnapshot();
    const next = current.includes(path)
      ? current.filter((p) => p !== path)
      : [...current, path];
    bookmarkStore.save(next);
  }, []);

  const isBookmarked = useCallback(
    (path: string) => bookmarks.includes(path),
    [bookmarks],
  );

  return { bookmarks, toggle, isBookmarked };
}
