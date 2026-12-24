import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCopy } from "./useCopy";

const setClipboard = (clipboard: { writeText: (text: string) => Promise<void> } | undefined) =>
  Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true });

describe("useCopy", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    setClipboard(undefined);
  });

  it("書き込めたらcopiedにし、2秒で元に戻す", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    setClipboard({ writeText });
    const { result } = renderHook(() => useCopy());
    await act(() => result.current.copy("npm test"));
    expect(writeText).toHaveBeenCalledWith("npm test");
    expect(result.current.status).toBe("copied");
    act(() => void vi.advanceTimersByTime(2000));
    expect(result.current.status).toBe("idle");
  });

  it("許可されていないときは、コピーしたと言わない", async () => {
    setClipboard({ writeText: () => Promise.reject(new Error("NotAllowedError")) });
    const { result } = renderHook(() => useCopy());
    await act(() => result.current.copy("npm test"));
    expect(result.current.status).toBe("failed");
  });

  it("クリップボードの機能が無いブラウザでも、例外を出さない", async () => {
    setClipboard(undefined);
    const { result } = renderHook(() => useCopy());
    await act(() => result.current.copy("npm test"));
    expect(result.current.status).toBe("failed");
  });
});
