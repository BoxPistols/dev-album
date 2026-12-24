import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/contexts/ThemeContext";
import CodingChallenge from "./CodingChallenge";

describe("CodingChallenge", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    render(
      <ThemeProvider>
        <CodingChallenge
          title="名前を出す"
          description="空欄を埋める"
          initialCode={"function App() {\n  return <p>{___}</p>;\n}"}
          answer={"function App() {\n  return <p>{name}</p>;\n}"}
          keywords={["{name}"]}
          hints={["ヒントその1", "ヒントその2"]}
          preview
        />
      </ThemeProvider>,
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    localStorage.clear();
  });

  const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  const type = (value: string) => fireEvent.change(screen.getByRole("textbox"), { target: { value } });
  const status = () => screen.getByRole("status").textContent ?? "";

  it("ヒントは1つ目から出て、続けて押すと次へ進み、最後まで見たら1つ目に戻れる", () => {
    press("ヒントを見る");
    expect(screen.getByText("ヒントその1")).toBeTruthy();
    press("次のヒント");
    expect(screen.getByText("ヒントその2")).toBeTruthy();
    press("最初のヒントに戻る");
    expect(screen.getByText("ヒントその1")).toBeTruthy();
  });

  it("空欄が残っていれば数を伝え、閉じタグが無ければ書き方の誤りを伝える", () => {
    press("チェックする");
    expect(status()).toContain("あと1か所");
    type("function App() {\n  return <p>{name};\n}");
    expect(status()).toBe("");
    press("チェックする");
    expect(status()).toContain("書き方に誤り");
  });

  it("必要な語がそろっていても、結果枠で動かなかったコードは正解にしない", () => {
    type("function App() {\n  return <p>{name}</p>;\n}");
    press("チェックする");
    expect(status()).toBe("正解");

    const frame = screen.getByTitle("プレビュー") as HTMLIFrameElement;
    const notify = (message: string, source: Window | null) =>
      act(() => {
        window.dispatchEvent(new MessageEvent("message", { data: { type: "preview-error", message }, source }));
      });
    // ほかの枠からの知らせと、部品の読み込みの失敗は、採点に入れない
    notify("別の枠のエラー", window);
    notify("Three.jsの読み込みに失敗しました", frame.contentWindow);
    expect(status()).toBe("正解");

    notify("Uncaught role is not defined", frame.contentWindow);
    expect(status()).toContain("いまは動いていない");
    expect(status()).toContain("role is not defined");
  });

  it("正解すると解答済みになり、同じ問題を2回解いても1問と数える", () => {
    vi.useFakeTimers();
    const answer = "function App() {\n  return <p>{name}</p>;\n}";
    const solve = () => {
      type(answer);
      press("チェックする");
      act(() => vi.advanceTimersByTime(1000));
    };
    expect(screen.queryByText("解答済み")).toBeNull();
    solve();
    expect(screen.getByText("解答済み")).toBeTruthy();
    press("リセット");
    solve();
    expect(localStorage.getItem("challenge-pass-count")).toBe("1");

    press("リセット");
    press("前に解いたコードを開く");
    expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe(answer);
  });

  it("結果の枠で動かなかったコードは、解いた問題に入れない", () => {
    vi.useFakeTimers();
    type("function App() {\n  return <p>{name}</p>;\n}");
    press("チェックする");
    const frame = screen.getByTitle("プレビュー") as HTMLIFrameElement;
    act(() => {
      vi.advanceTimersByTime(300);
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { type: "preview-error", message: "name is not defined" },
          source: frame.contentWindow,
        }),
      );
    });
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.queryByText("解答済み")).toBeNull();
    expect(localStorage.getItem("challenge-pass-count")).toBeNull();
  });
});
