import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useChatApi } from "./useChatApi";

// 残量のヘッダーだけを持つ応答。本文は使わない
function quotaResponse(status: number, remaining: number): Response {
  return new Response(status === 200 ? "{}" : '{"error":"quota_exhausted"}', {
    status,
    headers: {
      "X-Chat-Tier": "anonymous",
      "X-RateLimit-Remaining": String(remaining),
      "X-RateLimit-Limit": "15",
    },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("useChatApiの残量の読み取り", () => {
  it("送信より遅れて届いた読み取りで、送信後の残量を上書きしない", async () => {
    let resolveGet: (r: Response) => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init?: RequestInit) =>
        init?.method === "GET"
          ? new Promise<Response>((resolve) => {
              resolveGet = resolve;
            })
          : Promise.resolve(quotaResponse(429, 0)),
      ),
    );
    const { result } = renderHook(() => useChatApi());

    let pendingGet: Promise<void> = Promise.resolve();
    act(() => {
      pendingGet = result.current.refreshQuota();
    });
    await act(() => result.current.sendMessage("質問"));
    expect(result.current.quota.remaining).toBe(0);

    // 送信前の残量（15）が後から届いても、送信後の0のまま
    await act(async () => {
      resolveGet(quotaResponse(200, 15));
      await pendingGet;
    });
    expect(result.current.quota.remaining).toBe(0);
  });

  it("送信中は読み取りを始めない", async () => {
    let resolvePost: (r: Response) => void = () => {};
    const fetchMock = vi.fn((_url: string, init?: RequestInit) =>
      init?.method === "GET"
        ? Promise.resolve(quotaResponse(200, 15))
        : new Promise<Response>((resolve) => {
            resolvePost = resolve;
          }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useChatApi());

    let sending: Promise<void> = Promise.resolve();
    act(() => {
      sending = result.current.sendMessage("質問");
    });
    await act(() => result.current.refreshQuota());
    expect(fetchMock.mock.calls.filter(([, init]) => init?.method === "GET")).toHaveLength(0);

    await act(async () => {
      resolvePost(quotaResponse(429, 0));
      await sending;
    });
  });
});
