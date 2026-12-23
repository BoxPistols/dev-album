import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LayoutProvider } from "@/contexts/LayoutContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import KeyboardNav from "./KeyboardNav";

describe("KeyboardNav", () => {
  const scrollTo = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("scrollTo", scrollTo);
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    scrollTo.mockReset();
  });

  function renderPage() {
    render(
      <ThemeProvider>
        <LayoutProvider>
          <button type="button">ふつうのボタン</button>
          <div role="slider" tabIndex={0} aria-valuenow={5} aria-label="強さ" onKeyDown={(event) => event.preventDefault()} />
          <KeyboardNav />
        </LayoutProvider>
      </ThemeProvider>,
    );
  }

  it("Homeキーで、ページの先頭へ戻る", () => {
    renderPage();
    fireEvent.keyDown(screen.getByRole("button", { name: "ふつうのボタン" }), { key: "Home" });
    expect(scrollTo).toHaveBeenCalledOnce();
  });

  it("スライダーが使ったHomeキーでは、ページを動かさない", () => {
    renderPage();
    fireEvent.keyDown(screen.getByRole("slider", { name: "強さ" }), { key: "Home" });
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("スライダーを選んだままCtrlと→を押すと、次のページへ進む", () => {
    window.history.replaceState(null, "", "/threejs/dataviz/picking");
    renderPage();
    fireEvent.keyDown(screen.getByRole("slider", { name: "強さ" }), { key: "ArrowRight", ctrlKey: true });
    expect(window.location.pathname).toBe("/threejs/dataviz/react");
  });
});
