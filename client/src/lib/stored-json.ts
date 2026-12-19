import { readStorage, writeStorage } from "./storage-fallback";

export interface StoredJson<T> {
  /** useSyncExternalStoreに渡す購読 */
  subscribe: (listener: () => void) => () => void;
  /** 今の値。ストレージが外から変わっていれば読み直し、変わっていなければ同じ参照を返す */
  getSnapshot: () => T;
  /** 値を変えて購読者に知らせる。戻り値は保存できたかどうか */
  save: (next: T) => boolean;
}

/**
 * localStorageの1つのキーにJSONで置く値を、useSyncExternalStoreで読める形にする。
 * 書き込みに失敗しても（容量切れなど）、このタブの中では新しい値を返し続ける。
 * 保存値が壊れていたら（JSONとして読めなければ）、fallbackを返す。
 */
export function createStoredJson<T>(key: string, fallback: T): StoredJson<T> {
  const listeners = new Set<() => void>();
  // 最後にストレージで見た文字列。undefinedはまだ読んでいない印
  let storedRaw: string | null | undefined;
  let value = fallback;

  const parse = (raw: string | null): T => {
    if (raw === null) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot() {
      const raw = readStorage(key);
      if (raw !== storedRaw) {
        storedRaw = raw;
        value = parse(raw);
      }
      return value;
    },
    save(next) {
      const json = JSON.stringify(next);
      const saved = writeStorage(key, json);
      // 書けなければ今のストレージの中身を覚えておき、それが外から変わるまで手元の値を返す
      storedRaw = saved ? json : readStorage(key);
      value = next;
      listeners.forEach((listener) => listener());
      return saved;
    },
  };
}
