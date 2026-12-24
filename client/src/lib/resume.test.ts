import { describe, expect, it } from "vitest";
import { getManualPages } from "./navigation";
import { findResumePage } from "./resume";

const [home, first, second, third] = getManualPages("react");
const paths = (...pages: { path: string }[]) => pages.map((page) => page.path);

describe("findResumePage", () => {
  it("記録が無ければnull、無くなったページの記録も無いものとして扱う", () => {
    expect(findResumePage("", [])).toBeNull();
    expect(findResumePage("/react/no-longer-exists", [])).toBeNull();
  });

  it("最後に開いたページが未完了なら、そのページを指す", () => {
    expect(findResumePage(second.path, paths(first))).toBe(second);
  });

  it("完了していれば先の未完了のページへ進み、先に無ければ手前の残りへ戻る", () => {
    expect(findResumePage(first.path, paths(first, second))).toBe(third);
    const allButSecond = getManualPages("react").filter((page) => page !== second);
    expect(findResumePage(third.path, paths(...allButSecond))).toBe(second);
  });

  it("開いたページの記録が無い利用者には、最後に完了したページの続きを出す", () => {
    expect(findResumePage("", paths(first, second))).toBe(third);
  });

  it("一覧のページは指さず、すべて完了したときだけ一覧に戻す", () => {
    const withoutHome = getManualPages("react").filter((page) => page !== home);
    expect(findResumePage(third.path, paths(...withoutHome))).toBe(home);
  });
});
