import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { SHARED_PREFIX } from "../core/shared";
import { PORTFOLIO_PROFILE } from "../samples/portfolio";
import type { SessionDeps } from "../core/session";
import Workbench from "./Workbench";

type Receive = Parameters<SessionDeps["openPage"]>[2];

const page = vi.hoisted(() => ({ receive: (_: unknown) => {} }));
vi.mock("./frames", () => ({
  createOpenPage: (): SessionDeps["openPage"] => (_config, _libs, receive) => {
    page.receive = receive as typeof page.receive;
    return { send: () => {}, close: () => {} };
  },
}));

const PROFILE = "src/data/profile.ts";
const receive = (message: Parameters<Receive>[0]) => act(async () => page.receive(message));
const drawn = () => receive({ type: "screen", text: "自分のページ", html: "<p>自分のページ</p>" });
const write = async (code: string) => {
  fireEvent.change(screen.getByRole("textbox", { name: `${PROFILE}のコード` }), { target: { value: code } });
  await act(() => vi.advanceTimersByTimeAsync(1000));
};

describe("URL欄の無い枠", () => {
  beforeEach(async () => {
    // jsdomには、要素を動かすscrollToとscrollIntoViewが無い
    Object.assign(Element.prototype, { scrollTo: () => {}, scrollIntoView: () => {} });
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    localStorage.clear();
    render(
      <ThemeProvider>
        <Workbench sample={PORTFOLIO_PROFILE} onState={() => {}} />
      </ThemeProvider>,
    );
    await drawn();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("組み立てられないコードは、画面を開き直しても、動いていると言わず、保存もしない", async () => {
    const saved = () => localStorage.getItem(SHARED_PREFIX + PROFILE);
    const mine = PORTFOLIO_PROFILE.files[PROFILE].replace("山田 太郎", "鈴木 花");
    await write(mine);
    await drawn();
    expect(saved()).toBe(mine);

    await write(mine.replace("};", ""));
    fireEvent.click(screen.getByRole("button", { name: "再読み込み" }));
    await drawn();
    expect(screen.queryByText("動いています")).toBeNull();
    expect(screen.getByText(/組み立てるときのエラー/)).toBeInTheDocument();
    expect(saved()).toBe(mine);
  });

  it("外のサイトへのリンクを押すと、開かない理由を出し、次に画面の中を押すと消える", async () => {
    const reason = () => screen.queryByText("https://github.comは外のサイトなので、この枠では開きません");
    expect(reason()).toBeNull();
    await receive({ type: "outside", url: "https://github.com" });
    expect(reason()).toBeInTheDocument();
    await receive({ type: "click", text: "メニュー" });
    expect(reason()).toBeNull();
  });
});
