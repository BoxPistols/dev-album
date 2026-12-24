import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/contexts/ThemeContext";
import type { SessionDeps } from "../core/session";
import { initialState } from "../core/session";
import type { NextSample } from "../core/types";
import type { FromServer, ToServer } from "../runtime/protocol";
import CodeEditor from "./CodeEditor";
import DeliveredPanel from "./DeliveredPanel";
import FilePane from "./FilePane";
import Workbench from "./Workbench";

const server = vi.hoisted(() => ({ sent: [] as unknown[], receive: (_: unknown) => {} }));
vi.mock("./frames", () => ({
  createFrames: (): Pick<SessionDeps, "openServer" | "openPage"> => ({
    openServer: (receive) => {
      server.receive = receive as typeof server.receive;
      return { send: (message) => server.sent.push(message), close: () => {} };
    },
    openPage: () => ({ send: () => {}, close: () => {} }),
  }),
}));

const page = (name: string) => `export default function ${name}() {\n  return <h1>${name}</h1>;\n}\n`;
const sample: NextSample = {
  id: "test",
  title: "見本",
  lead: "",
  files: {
    "app/layout.tsx": `export default function L({ children }: { children: React.ReactNode }) { return <html><body>{children}</body></html>; }`,
    "app/page.tsx": page("Home"),
    "app/news/page.tsx": page("News"),
  },
  open: "app/news/page.tsx",
  manageFiles: true,
  missions: [],
  answer: {},
};

// jsdomには、要素を動かすscrollToが無い
beforeEach(() => void Object.assign(Element.prototype, { scrollTo: () => {} }));

const editor = (file: string) => screen.getByRole("textbox", { name: `${file}のコード` });

describe("ファイルの欄", () => {
  function Pane() {
    const [files, setFiles] = useState<Readonly<Record<string, string>>>(sample.files);
    const [active, setActive] = useState("app/news/page.tsx");
    return (
      <>
        <FilePane sample={sample} files={files} onFiles={setFiles} active={active} onActivate={setActive} state={initialState(sample)} />
        <output>{JSON.stringify(files)}</output>
        <button onClick={() => setFiles(sample.files)}>外から入れ替える</button>
      </>
    );
  }
  const files = () => JSON.parse(document.querySelector("output")?.textContent ?? "{}") as Record<string, string>;

  it("消したファイルを戻しても、そのあとに書き換えた別のファイルは変わらない", () => {
    render(<Pane />);
    fireEvent.click(screen.getByRole("button", { name: "消す" }));
    expect(files()).not.toHaveProperty(["app/news/page.tsx"]);
    fireEvent.click(screen.getByRole("button", { name: /^page\.tsx/ }));
    fireEvent.change(editor("app/page.tsx"), { target: { value: page("Edited") } });
    fireEvent.click(screen.getByRole("button", { name: "戻す" }));
    expect(files()).toEqual({ ...sample.files, "app/page.tsx": page("Edited") });
    expect(editor("app/news/page.tsx")).toHaveValue(page("News"));
  });

  it("消したファイルが、ほかの操作でもう戻っていれば、「戻す」を出さない", () => {
    render(<Pane />);
    fireEvent.click(screen.getByRole("button", { name: "消す" }));
    fireEvent.click(screen.getByRole("button", { name: "外から入れ替える" }));
    expect(screen.queryByRole("button", { name: "戻す" })).toBeNull();
  });
});

describe("編集欄", () => {
  it("間違いの行番号が同じ別のファイルを開いても、その行まで動かす", () => {
    const code = "\n".repeat(80);
    const at = (file: string) => <CodeEditor file={file} code={code} onChange={() => {}} wrongLine={50} height={400} />;
    const scrolled: number[] = [];
    Object.assign(Element.prototype, { scrollTo: (_: number, top: number) => scrolled.push(top) });
    const { rerender } = render(at("a.tsx"));
    expect(scrolled.at(-1)).toBeGreaterThan(900);
    rerender(at("b.tsx"));
    expect(scrolled).toEqual([0, scrolled[1], 0, scrolled[1]]);
  });
});

describe("最初に届いたHTML", () => {
  const show = (html: string[]) => {
    const state = initialState(sample);
    render(<DeliveredPanel state={{ ...state, delivered: { ...state.delivered, html: html.map((text, i) => ({ at: i * 100, text })) } }} />);
  };

  it("届いていないときと、文字の無いHTMLが届いたときを、言い分ける", () => {
    show([]);
    expect(screen.getByText("まだ届いていません")).toBeInTheDocument();
  });
  it("文字が無くても、届いたことは伝える", () => {
    show(["<!DOCTYPE html><html><body><main></main></body></html>"]);
    expect(screen.queryByText("まだ届いていません")).toBeNull();
    expect(screen.getByText(/届いたHTMLに、表示する文字はありません/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "タグも見る" }));
    expect(screen.getByText(/<main>/)).toBeInTheDocument();
  });
  it("1つ目の区切りに文字が無ければ、2つ目を「続き」と書く", () => {
    show(["<html><body><main></main>", "<p>あとから</p>"]);
    expect(screen.getByText(/^続き: /)).toBeInTheDocument();
  });
});

describe("ビルドする", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    server.sent = [];
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const receive = (message: FromServer) => act(async () => server.receive(message));
  const sent = <T extends ToServer["type"]>(type: T) =>
    (server.sent as ToServer[]).filter((message): message is Extract<ToServer, { type: T }> => message.type === type);

  it("書き換えた直後に押しても、書き換えた分をビルドする", async () => {
    render(
      <ThemeProvider>
        <Workbench sample={{ ...sample, mode: "production" }} onState={() => {}} />
      </ThemeProvider>,
    );
    await receive({ type: "configured", images: { remotePatterns: [] }, env: {} });
    await receive({ type: "built", rows: [], ok: true });
    fireEvent.change(editor("app/news/page.tsx"), { target: { value: page("Edited") } });
    expect(screen.getByText(/コードが変わりました/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "ビルドする" }));
    expect(sent("project").at(-1)?.config.modules.find(({ path }) => path === "app/news/page.tsx")?.code).toContain("Edited");
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(sent("build")).toHaveLength(2);
    // ビルドの間に書き換えた分は、終わっても「まだ反映されていない」と分かる
    fireEvent.change(editor("app/news/page.tsx"), { target: { value: page("Later") } });
    await act(() => vi.advanceTimersByTimeAsync(1000));
    await receive({ type: "built", rows: [], ok: true });
    expect(sent("build")).toHaveLength(2);
    expect(screen.getByText(/コードが変わりました/)).toBeInTheDocument();
  });
});
