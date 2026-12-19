// サイトのデータを遮断したブラウザーでは、window.localStorage・window.sessionStorageを読むだけでSecurityErrorになる。
// アプリの各所（学習記録・テーマ・レイアウトなど）は読める前提で書かれており、1か所でも投げると画面が真っ白になる。
// そこで起動の最初に1度だけ確かめ、読めなければ、タブを開いている間だけ値を覚えるメモリ上のStorageに差し替える。

type StorageName = "localStorage" | "sessionStorage";
const STORAGE_NAMES: readonly StorageName[] = ["localStorage", "sessionStorage"];

/** Storageと同じ使い方ができる、メモリ上の置き場。ページを閉じると消える */
export class MemoryStorage implements Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem" | "clear"> {
  private readonly data = new Map<string, string>();

  get length(): number {
    return this.data.size;
  }

  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null;
  }

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    // 本物のStorageと同じく、値は文字列にして持つ
    this.data.set(key, String(value));
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }

  clear(): void {
    this.data.clear();
  }
}

/**
 * localStorage・sessionStorageのうち、読めないものをMemoryStorageに差し替える。
 * 戻り値は差し替えた名前の一覧（読めるものは触らない）。
 */
export function installStorageFallback(target: object): StorageName[] {
  const replaced: StorageName[] = [];
  for (const name of STORAGE_NAMES) {
    try {
      void (target as Record<StorageName, unknown>)[name];
      continue;
    } catch {
      // 読めないので、下で差し替える
    }
    try {
      Object.defineProperty(target, name, { value: new MemoryStorage(), configurable: true });
      replaced.push(name);
    } catch {
      // 差し替えられない環境では、元の振る舞い（読むと例外）のまま残す
    }
  }
  return replaced;
}
