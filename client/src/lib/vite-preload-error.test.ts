import { describe, expect, it, vi } from "vitest";
import {
  PRELOAD_RELOAD_COOLDOWN_MS,
  PRELOAD_RELOAD_KEY,
  handleVitePreloadError,
} from "./vite-preload-error";

function createStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

const preloadError = () => new Event("vite:preloadError", { cancelable: true });

describe("handleVitePreloadError", () => {
  it("初回はエラーを抑止して再読込し、時刻を残す", () => {
    const event = preloadError();
    const reload = vi.fn();
    const storage = createStorage();

    const reloaded = handleVitePreloadError(event, { reload, storage, now: () => 100_000 });

    expect(reloaded).toBe(true);
    expect(event.defaultPrevented).toBe(true);
    expect(reload).toHaveBeenCalledOnce();
    expect(storage.getItem(PRELOAD_RELOAD_KEY)).toBe("100000");
  });

  it("再読込の直後に再発したら再読込せず、エラーを通常の処理へ渡す", () => {
    const event = preloadError();
    const reload = vi.fn();
    const storage = createStorage({ [PRELOAD_RELOAD_KEY]: "100000" });

    const reloaded = handleVitePreloadError(event, {
      reload,
      storage,
      now: () => 100_000 + PRELOAD_RELOAD_COOLDOWN_MS - 1,
    });

    expect(reloaded).toBe(false);
    expect(event.defaultPrevented).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("時間を置いた再発は再び自動で復旧させる", () => {
    const reload = vi.fn();
    const storage = createStorage({ [PRELOAD_RELOAD_KEY]: "100000" });

    const reloaded = handleVitePreloadError(preloadError(), {
      reload,
      storage,
      now: () => 100_000 + PRELOAD_RELOAD_COOLDOWN_MS,
    });

    expect(reloaded).toBe(true);
    expect(reload).toHaveBeenCalledOnce();
    expect(storage.getItem(PRELOAD_RELOAD_KEY)).toBe(String(100_000 + PRELOAD_RELOAD_COOLDOWN_MS));
  });

  it("保存された値が数値でなければ、初回として扱う", () => {
    const event = preloadError();
    const reload = vi.fn();
    const storage = createStorage({ [PRELOAD_RELOAD_KEY]: "abc" });

    expect(handleVitePreloadError(event, { reload, storage, now: () => 100_000 })).toBe(true);
    expect(event.defaultPrevented).toBe(true);
    expect(storage.getItem(PRELOAD_RELOAD_KEY)).toBe("100000");
  });

  it("オフラインなら再読込しない", () => {
    const event = preloadError();
    const reload = vi.fn();

    expect(
      handleVitePreloadError(event, { reload, storage: createStorage(), online: false }),
    ).toBe(false);
    expect(event.defaultPrevented).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("時刻を残せなければ再読込しない", () => {
    const event = preloadError();
    const reload = vi.fn();
    const storage = {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota");
      },
    };

    expect(handleVitePreloadError(event, { reload, storage, now: () => 100_000 })).toBe(false);
    expect(event.defaultPrevented).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("sessionStorageの取得そのものが例外になっても、再読込せずに返す", () => {
    const event = preloadError();
    const reload = vi.fn();
    const blocked = vi.spyOn(window, "sessionStorage", "get").mockImplementation(() => {
      throw new Error("blocked");
    });

    try {
      expect(handleVitePreloadError(event, { reload })).toBe(false);
      expect(event.defaultPrevented).toBe(false);
      expect(reload).not.toHaveBeenCalled();
    } finally {
      blocked.mockRestore();
    }
  });

  it("ストレージが使えなければ再読込しない", () => {
    const event = preloadError();
    const reload = vi.fn();
    const storage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: vi.fn(),
    };

    expect(handleVitePreloadError(event, { reload, storage })).toBe(false);
    expect(event.defaultPrevented).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
