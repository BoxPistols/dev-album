import vm from "node:vm";
import { describe, expect, it } from "vitest";
import {
  MemoryStorage,
  STORAGE_FALLBACK_SCRIPT,
  installStorageFallback,
  readStorage,
  removeFromStorage,
  writeStorage,
} from "./storage-fallback";

const blocked = () => {
  throw new DOMException("Access is denied for this document.", "SecurityError");
};

describe("MemoryStorage", () => {
  it("無いキーはnullを返し、入れた値は文字列で返す", () => {
    const storage = new MemoryStorage();
    expect(storage.getItem("a")).toBeNull();
    storage.setItem("a", 1 as unknown as string);
    expect(storage.getItem("a")).toBe("1");
  });

  it("lengthとkeyで、入っているキーを順にたどれる", () => {
    const storage = new MemoryStorage();
    storage.setItem("a", "1");
    storage.setItem("b", "2");
    expect(storage.length).toBe(2);
    expect([storage.key(0), storage.key(1), storage.key(2)]).toEqual(["a", "b", null]);
  });

  it("removeItemとclearで消える", () => {
    const storage = new MemoryStorage();
    storage.setItem("a", "1");
    storage.setItem("b", "2");
    storage.removeItem("a");
    expect(storage.getItem("a")).toBeNull();
    storage.clear();
    expect(storage.length).toBe(0);
  });
});

describe("installStorageFallback", () => {
  it("読めないストレージだけをメモリ上のものに差し替える", () => {
    const real = new MemoryStorage();
    const target = {};
    Object.defineProperty(target, "localStorage", { get: blocked, configurable: true });
    Object.defineProperty(target, "sessionStorage", { value: real, configurable: true });

    expect(installStorageFallback(target)).toEqual(["localStorage"]);

    const { localStorage, sessionStorage } = target as { localStorage: Storage; sessionStorage: Storage };
    localStorage.setItem("completed-pages", "[]");
    expect(localStorage.getItem("completed-pages")).toBe("[]");
    expect(sessionStorage).toBe(real);
  });

  it("読めるときは何も差し替えない", () => {
    expect(installStorageFallback(window)).toEqual([]);
  });

  it("差し替えられないときは、例外を出さずに元のまま残す", () => {
    const target = {};
    Object.defineProperty(target, "localStorage", { get: blocked, configurable: false });
    Object.defineProperty(target, "sessionStorage", { get: blocked, configurable: false });

    expect(installStorageFallback(target)).toEqual([]);
    expect(() => (target as { localStorage: Storage }).localStorage).toThrow();
  });
});

describe("readStorage・writeStorage・removeFromStorage", () => {
  const quota = () => {
    throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
  };

  it("書けたらtrue、読めばその値が返る", () => {
    const storage = new MemoryStorage();
    expect(writeStorage("a", "1", storage)).toBe(true);
    expect(readStorage("a", storage)).toBe("1");
    expect(removeFromStorage("a", storage)).toBe(true);
    expect(readStorage("a", storage)).toBeNull();
  });

  it("容量切れなどで失敗しても例外を出さず、falseやnullを返す", () => {
    expect(writeStorage("a", "1", { setItem: quota })).toBe(false);
    expect(removeFromStorage("a", { removeItem: quota })).toBe(false);
    expect(readStorage("a", { getItem: quota })).toBeNull();
  });
});

describe("STORAGE_FALLBACK_SCRIPT（プレビューのiframe用）", () => {
  const run = (target: object) => {
    const source = STORAGE_FALLBACK_SCRIPT.replace(/^<script>/, "").replace(/<\/script>$/, "");
    vm.runInNewContext(source, { window: target });
  };

  it("<script>で始まり</script>で終わる", () => {
    expect(STORAGE_FALLBACK_SCRIPT.startsWith("<script>")).toBe(true);
    expect(STORAGE_FALLBACK_SCRIPT.endsWith("</script>")).toBe(true);
  });

  it("読めないストレージを、Storageと同じ使い方ができるものに差し替える", () => {
    const real = new MemoryStorage();
    const target = {};
    Object.defineProperty(target, "localStorage", { get: blocked, configurable: true });
    Object.defineProperty(target, "sessionStorage", { value: real, configurable: true });
    run(target);

    const { localStorage, sessionStorage } = target as { localStorage: Storage; sessionStorage: Storage };
    expect(sessionStorage).toBe(real);
    expect(localStorage.getItem("theme")).toBeNull();
    localStorage.setItem("theme", "dark");
    localStorage.setItem("count", 1 as unknown as string);
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(localStorage.getItem("count")).toBe("1");
    expect(localStorage.length).toBe(2);
    expect(localStorage.key(0)).toBe("theme");
    localStorage.removeItem("theme");
    expect(localStorage.length).toBe(1);
    localStorage.clear();
    expect(localStorage.length).toBe(0);
  });
});
