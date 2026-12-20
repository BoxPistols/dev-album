import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getChallengePassCount, incrementChallengePassCount } from "./useAchievements";
import { useChatSettings } from "./useChatSettings";

// 容量切れなどで書き込みだけが失敗する状態
function failWrites() {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("quota", "QuotaExceededError");
  });
}

describe("書き込みが失敗するとき", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("チャレンジの正解数は、このタブの中では増え続ける", () => {
    localStorage.setItem("challenge-pass-count", "9");
    failWrites();
    expect(incrementChallengePassCount()).toBe(10);
    expect(getChallengePassCount()).toBe(10);
    expect(incrementChallengePassCount()).toBe(11);
  });

  it("APIキーを空にして書けなければ、保存済みの古いキーを項目ごと消す", () => {
    localStorage.setItem("chat-settings", JSON.stringify({ modelId: "gpt-6-luna", userApiKey: "old-key" }));
    const { result } = renderHook(() => useChatSettings());
    failWrites();
    act(() => result.current.setUserApiKey(""));
    expect(localStorage.getItem("chat-settings")).toBeNull();
  });

  it("書き込みも削除も失敗したら、キーが残っていることを知らせる", () => {
    localStorage.setItem("chat-settings", JSON.stringify({ modelId: "gpt-6-luna", userApiKey: "old-key" }));
    const { result } = renderHook(() => useChatSettings());
    failWrites();
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    act(() => result.current.setUserApiKey(""));
    expect(result.current.staleKeyStored).toBe(true);
  });
});
