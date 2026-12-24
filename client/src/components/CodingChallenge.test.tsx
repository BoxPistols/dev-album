import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/contexts/ThemeContext";
import CodingChallenge from "./CodingChallenge";

describe("CodingChallenge", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }));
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

  const press = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name }));
  const type = (value: string) =>
    fireEvent.change(screen.getByRole("textbox"), { target: { value } });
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
        window.dispatchEvent(
          new MessageEvent("message", {
            data: { type: "preview-error", message },
            source,
          }),
        );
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
    expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe(
      answer,
    );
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

describe("CodingChallenge: 書き換える行", () => {
  const initialCode =
    "const left = 1, right = 3;\nbox.y = 0; // 平均にする\nbox.z = atan2(0, 2);\nrender(box);";
  const editor = () => screen.getByRole("textbox") as HTMLTextAreaElement;
  const press = (name: string | RegExp) =>
    fireEvent.click(screen.getByRole("button", { name }));
  const type = (value: string) =>
    fireEvent.change(editor(), { target: { value } });
  const status = () => screen.getByRole("status").textContent ?? "";
  /** 印の付いた行と、その状態 */
  const marked = () =>
    Array.from(
      document.querySelectorAll<HTMLElement>("[data-mark]"),
      ({ dataset }) => `${dataset.line}:${dataset.mark}`,
    );
  const selected = () =>
    editor().value.slice(editor().selectionStart, editor().selectionEnd);

  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }));
    Element.prototype.scrollIntoView = vi.fn();
    render(
      <ThemeProvider>
        <CodingChallenge
          title="箱を浮かべる"
          description="2行を直す"
          initialCode={initialCode}
          answer={
            "box.y = (left + right) / 2;\nbox.z = atan2(right - left, 2);"
          }
          keywords={["(left + right) / 2", "atan2(right - left, 2)"]}
          edits={["box.y = 0;", "box.z ="]}
          hints={["平均のヒント", "傾きのヒント"]}
        />
      </ThemeProvider>,
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("チェックすると、済んでいない最初の行が、エディタの枠の中に見える所まで動く", () => {
    // jsdomは配置を計算しないので、1行を100pxとして答えさせる
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(
      function (this: HTMLElement) {
        return (Number(this.dataset.line) - 1) * 100;
      },
    );
    const pane = document.querySelector(".overflow-y-auto")!;
    pane.scrollTop = 0;
    type(initialCode.replace("box.y = 0", "box.y = (left + right) / 2"));
    expect(pane.scrollTop).toBe(0);
    press("チェックする");
    expect(pane.scrollTop).toBe(200);
    vi.restoreAllMocks();
  });

  it("押す前から印が付き、行の番号を押すと、書き換える部分が選ばれる", () => {
    expect(marked()).toEqual(["2:todo", "3:todo"]);
    expect(
      Array.from(document.querySelectorAll("mark"), (mark) => mark.textContent),
    ).toEqual(["0", "0"]);
    press("3行目へ移動（まだ書き換えていません）");
    expect(document.activeElement).toBe(editor());
    expect(selected()).toBe("0");
    expect(editor().selectionStart).toBe(initialCode.indexOf("0, 2"));
  });

  it("何も書かずに押すと、書き換えていないことと、その行を伝える", () => {
    press("チェックする");
    expect(status()).toContain("まだ書き換えていません");
    expect(status()).toContain("2行目");
    expect(status()).toContain("3行目");
    expect(status()).not.toMatch(/0つ|もう少し/);
  });

  it("1行だけ合っていれば、残りの行だけを指し、ヒントもその行の分から出す", () => {
    type(
      initialCode
        .replace("box.y = 0", "box.y = (left + right) / 2")
        .replace("atan2(0", "atan2(left"),
    );
    expect(marked()).toEqual(["2:edited", "3:edited"]);
    press("チェックする");
    expect(marked()).toEqual(["2:ok", "3:wrong"]);
    expect(status()).toContain("2行のうち1行が合っています");
    expect(status()).not.toContain("2行目");
    press("ヒントを見る");
    expect(screen.getByText("傾きのヒント")).toBeTruthy();
    // 直し始めた行だけ、結果を消す
    type(editor().value.replace("atan2(left", "atan2(right"));
    expect(marked()).toEqual(["2:ok", "3:edited"]);
  });

  it("どれも違えば「もう少し」と言わず、正解すればどの行にも合っている印が付く", () => {
    type(
      initialCode
        .replace("box.y = 0", "box.y = 1")
        .replace("atan2(0", "atan2(1"),
    );
    press("チェックする");
    expect(status()).toContain("まだ合っている行がありません");
    type(
      initialCode
        .replace("box.y = 0", "box.y = (left + right) / 2")
        .replace("atan2(0", "atan2(right - left"),
    );
    press("チェックする");
    expect(status()).toBe("正解");
    expect(marked()).toEqual(["2:ok", "3:ok"]);
    press("リセット");
    expect(marked()).toEqual(["2:todo", "3:todo"]);
  });

  const solved = initialCode
    .replace("box.y = 0", "box.y = (left + right) / 2")
    .replace("atan2(0", "atan2(right - left");
  const rows = () =>
    screen.queryAllByRole("listitem").map(({ textContent }) => textContent);

  it("書き方の誤りは、止まった行を示す。押すと、文字を選ばずに行の終わりへ動く", () => {
    type(solved.replace("render(box);", "render(box;"));
    press("チェックする");
    expect(status()).toContain("書き方に誤り");
    // 読めないコードは動かないので、語がそろっていても「合っています」とは言わない
    expect(marked()).toEqual(["2:edited", "3:edited", "4:wrong"]);
    expect(rows()).toHaveLength(1);
    press(/^4行目/);
    expect(selected()).toBe("");
    expect(editor().selectionStart).toBe(editor().value.length);
  });

  it("済んでいない行と、書き方の誤りがある行を、上から並べる", () => {
    type(
      solved
        .replace("(left + right) / 2", "0")
        .replace("render(box);", "render(box;"),
    );
    press("チェックする");
    expect(marked()).toEqual(["2:todo", "3:edited", "4:wrong"]);
    expect(rows()[0]).toContain("2行目");
    expect(rows()[1]).toContain(
      "4行目この行の、括弧・引用符・カンマを見直して",
    );
  });

  it("書き換える行の中に誤りがあれば、止まった行ではなく、その行を指す", () => {
    // 閉じる括弧が無いので、読むのは次の行で止まる
    type(solved.replace("left, 2);", "left, 2"));
    press("チェックする");
    expect(marked()).toEqual(["2:edited", "3:wrong"]);
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toContain("この行の、括弧・引用符・カンマを見直して");
    expect(rows()[0]).toContain("3行目");
  });

  it("2つの行の答えを取り違えたら、正解にせず、どちらの行も指す", () => {
    type(
      initialCode
        .replace("box.y = 0", "box.y = atan2(right - left, 2)")
        .replace("atan2(0, 2)", "(left + right) / 2"),
    );
    press("チェックする");
    expect(marked()).toEqual(["2:wrong", "3:wrong"]);
    expect(status()).not.toContain("正解");
  });

  it("書き換える行を消すと、消えた行を、元のコードと一緒に示す", () => {
    const [first, , ...rest] = solved.split("\n");
    type([first, ...rest].join("\n"));
    expect(
      screen.getByRole("button", { name: "消えた行の場所へ移動（2行目）" }),
    ).toBeTruthy();
    press("チェックする");
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toContain("box.y = 0;");
    press(/^消えた行の場所へ移動/);
    expect(selected()).toBe("");
    expect(editor().selectionStart).toBe(first.length);
  });

  it("元のコードをほとんど消したときは、行ごとの案内を出さない", () => {
    type("");
    press("チェックする");
    expect(status()).toContain("リセット");
    expect(rows()).toEqual([]);
    cleanup();
    render(
      <ThemeProvider>
        <CodingChallenge
          title="2つの空欄"
          description="埋める"
          initialCode={"const a = ___;\nconst b = compute(a);\nconst c = ___;"}
          answer={"const a = first;\nconst b = compute(a);\nconst c = second;"}
          keywords={["first", "second"]}
        />
      </ThemeProvider>,
    );
    type("first; second;");
    press("チェックする");
    expect(status()).toContain("リセット");
    expect(rows()).toEqual([]);
  });

  it("枠で囲むのは、これから書き換える部分だけ", () => {
    const boxed = () => document.querySelectorAll("mark.outline-dashed").length;
    expect(boxed()).toBe(2);
    type(solved);
    expect(boxed()).toBe(0);
    type(solved.replace("right - left", "right"));
    press("チェックする");
    expect(boxed()).toBe(1);
  });

  it("Escのあとは、Shift+Tabでも編集欄から抜けられる", () => {
    const field = editor();
    fireEvent.keyDown(field, { key: "Escape" });
    fireEvent.keyDown(field, { key: "Shift" });
    expect(fireEvent.keyDown(field, { key: "Tab", shiftKey: true })).toBe(true);
    expect(fireEvent.keyDown(field, { key: "Tab", shiftKey: true })).toBe(
      false,
    );
  });
});
