import { describe, expect, it } from "vitest";
import { tokenValue } from "../samples/design-system";
import type { ReactSample } from "../types";
import { initialState, normalize } from "./session";
import { emptyHint, isEmptyScreen } from "./status";

const SAMPLE: ReactSample = { id: "a", title: "", lead: "", open: "src/App.tsx", files: {}, missions: [], answer: {} };

describe("何も描かれていない画面", () => {
  const ran = { ...initialState(SAMPLE), loading: false };
  const request = { id: "1", method: "GET", url: "/api/users", ms: 100 };

  it("動き終えて何も無いときだけ、知らせる", () => {
    expect(isEmptyScreen(ran)).toBe(true);
    expect(isEmptyScreen({ ...ran, loading: true })).toBe(false);
    expect(isEmptyScreen({ ...ran, html: "<p>あ</p>" })).toBe(false);
    expect(isEmptyScreen({ ...ran, problems: [{ phase: "browser", code: "a", message: "", hint: "" }] })).toBe(false);
  });

  it("返事を待っている間は、まだ知らせない", () => {
    expect(isEmptyScreen({ ...ran, requests: [request] })).toBe(false);
    expect(isEmptyScreen({ ...ran, requests: [{ ...request, status: 200 }] })).toBe(true);
  });

  it("URLのある枠では、いまのURLを添える", () => {
    expect(emptyHint({ url: "/works" }, false)).toContain("`/works`");
    expect(emptyHint({ url: "/" }, true)).toContain("return");
  });
});

it.each([
  ["works", "/works"],
  [" /works ", "/works"],
  ["", "/"],
  ["localhost:5173", "/"],
  ["localhost:5173/works?page=2", "/works?page=2"],
  ["http://localhost:5173/works", "/works"],
  ["https://localhost:5173", "/"],
  ["localhosts", "/localhosts"],
])("URL欄の「%s」を、%sとして開く", (text, url) => {
  expect(normalize(text)).toBe(url);
});

describe("トークンの値", () => {
  const css = (lines: string) => `:root {\n${lines}\n}`;

  it("var()をたどる。最後の行は「;」が無くてもよい", () => {
    expect(tokenValue(css("--a: #166534;\n--b: var(--a)"), "--b")).toBe("#166534");
  });

  it("途中の行で「;」を忘れると、値として読まない", () => {
    expect(tokenValue(css("--a: #166534;\n--b: var(--a)\n--c: #ffffff;"), "--b")).toBeNull();
    expect(tokenValue(css("--a: #166534;"), "--b")).toBeNull();
  });
});
