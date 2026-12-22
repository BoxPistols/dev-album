import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

function Broken(): never {
  throw new Error("描画の失敗");
}

describe("ErrorBoundary", () => {
  beforeEach(() => {
    // 再読込中の印はモジュールが持つので、テストごとに読み直す
    vi.resetModules();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function renderBroken(reloading: boolean) {
    const { handleVitePreloadError } = await import("@/lib/vite-preload-error");
    const { default: ErrorBoundary } = await import("./ErrorBoundary");
    if (reloading) {
      handleVitePreloadError(new Event("vite:preloadError", { cancelable: true }), {
        reload: vi.fn(),
        storage: { getItem: () => null, setItem: () => {} },
      });
    }
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    );
  }

  it("自動再読込の途中は、エラーではなく更新中だと伝える", async () => {
    await renderBroken(true);
    expect(screen.getByRole("status").textContent).toBe("最新のページを読み込んでいます");
    expect(screen.queryByText("予期しないエラーが発生しました")).toBeNull();
  });

  it("再読込中でなければ、エラー画面と再読込ボタンを出す", async () => {
    await renderBroken(false);
    expect(screen.getByText("予期しないエラーが発生しました")).toBeTruthy();
    expect(screen.getByRole("button", { name: "ページをリロード" })).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
  });
});
