import { describe, expect, it } from "vitest";
import { MemoryStorage, installStorageFallback } from "./storage-fallback";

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
