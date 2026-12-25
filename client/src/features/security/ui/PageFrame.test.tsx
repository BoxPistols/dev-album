import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import PageFrame from "./PageFrame";

const TITLE = "攻撃者のブラウザに表示されたページ";
const frames = () => Array.from(document.querySelectorAll("iframe"));
const contents = () => frames().map((frame) => frame.srcdoc);
/** 画面のコマを1つ進める */
const nextPaint = () => act(() => vi.advanceTimersToNextFrame());
/** 読み込めて、描かれるまで進める */
const loadAndPaint = (frame: HTMLIFrameElement) => {
  fireEvent.load(frame);
  nextPaint();
  nextPaint();
};

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["requestAnimationFrame", "cancelAnimationFrame"],
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("中身が変わったら、srcdocを書き換えずに新しい枠を作り、描かれてから入れ替える", () => {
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

  // 読み込めた時点ではまだ描かれていないので、2コマ待つ
  fireEvent.load(next);
  expect(frames()).toEqual([first, next]);
  nextPaint();
  expect(frames()).toEqual([first, next]);
  nextPaint();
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
  expect(contents()).toEqual(["<p>1", "<p>3"]);
  loadAndPaint(frames()[1]);
  expect(contents()).toEqual(["<p>3"]);
});

it.each([0, 1])(
  "読み込めてから%iコマ待ったところでまた変わったら、古い枠は見せない",
  (painted) => {
    const { rerender } = render(<PageFrame html="<p>1" title={TITLE} />);
    rerender(<PageFrame html="<p>2" title={TITLE} />);
    fireEvent.load(frames()[1]);
    for (let i = 0; i < painted; i++) nextPaint();

    rerender(<PageFrame html="<p>3" title={TITLE} />);
    nextPaint();
    nextPaint();
    expect(contents()).toEqual(["<p>1", "<p>3"]);
    expect(screen.getByTitle(TITLE)).toBe(frames()[0]);

    loadAndPaint(frames()[1]);
    expect(contents()).toEqual(["<p>3"]);
  },
);

it("前の枠の読み込みが後から終わっても、入れ替えは取り消さない", () => {
  const { rerender } = render(<PageFrame html="<p>1" title={TITLE} />);
  rerender(<PageFrame html="<p>2" title={TITLE} />);
  const [first, next] = frames();
  fireEvent.load(next);
  fireEvent.load(first);
  nextPaint();
  nextPaint();
  expect(frames()).toEqual([next]);
});

it("待つ間に部品が消えたら、入れ替えを取り消す", () => {
  const { rerender, unmount } = render(<PageFrame html="<p>1" title={TITLE} />);
  rerender(<PageFrame html="<p>2" title={TITLE} />);
  fireEvent.load(frames()[1]);
  expect(vi.getTimerCount()).toBe(1);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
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
  loadAndPaint(frames()[1]);
  expect(document.activeElement).toBe(button);

  frames()[0].focus();
  rerender(view("<p>3"));
  loadAndPaint(frames()[1]);
  expect(frames()).toHaveLength(1);
  expect(document.activeElement).toBe(frames()[0]);
});
