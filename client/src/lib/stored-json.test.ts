import { beforeEach, describe, expect, it, vi } from "vitest";
import { createStoredJson } from "./stored-json";

const KEY = "stored-json-test";

describe("createStoredJson", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("保存が無ければfallbackを返し、保存すると読み直しても同じ値になる", () => {
    const store = createStoredJson<string[]>(KEY, []);
    expect(store.getSnapshot()).toEqual([]);
    expect(store.save(["/a"])).toBe(true);
    expect(localStorage.getItem(KEY)).toBe('["/a"]');
    expect(createStoredJson<string[]>(KEY, []).getSnapshot()).toEqual(["/a"]);
  });

  it("変わっていなければ同じ参照を返す（useSyncExternalStoreが再描画を繰り返さないように）", () => {
    localStorage.setItem(KEY, '["/a"]');
    const store = createStoredJson<string[]>(KEY, []);
    expect(store.getSnapshot()).toBe(store.getSnapshot());
  });

  it("ストレージが外から変わったら読み直す", () => {
    const store = createStoredJson<string[]>(KEY, []);
    store.save(["/a"]);
    localStorage.setItem(KEY, '["/b"]');
    expect(store.getSnapshot()).toEqual(["/b"]);
  });

  it("保存値が壊れていたらfallbackを返す", () => {
    localStorage.setItem(KEY, "{not json");
    expect(createStoredJson<string[]>(KEY, []).getSnapshot()).toEqual([]);
  });

  it("書き込みに失敗しても、このタブの中では新しい値を返し、購読者に知らせる", () => {
    const store = createStoredJson<string[]>(KEY, []);
    const listener = vi.fn();
    store.subscribe(listener);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
    });

    expect(store.save(["/a"])).toBe(false);
    expect(store.getSnapshot()).toEqual(["/a"]);
    expect(listener).toHaveBeenCalledOnce();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("購読を解除すると、もう知らせない", () => {
    const store = createStoredJson<string[]>(KEY, []);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    unsubscribe();
    store.save(["/a"]);
    expect(listener).not.toHaveBeenCalled();
  });

  it("JSONにできない値でも例外を出さず、タブの中では値を保つ", () => {
    const store = createStoredJson<{ self?: unknown }>("cyclic", {});
    const cyclic: { self?: unknown } = {};
    cyclic.self = cyclic;
    expect(store.save(cyclic)).toBe(false);
    expect(store.getSnapshot()).toBe(cyclic);
  });

  it("読み取りに失敗しても、キーが消えたとは見なさず手元の値を返す", () => {
    const store = createStoredJson<string[]>(KEY, []);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("quota", "QuotaExceededError");
    });
    store.save(["/a"]);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    expect(store.getSnapshot()).toEqual(["/a"]);
  });

  it("保存時に読み取りも失敗し、あとで読み取りが戻っても、手元の値を古い保存値で上書きしない", () => {
    localStorage.setItem(KEY, '["/old"]');
    const store = createStoredJson<string[]>(KEY, []);
    expect(store.getSnapshot()).toEqual(["/old"]);
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("quota", "QuotaExceededError");
    });
    const getItem = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    store.save(["/new"]);
    getItem.mockRestore();
    setItem.mockRestore();
    expect(store.getSnapshot()).toEqual(["/new"]);
  });

  it("一度も読めないまま保存に失敗し、あとで読み取りが戻っても、手元の値を保つ", () => {
    localStorage.setItem(KEY, '["/old"]');
    const store = createStoredJson<string[]>(KEY, []);
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("quota", "QuotaExceededError");
    });
    const getItem = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    store.save(["/new"]);
    getItem.mockRestore();
    setItem.mockRestore();
    expect(store.getSnapshot()).toEqual(["/new"]);
    // 基準を覚えた後は、外からの変更を読み直す
    localStorage.setItem(KEY, '["/other"]');
    expect(store.getSnapshot()).toEqual(["/other"]);
  });
});
