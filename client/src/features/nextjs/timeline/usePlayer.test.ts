import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { usePlayer } from "./usePlayer";

let reduced = false;
const listeners = new Set<() => void>();
const setReduced = (value: boolean) =>
  act(() => {
    reduced = value;
    listeners.forEach((listener) => listener());
  });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  vi.stubGlobal("matchMedia", () => ({
    get matches() {
      return reduced;
    },
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  listeners.clear();
  reduced = false;
});

/** 1000ミリ秒ごとに説明がある帯 */
const next = (time: number) => Math.min(4000, (Math.floor(time / 1000) + 1) * 1000);
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

it("再生の途中で「動きを減らす」を解除すると、流れる再生に変わる", () => {
  reduced = true;
  const { result } = renderHook(() => usePlayer(4000, next));
  act(() => result.current.toggle());
  wait(1000);
  setReduced(false);
  wait(1000);
  expect(result.current.isPlaying).toBe(true);
  expect(result.current.time).toBeGreaterThan(300);
  expect(result.current.time).toBeLessThan(700);
});

it("再生の途中で「動きを減らす」にすると、説明のある時刻だけへ移る", () => {
  const { result } = renderHook(() => usePlayer(4000, next));
  act(() => result.current.toggle());
  wait(1000);
  setReduced(true);
  const { time } = result.current;
  wait(1000);
  expect(result.current.time).toBe(time);
  wait(1000);
  expect(result.current.time).toBe(1000);
});
