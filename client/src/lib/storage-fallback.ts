// サイトのデータを遮断したブラウザーでは、window.localStorage・window.sessionStorageを読むだけでSecurityErrorになる。
// アプリの各所（学習記録・テーマ・レイアウトなど）は読める前提で書かれており、1か所でも投げると画面が真っ白になる。
// そこで起動の最初に1度だけ確かめ、読めなければ、タブを開いている間だけ値を覚えるメモリ上のStorageに差し替える。
// 読めても書けない環境（容量切れなど）に備え、書き込みはreadStorage・writeStorage・removeFromStorageを通す。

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

/** localStorageから読む。読めなければnull */
export function readStorage(key: string, storage?: Pick<Storage, "getItem">): string | null {
  try {
    return (storage ?? localStorage).getItem(key);
  } catch {
    return null;
  }
}

/** localStorageへ書く。容量切れなどで書けなければfalseを返し、例外は出さない */
export function writeStorage(key: string, value: string, storage?: Pick<Storage, "setItem">): boolean {
  try {
    (storage ?? localStorage).setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** localStorageから消す。消せなければfalseを返し、例外は出さない */
export function removeFromStorage(key: string, storage?: Pick<Storage, "removeItem">): boolean {
  try {
    (storage ?? localStorage).removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/**
 * プレビューのiframe（srcdoc）に入れるスクリプト。iframeは別のwindowを持つので、親で差し替えても効かない。
 * 教材のデモが使うlocalStorageを、遮断されたブラウザーでもメモリ上で動かす。中身はinstallStorageFallbackと同じ
 */
export const STORAGE_FALLBACK_SCRIPT = `<script>
(function (w) {
  ['localStorage', 'sessionStorage'].forEach(function (name) {
    try { void w[name]; return; } catch (e) {}
    var data = new Map();
    var s = {
      getItem: function (k) { k = String(k); return data.has(k) ? data.get(k) : null; },
      setItem: function (k, v) { data.set(String(k), String(v)); },
      removeItem: function (k) { data.delete(String(k)); },
      clear: function () { data.clear(); },
      key: function (i) { var keys = Array.from(data.keys()); return i < keys.length ? keys[i] : null; }
    };
    Object.defineProperty(s, 'length', { get: function () { return data.size; } });
    try { Object.defineProperty(w, name, { value: s, configurable: true }); } catch (e) {}
  });
})(window);
<\/script>`;
