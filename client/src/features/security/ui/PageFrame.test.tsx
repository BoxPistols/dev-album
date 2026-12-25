import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import PageFrame from "./PageFrame";

const TITLE = "攻撃者のブラウザに表示されたページ";
const frames = () => Array.from(document.querySelectorAll("iframe"));

afterEach(cleanup);

it("中身が変わったら、srcdocを書き換えずに新しい枠を作り、読み込めてから入れ替える", () => {
  const { rerender } = render(<PageFrame html="<p>1" title={TITLE} />);
  const [first] = frames();
  fireEvent.load(first);

  rerender(<PageFrame html="<p>2" title={TITLE} />);
  const [old, next] = frames();
  // 読み込む間は前の枠を見せ、次の枠は読み上げとTabの対象から外す
  expect(old).toBe(first);
  expect(old.srcdoc).toBe("<p>1");
  expect(screen.getByTitle(TITLE)).toBe(first);
  expect(next.getAttribute("aria-hidden")).toBe("true");
  expect(next.tabIndex).toBe(-1);

  fireEvent.load(next);
  expect(frames()).toEqual([next]);
  expect(screen.getByTitle(TITLE)).toBe(next);
  expect(next.hasAttribute("aria-hidden")).toBe(false);
  expect(next.getAttribute("sandbox")).toBe("");
});

it("読み込む間にまた変わったら最後の中身に入れ替え、元に戻ったら前の枠を残す", () => {
  const { rerender } = render(<PageFrame html="<p>1" title={TITLE} />);
  const [first] = frames();
  rerender(<PageFrame html="<p>2" title={TITLE} />);
  rerender(<PageFrame html="<p>1" title={TITLE} />);
  expect(frames()).toEqual([first]);

  rerender(<PageFrame html="<p>2" title={TITLE} />);
  rerender(<PageFrame html="<p>3" title={TITLE} />);
  expect(frames().map((frame) => frame.srcdoc)).toEqual(["<p>1", "<p>3"]);
  fireEvent.load(frames()[1]);
  expect(frames().map((frame) => frame.srcdoc)).toEqual(["<p>3"]);
});

it("前の枠にあったフォーカスは入れ替えた枠へ移し、ほかの場所にあれば動かさない", () => {
  const view = (html: string) => (
    <>
      <button type="button">送信</button>
      <PageFrame html={html} title={TITLE} />
    </>
  );
  const { rerender } = render(view("<p>1"));
  const button = screen.getByRole("button");
  button.focus();
  rerender(view("<p>2"));
  fireEvent.load(frames()[1]);
  expect(document.activeElement).toBe(button);

  frames()[0].focus();
  rerender(view("<p>3"));
  fireEvent.load(frames()[1]);
  expect(frames()).toHaveLength(1);
  expect(document.activeElement).toBe(frames()[0]);
});
