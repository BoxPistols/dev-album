import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDemoChannel, type DemoParams } from "@/features/threejs/useDemoChannel";

const reduceMotion = (matches: boolean) => vi.stubGlobal("matchMedia", () => ({ matches }));

/** iframeの代わり。中のデモに届いた合図を覚える */
function setup(params: DemoParams | undefined, pausable = true) {
  const inner = { postMessage: vi.fn() };
  const frame = { current: { contentWindow: inner } as unknown as HTMLIFrameElement };
  const hook = renderHook(({ values }) => useDemoChannel(frame, values, pausable), { initialProps: { values: params } });
  /** `source`のiframeから、準備ができた合図が届いたことにする */
  const ready = (source: unknown) => act(() => {
    const event = new MessageEvent("message", { data: { type: "demo-ready" } });
    Object.defineProperty(event, "source", { value: source });
    window.dispatchEvent(event);
  });
  const sent = () => inner.postMessage.mock.calls.map(([message]) => message as unknown);
  return { ...hook, inner, ready, sent };
}

describe("useDemoChannel", () => {
  beforeEach(() => { reduceMotion(false); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it("デモの準備ができたら、そのときの最新の値と一時停止の状態を送り返す", () => {
    const { rerender, result, inner, ready, sent } = setup({ sun: 10 });
    rerender({ values: { sun: 32 } });
    act(() => result.current.setPaused(true));
    inner.postMessage.mockClear();
    ready(inner);
    expect(sent()).toEqual([{ type: "demo-params", values: { sun: 32 } }, { type: "demo-pause", paused: true }]);
  });

  it("別のiframeから届いた合図には応えない", () => {
    const { inner, ready, sent } = setup({ sun: 10 });
    inner.postMessage.mockClear();
    ready({ postMessage: vi.fn() });
    ready(null);
    expect(sent()).toEqual([]);
  });

  it("値は、中身が変わったときだけ送る", () => {
    const { rerender, inner, sent } = setup({ sun: 10 });
    inner.postMessage.mockClear();
    rerender({ values: { sun: 10 } });
    expect(sent()).toEqual([]);
    rerender({ values: { sun: 11 } });
    expect(sent()).toEqual([{ type: "demo-params", values: { sun: 11 } }]);
  });

  it("動きを減らす設定では、止めるボタンを出すデモだけを止めた状態から始める", () => {
    reduceMotion(true);
    expect(setup(undefined, true).result.current.paused).toBe(true);
    expect(setup(undefined, false).result.current.paused).toBe(false);
  });
});
