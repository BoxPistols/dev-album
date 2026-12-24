import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import GitTerminal from "./GitTerminal";

const input = () => screen.getByRole<HTMLInputElement>("textbox");
const type = (line: string) => {
  fireEvent.change(input(), { target: { value: line } });
  fireEvent.submit(input().form!);
};
const log = () => screen.getByRole("log");
const button = (name: RegExp | string) => screen.getByRole("button", { name });

describe("GitTerminal", () => {
  beforeEach(() => {
    render(<GitTerminal id="commit" />);
  });

  it("ボタンで編集し、コマンドを打つと、出力と図が変わる", () => {
    fireEvent.click(button("hello.txtを作る"));
    type("git status");
    expect(log().textContent).toContain("Untracked files:");
    type("git add hello.txt");
    const staged = screen.getByRole("region", { name: "ステージの中身" });
    expect(within(staged).getByText("hello.txt")).toBeTruthy();
    expect(screen.getAllByRole("img", { name: "達成" })).toHaveLength(2);
    expect(input().value).toBe("");
  });

  it("達成した数を、入力欄のそばの説明でも伝える", () => {
    const status = () => screen.getAllByRole("status")[0].textContent;
    fireEvent.click(button("hello.txtを作る"));
    expect(status()).not.toContain("ミッションを達成");
    type("git status");
    expect(status()).toContain("ミッションを達成（1 / 4）");
    type("ls");
    expect(status()).not.toContain("ミッションを達成");
  });

  it("よく使うコマンドは、入力欄に入る", () => {
    fireEvent.click(button("git status"));
    expect(input().value).toBe("git status");
    expect(log().textContent).not.toContain("On branch");
  });

  it("上下キーで、打った行をたどり、打ちかけの行に戻る", () => {
    type("git status");
    type("git log");
    fireEvent.change(input(), { target: { value: "git d" } });
    const up = () => fireEvent.keyDown(input(), { key: "ArrowUp" });
    const down = () => fireEvent.keyDown(input(), { key: "ArrowDown" });
    up();
    expect(input().value).toBe("git log");
    up();
    up();
    expect(input().value).toBe("git status");
    down();
    down();
    expect(input().value).toBe("git d");
  });

  it("続きがあるときだけTabを使い、無いときは次の部品へ進める", () => {
    fireEvent.change(input(), { target: { value: "git comm" } });
    expect(fireEvent.keyDown(input(), { key: "Tab" })).toBe(false);
    expect(input().value).toBe("git commit ");
    expect(fireEvent.keyDown(input(), { key: "Tab" })).toBe(true);
  });

  it("何行かを貼り付けると、上から順に実行する", () => {
    fireEvent.paste(input(), {
      clipboardData: { getData: () => "git status\ngit log --oneline\ngit d" },
    });
    expect(log().textContent).toContain("On branch main");
    expect(log().textContent).toContain("Initial commit");
    expect(input().value).toBe("git d");
  });

  it("打ち間違いには、英語の出力と日本語の助けを返す", () => {
    type("git stauts");
    expect(log().textContent).toContain("is not a git command");
    expect(screen.getByText(/「git status」の/)).toBeTruthy();
  });

  it("最初の状態に戻せる", () => {
    fireEvent.click(button("hello.txtを作る"));
    fireEvent.click(button("最初の状態に戻す"));
    const files = screen.getByRole("region", { name: "作業ツリーの中身" });
    expect(within(files).queryByText("hello.txt")).toBeNull();
  });
});
