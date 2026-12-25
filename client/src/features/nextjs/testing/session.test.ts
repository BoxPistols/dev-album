// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LabSession } from "../core/session";
import type { NextSample } from "../core/types";
import type { PageConfig } from "../runtime/browser";
import type { FromPage, FromServer, ToPage, ToServer } from "../runtime/protocol";

/** 進行役だけを、手で返事をするサーバーと画面につないで動かす。作り直したサーバーや、届くのが遅れた返事を試す */

const files = {
  "app/layout.tsx": `export default function L({ children }: { children: React.ReactNode }) { return <html><body>{children}</body></html>; }`,
  "app/page.tsx": `export default function Home() { return <p>top</p>; }`,
};

interface Server {
  sent: ToServer[];
  receive: (message: FromServer) => void;
  closed: boolean;
}
interface Page {
  sent: ToPage[];
  receive: (message: FromPage) => void;
}

function start(rest: Partial<NextSample> = {}) {
  const servers: Server[] = [];
  const pages: Page[] = [];
  const opened: PageConfig[] = [];
  const session = new LabSession(
    { id: "test", title: "", lead: "", files, missions: [], answer: {}, ...rest },
    {
      baseCss: "",
      openServer: (receive) => {
        const server: Server = { sent: [], receive, closed: false };
        servers.push(server);
        return { send: (message) => server.sent.push(message), close: () => (server.closed = true) };
      },
      openPage: (config, receive) => {
        opened.push(config);
        const page: Page = { sent: [], receive };
        pages.push(page);
        return { send: (message) => page.sent.push(message), close: () => {} };
      },
    },
  );
  session.start();
  return { session, servers, pages, opened, state: session.getState };
}

const CONFIGURED: FromServer = { type: "configured", images: { remotePatterns: [] }, env: {} };
/** 画面が移り終えた知らせ。restoredは、画面が読み終えた「戻る」「進む」の数 */
const moved = (url: string, entry: string, restored = 0): FromPage => ({ type: "moved", url, replace: false, entry, restored, status: 200 });
const kinds = ({ sent }: Server) => sent.map(({ type }) => type);
const requests = ({ sent }: Server) => sent.flatMap((message) => (message.type === "request" ? [message.request] : []));
const headOf = (id: string, cookies: { name: string; value: string }[] = []): FromServer => ({
  type: "head",
  head: { id, status: 200, contentType: "text/html", headers: {}, cookies },
});

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

/** 返事をしないまま待ち、進行役にサーバーを止めさせる */
const hang = () => vi.advanceTimersByTime(6000);

describe("サーバーを作り直したとき", () => {
  const API = { url: "https://api.example.com/x", label: "", delay: 8000, reply: (_: unknown, count: number) => ({ json: count }) };

  it("前のサーバーが頼んだAPIの返事を、新しいサーバーへ渡さない", () => {
    const { session, servers } = start({ apis: [API] });
    const ask = (server: Server) => server.receive({ type: "api", id: "s1", method: "GET", url: API.url, body: null });
    servers[0].receive(CONFIGURED);
    ask(servers[0]);
    hang();
    expect(servers[0].closed).toBe(true);
    session.setFiles({ ...files, "app/page.tsx": `export default function Home() { return <p>fixed</p>; }` });
    servers[1].receive(CONFIGURED);
    ask(servers[1]);
    const replies = () => servers[1].sent.filter(({ type }) => type === "reply");
    vi.advanceTimersByTime(3000);
    servers[1].receive({ type: "pong", id: 0 });
    expect(replies()).toEqual([]);
    vi.advanceTimersByTime(3900);
    servers[1].receive({ type: "pong", id: 0 });
    vi.advanceTimersByTime(1200);
    expect(replies()).toEqual([{ type: "reply", id: "s1", status: 200, json: 2 }]);
  });

  it("設定を読み終える前に止まっていても、再読み込みで動かし直す", () => {
    const { session, servers, pages, state } = start();
    hang();
    expect(state().problems.map(({ code }) => code)).toEqual(["server-hang"]);
    session.reload();
    expect(servers.map(kinds).at(-1)).toEqual(["project"]);
    servers[1].receive(CONFIGURED);
    expect(pages).toHaveLength(1);
    expect(requests(servers[1])).toHaveLength(1);
    expect(state().problems).toEqual([]);
  });

  it("空欄が残っていて一度も動かしていないときは、再読み込みでもサーバーを始めない", () => {
    const { session, servers } = start({ files: { ...files, "app/page.tsx": "export default ___;" } });
    session.reload();
    expect(servers).toHaveLength(0);
  });

  it("進めた時計を、リクエストより先に引き継ぐ", () => {
    const { session, servers, state } = start({ clock: [60] });
    servers[0].receive(CONFIGURED);
    session.advance(60);
    session.advance(60);
    hang();
    session.reload();
    expect(state().clock).toBe(120);
    expect(servers[1].sent[0]).toEqual({ type: "clock", seconds: 120 });
    expect(kinds(servers[1])).toEqual(["clock", "project", "request"]);
  });

  it("サーバーごとに1から付く記録の番号を続きの番号に直し、前のサーバーの行と混ぜない", () => {
    const { session, servers, state } = start();
    for (const at of [0, 1, 2]) {
      const [server] = servers.slice(at);
      server.receive(CONFIGURED);
      server.receive({ type: "log", entry: { id: 1, kind: "request", url: `/${at}` } });
      server.receive({ type: "log", entry: { id: 2, kind: "render", request: 1, file: `${at}.tsx` } });
      server.receive({ type: "log", entry: { id: 3, kind: "console", request: 0, text: "" } });
      if (at === 2) break;
      hang();
      session.reload();
    }
    servers[2].receive({ type: "logged", id: 1, patch: { status: 200 } });
    const { log } = state();
    expect(log.map(({ id }) => id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    // どのリクエストの物でもない行（0）は、そのまま
    expect(log.map(({ request }) => request)).toEqual([undefined, 1, 0, undefined, 4, 0, undefined, 7, 0]);
    expect(log.filter(({ status }) => status === 200).map(({ url }) => url)).toEqual(["/2"]);
  });
});

describe("設定の知らせを待つ間に、別の画面へ移ったとき", () => {
  const fixed = { ...files, "app/page.tsx": `export default function Home() { return <p>fixed</p>; }` };

  it("サーバーの作り直しを待つ間に「戻る」を押したら、すぐに戻り、作り直したあとも戻った先を開く", () => {
    const { session, servers, pages, opened, state } = start();
    servers[0].receive(CONFIGURED);
    const [page] = pages;
    page.receive({ type: "ready" });
    page.receive(moved("/c", "c"));
    // 終わらない処理のあるページへ移ろうとして、待つ間に直した
    page.receive({ type: "request", request: { id: "b", via: "navigation", method: "GET", url: "/b" } });
    vi.advanceTimersByTime(1500);
    session.setFiles(fixed);
    session.back();
    expect(page.sent.at(-1)).toMatchObject({ type: "restore", entry: opened[0].entry });
    expect(state()).toMatchObject({ url: "/", canGoBack: false, canGoForward: true, loading: true });
    vi.advanceTimersByTime(3000);
    expect(servers).toHaveLength(2);
    servers[1].receive(CONFIGURED);
    expect(opened.map(({ url }) => url)).toEqual(["/", "/"]);
    expect(state()).toMatchObject({ url: "/", canGoBack: false, canGoForward: true });
    session.forward();
    expect(opened.at(-1)?.url).toBe("/c");
    expect(state()).toMatchObject({ url: "/c", canGoBack: true, canGoForward: false });
  });

  it.each([
    ["リダイレクト", { status: 307, contentType: "text/html", location: "/login" }],
    ["ページ", { status: 404, contentType: "text/html" }],
  ])("「戻る」を押したあとに、開きかけていた画面の返事（%s）が届いても、戻った先の履歴と結果に混ぜない", (_, reply) => {
    const { session, servers, opened, state } = start();
    servers[0].receive(CONFIGURED);
    session.open("/b");
    const id = opened[1].document;
    session.setFiles(fixed);
    session.back();
    const { status, visits } = state();
    servers[0].receive({ type: "head", head: { id, headers: {}, cookies: [], ...reply } });
    expect(state()).toMatchObject({ url: "/", status, visits });
    servers[0].receive(CONFIGURED);
    session.forward();
    expect(opened.map(({ url }) => url)).toEqual(["/", "/b", "/", "/b"]);
  });

  it("読み込み直した画面をまたいで「戻る」を2回押しても、続けて書き換えても、履歴は消えない", () => {
    const { session, servers, opened, state } = start();
    servers[0].receive(CONFIGURED);
    for (const url of ["/a", "/b"]) session.open(url);
    session.setFiles(fixed);
    session.back();
    session.back();
    session.setFiles(files);
    servers[0].receive(CONFIGURED);
    servers[0].receive(CONFIGURED);
    expect(opened.map(({ url }) => url)).toEqual(["/", "/a", "/b", "/"]);
    expect(state().canGoBack).toBe(false);
    session.forward();
    expect(state().url).toBe("/a");
    session.forward();
    expect(state()).toMatchObject({ url: "/b", canGoForward: false });
  });

  it("URLを開いてすぐに書き換えても、開く前の画面が履歴に残る。前の画面の移動は、もう数えない", () => {
    const { session, servers, pages, opened, state } = start();
    servers[0].receive(CONFIGURED);
    session.setFiles(fixed);
    session.open("/a");
    pages[0].receive(moved("/c", "c"));
    session.setFiles(files);
    servers[0].receive(CONFIGURED);
    servers[0].receive(CONFIGURED);
    expect(opened.map(({ url }) => url)).toEqual(["/", "/a"]);
    session.back();
    expect(state()).toMatchObject({ url: "/", canGoBack: false, canGoForward: true });
  });
});

describe("組み立てられないファイルに書き換えたとき", () => {
  const BUTTON = "components/button.tsx";
  const client = {
    "app/layout.tsx": files["app/layout.tsx"],
    "app/page.tsx": `import { Button } from "@/components/button";\nexport default function Home() { return <Button />; }`,
    [BUTTON]: `"use client";\nimport { label } from "@/lib/label";\nexport function Button() { return <button>{label}</button>; }`,
    "lib/label.ts": `export const label = "押す";`,
  };
  const broken = { ...client, [BUTTON]: `"use client";\nexport function Button() { return <button>押す; }` };

  it("届いたファイルの一覧は、画面を動かしているコードで調べる", () => {
    const { session, servers, state } = start({ files: client });
    servers[0].receive(CONFIGURED);
    const [{ id }] = requests(servers[0]);
    session.setFiles(broken);
    servers[0].receive({ type: "delivered", id, files: [BUTTON] });
    expect(state().delivered.clientFiles).toEqual([BUTTON, "lib/label.ts"]);
    // ファイルの一覧の印も、動いているコードのまま
    expect(state().places).toMatchObject({ [BUTTON]: "browser", "lib/label.ts": "browser" });
  });

  it("見つからないファイルをimportしている間も、印は前のまま。前の画面で起きた間違いは足さない", () => {
    const { session, servers, pages, state } = start({ files: client });
    servers[0].receive(CONFIGURED);
    session.setFiles({ ...client, "app/page.tsx": client["app/page.tsx"].replace("components/button", "components/butto") });
    pages[0].receive({ type: "problem", problem: { code: "unknown", phase: "browser", title: "", message: "前のコード", hint: "" } });
    expect(state().places).toMatchObject({ [BUTTON]: "browser", "lib/label.ts": "browser" });
    expect(state().problems.map(({ code }) => code)).toEqual(["module-not-found"]);
  });

  it("開き直しても、画面とサーバーは前のコードで動き、間違いは出したままにする", () => {
    const { session, servers, opened, state } = start({ files: client });
    servers[0].receive(CONFIGURED);
    session.setFiles(broken);
    session.reload();
    expect(opened).toHaveLength(2);
    expect(opened[1].modules).toEqual(opened[0].modules);
    expect(state().problems.some(({ file, warning }) => file === BUTTON && !warning)).toBe(true);
    // サーバーが止まったあとでも、前のコードで始め直せる
    hang();
    session.reload();
    const [project] = servers[1].sent;
    expect(project).toEqual(servers[0].sent[0]);
  });
});

describe("やめたリクエスト", () => {
  it("読み込み直したあとに届いた、前のページのCookieと部品の知らせを使わない", () => {
    const part = '"use client"; export default function Part() { return null; }';
    const { session, servers, state } = start({ files: { ...files, "components/Old.tsx": part, "components/New.tsx": part } });
    const [server] = servers;
    server.receive(CONFIGURED);
    const [{ id }] = requests(server);
    session.open("/next");
    expect(server.sent).toContainEqual({ type: "abort", id });
    server.receive(headOf(id, [{ name: "from", value: "old" }]));
    server.receive({ type: "delivered", id, files: ["components/Old.tsx"] });
    server.receive({ type: "end", id });
    expect(state().cookies).toEqual({});
    expect(state().delivered.clientFiles).toEqual([]);
    expect(state().loading).toBe(true);
    const next = requests(server)[1].id;
    server.receive(headOf(next, [{ name: "from", value: "new" }]));
    server.receive({ type: "delivered", id: next, files: ["components/New.tsx"] });
    server.receive({ type: "end", id: next });
    expect(state()).toMatchObject({ cookies: { from: "new" }, loading: false });
    expect(state().delivered.clientFiles).toEqual(["components/New.tsx"]);
  });

  it("いまの画面が同時に出しているリクエストは、どれも使う", () => {
    const { servers, pages, state } = start();
    const [server] = servers;
    server.receive(CONFIGURED);
    for (const id of ["a", "b"]) pages[0].receive({ type: "request", request: { id, via: "fetch", method: "GET", url: "/api" } });
    for (const id of ["b", "a"]) server.receive(headOf(id, [{ name: id, value: "1" }]));
    expect(state().cookies).toEqual({ a: "1", b: "1" });
  });
});

describe("ビルドの間の書き換え", () => {
  const production = () => {
    const lab = start({ mode: "production" });
    lab.servers[0].receive(CONFIGURED);
    return lab;
  };
  const edited = { ...files, "app/page.tsx": `export default function Home() { return <p>B</p>; }` };
  const broken = { ...files, "app/page.tsx": "export default function (" };
  /** いちばん新しいビルドを終えた知らせ */
  const builtOf = ({ sent }: Server): FromServer => ({
    type: "built",
    id: sent.findLast((message) => message.type === "build")?.id ?? 0,
    rows: [],
    ok: true,
  });

  it("ビルドを始めたときのファイルを、ビルドした物として残す", () => {
    const { session, servers, state } = production();
    session.setFiles(broken);
    servers[0].receive(builtOf(servers[0]));
    expect(state().built).toEqual(files);
    expect(state().problems).toEqual([]);
    session.setFiles(edited);
    expect(kinds(servers[0]).filter((type) => type === "build")).toHaveLength(1);
  });

  it("押したときの、まだ動かしていないファイルでビルドする", () => {
    const { session, servers, state } = production();
    servers[0].receive(builtOf(servers[0]));
    session.build(edited);
    const project = servers[0].sent.findLast((message) => message.type === "project");
    expect(project?.config.modules.find(({ path }) => path === "app/page.tsx")?.code).toContain('"B"');
    servers[0].receive(builtOf(servers[0]));
    expect(state()).toMatchObject({ files: edited, built: edited });
  });

  it("途中でもう一度押したら、あとから届いた前のビルドの知らせを使わない", () => {
    const { session, servers, pages, state } = production();
    const old = builtOf(servers[0]);
    session.build(edited);
    servers[0].receive(CONFIGURED);
    servers[0].receive(old);
    expect(state()).toMatchObject({ build: null, built: null, loading: true });
    expect(pages).toHaveLength(0);
    servers[0].receive(builtOf(servers[0]));
    expect(state()).toMatchObject({ build: [], built: edited });
    expect(pages).toHaveLength(1);
  });

  it("途中で、組み立てられないファイルに変えて押したら、前のビルドの画面は開かない", () => {
    const { session, servers, pages, state } = production();
    session.build(broken);
    servers[0].receive(builtOf(servers[0]));
    expect(state()).toMatchObject({ build: null, built: null, loading: false, problems: [{ code: "syntax" }] });
    expect(pages).toHaveLength(0);
  });
});

describe("サーバーが止まったとき", () => {
  const failed = ({ sent }: Page) => sent.flatMap((message) => (message.type === "failed" ? [message.id] : []));
  const ask = (page: Page, id: string) => page.receive({ type: "request", request: { id, via: "fetch", method: "GET", url: "/api" } });

  it.each<[string, (server: Server) => void]>([
    ["返事をしなくなった", hang],
    ["落ちた", (server) => server.receive({ type: "crashed" })],
  ])("返事の終わっていないリクエストだけを、1度ずつ、失敗として画面へ返す（%s）", (_, stop) => {
    const { servers, pages } = start();
    const [server] = servers;
    server.receive(CONFIGURED);
    const [page] = pages;
    page.receive({ type: "ready" });
    const [{ id }] = requests(server);
    server.receive(headOf(id));
    server.receive({ type: "end", id });
    for (const name of ["done", "head", "none"]) ask(page, name);
    server.receive(headOf("done"));
    server.receive({ type: "end", id: "done" });
    server.receive(headOf("head"));
    stop(server);
    vi.advanceTimersByTime(10_000);
    expect(failed(page)).toEqual(["head", "none"]);
  });

  it("画面が外のAPIに聞いている分は、サーバーが止まっても失敗にしない", () => {
    const API = { url: "https://api.example.com/x", label: "", delay: 100, reply: () => ({ json: 1 }) };
    const { servers, pages } = start({ apis: [API] });
    servers[0].receive(CONFIGURED);
    const [page] = pages;
    page.receive({ type: "ready" });
    page.receive({ type: "api", id: "api", method: "GET", url: API.url, body: null });
    servers[0].receive({ type: "crashed" });
    vi.advanceTimersByTime(200);
    expect(failed(page)).toEqual([requests(servers[0])[0].id]);
    expect(page.sent).toContainEqual({ type: "reply", id: "api", status: 200, json: 1 });
  });
});

describe("画面が、いまのURLとコードの物に替わるまで", () => {
  const snapshot = (entry: string, text = "画面"): FromPage => ({ type: "snapshot", entry, html: `<p>${text}</p>`, text, title: "" });
  const broken = { ...files, "app/page.tsx": "export default function (" };
  const edited = { ...files, "app/page.tsx": `export default function Home() { return <p>B</p>; }` };
  /** 1枚目の画面が出たところ */
  const shown = (rest?: Partial<NextSample>) => {
    const lab = start(rest);
    lab.servers[0].receive(CONFIGURED);
    if (rest?.mode === "production") {
      const id = lab.servers[0].sent.findLast((message) => message.type === "build")?.id ?? 0;
      lab.servers[0].receive({ type: "built", id, rows: [], ok: true });
    }
    lab.pages[0].receive(snapshot(lab.opened[0].entry));
    expect(lab.state().stale).toBe(false);
    return lab;
  };

  it("読み込み直すと、新しい画面が出るまで待つ。前の画面の中身は、表示のために残す", () => {
    const { session, pages, opened, state } = shown();
    session.reload();
    expect(state()).toMatchObject({ stale: true, text: "画面" });
    pages[1].receive(snapshot(opened[1].entry, "新しい画面"));
    expect(state()).toMatchObject({ stale: false, text: "新しい画面" });
  });

  it("画面の中の移動と、戻るときは、移る前の画面を写した知らせを数えない", () => {
    const { session, pages, opened, state } = shown();
    const [page] = pages;
    const [{ entry }] = opened;
    page.receive(moved("/about", "next"));
    page.receive(snapshot(entry));
    expect(state()).toMatchObject({ url: "/about", stale: true });
    page.receive(snapshot("next"));
    expect(state().stale).toBe(false);
    session.back();
    expect(state()).toMatchObject({ url: "/", stale: true });
    page.receive(snapshot(entry));
    expect(state().stale).toBe(false);
  });

  it("「戻る」を押したのと同時に画面が移り終えていたら、その移動は無かったことにする", () => {
    const { session, pages, opened, state } = shown();
    const [page] = pages;
    const [{ entry }] = opened;
    page.receive({ type: "ready" });
    page.receive(moved("/b", "b"));
    session.back();
    // 画面は、「戻る」の知らせを受け取る前に、/bから/cへ移っていた
    page.receive(moved("/c", "c"));
    page.receive(snapshot(entry));
    expect(state()).toMatchObject({ url: "/", stale: false, canGoForward: true });
    session.forward();
    expect(state().url).toBe("/b");
    // 画面が「進む」まで読んだあとの移動は、いつもの移動として数える
    page.receive(moved("/c", "c", 1));
    expect(state().url).toBe("/b");
    page.receive(moved("/d", "d", 2));
    expect(state()).toMatchObject({ url: "/d", canGoForward: false });
    expect(page.sent.flatMap((message) => (message.type === "restore" ? [[message.id, message.entry]] : []))).toEqual([[1, entry], [2, "b"]]);
  });

  it("読み込み直した画面では、「戻る」「進む」を初めから数える", () => {
    const { session, pages, state } = shown();
    pages[0].receive(moved("/b", "b"));
    session.back();
    session.reload();
    pages[1].receive(moved("/c", "c"));
    expect(state()).toMatchObject({ url: "/c", canGoBack: true });
  });

  it("組み立てられないコードの間は、前の画面が動いても待つ", () => {
    const { session, pages, opened, state } = shown();
    session.setFiles(broken);
    pages[0].receive(snapshot(opened[0].entry, "動き続ける画面"));
    expect(state().stale).toBe(true);
  });

  it("ビルドの間は、前のビルドの画面が動いても待つ。その画面で起きた間違いも足さない", () => {
    const { session, pages, opened, state } = shown({ mode: "production" });
    const problem = { code: "unknown", phase: "browser", title: "", message: "前のコード", hint: "" } as const;
    pages[0].receive({ type: "problem", problem });
    expect(state().problems).toEqual([problem]);
    session.build(edited);
    pages[0].receive(snapshot(opened[0].entry, "動き続ける画面"));
    pages[0].receive({ type: "problem", problem });
    expect(state()).toMatchObject({ stale: true, problems: [] });
  });
});

describe("続けて書き換えたとき", () => {
  const fixed = { ...files, "app/page.tsx": `export default function Home() { return <p>fixed</p>; }` };
  const pageOf = ({ sent }: Server) =>
    sent.flatMap((message) => (message.type === "project" ? message.config.modules : [])).findLast(({ path }) => path === "app/page.tsx")?.code;

  it("サーバーが終わらない処理で止まっている間に書き直したら、新しいサーバーで、書き直したコードの画面を開く", () => {
    const { session, servers, opened, state } = start();
    servers[0].receive(CONFIGURED);
    vi.advanceTimersByTime(2000);
    session.setFiles(fixed);
    vi.advanceTimersByTime(2500);
    expect(servers.map(({ closed }) => closed)).toEqual([true, false]);
    expect(pageOf(servers[1])).toContain('"fixed"');
    expect(state()).toMatchObject({ problems: [], loading: true });
    servers[1].receive(CONFIGURED);
    expect(opened).toHaveLength(2);
    expect(requests(servers[1])).toHaveLength(1);
    // 書き直したコードも終わらないなら、間違いとして知らせる
    hang();
    expect(servers).toHaveLength(2);
    expect(state()).toMatchObject({ problems: [{ code: "server-hang" }], loading: false });
  });

  it("書き直したコードの設定の知らせが1度も届かなければ、作り直すのは1回だけにして知らせる", () => {
    const { session, servers, state } = start();
    servers[0].receive(CONFIGURED);
    session.setFiles(fixed);
    vi.advanceTimersByTime(60_000);
    expect(servers.map(({ closed }) => closed)).toEqual([true, true]);
    expect(state()).toMatchObject({ problems: [{ code: "server-hang" }], loading: false });
  });

  it.each([
    ["はじめのサーバー", 0],
    ["作り直したサーバー", 1],
  ])("書き直したコードを読み始めてから止まったら、作り直さずに、4秒で知らせる（%s）", (_, at) => {
    const { session, servers, state } = start();
    if (at === 1) {
      servers[0].receive({ type: "reading" });
      servers[0].receive(CONFIGURED);
      session.setFiles(fixed);
      hang();
    }
    const [server] = servers.slice(at);
    server.receive({ type: "reading" });
    server.receive(CONFIGURED);
    server.receive({ type: "end", id: requests(server)[0].id });
    vi.advanceTimersByTime(10_000);
    session.setFiles({ ...files, "next.config.ts": "while (true) {} export default {};" });
    server.receive({ type: "reading" });
    vi.advanceTimersByTime(3900);
    expect(state().problems).toEqual([]);
    vi.advanceTimersByTime(1100);
    expect(servers).toHaveLength(at + 1);
    expect(server.closed).toBe(true);
    expect(state()).toMatchObject({ problems: [{ code: "server-hang" }], loading: false });
  });

  it("前のコードを読み始めた知らせでは、書き直したコードが止めたことにしない", () => {
    const { session, servers, state } = start();
    session.setFiles(fixed);
    servers[0].receive({ type: "reading" });
    vi.advanceTimersByTime(5000);
    expect(servers.map(({ closed }) => closed)).toEqual([true, false]);
    expect(state()).toMatchObject({ problems: [], loading: true });
  });

  it("終わらないビルドの間に、組み立てられないコードに変えて押しても、前のサーバーを止めて作り直す", () => {
    const { session, servers, state } = start({ mode: "production" });
    servers[0].receive(CONFIGURED);
    vi.advanceTimersByTime(2000);
    session.build({ ...files, "app/page.tsx": "export default function (" });
    vi.advanceTimersByTime(5000);
    expect(servers.map(({ closed }) => closed)).toEqual([true, false]);
    expect(kinds(servers[1]).filter((type) => type !== "ping")).toEqual(["project"]);
    servers[1].receive(CONFIGURED);
    vi.advanceTimersByTime(10_000);
    expect(servers).toHaveLength(2);
    expect(state()).toMatchObject({ problems: [{ code: "syntax" }], loading: false });
  });

  it("終わらないビルドの間に書き直して押したら、新しいサーバーでビルドを続ける", () => {
    const { session, servers, opened, state } = start({ mode: "production" });
    servers[0].receive(CONFIGURED);
    vi.advanceTimersByTime(2000);
    session.build(fixed);
    vi.advanceTimersByTime(2500);
    expect(kinds(servers[1])).toEqual(["project", "build"]);
    expect(state()).toMatchObject({ problems: [], loading: true });
    servers[1].receive(CONFIGURED);
    const id = servers[1].sent.findLast((message) => message.type === "build")?.id ?? 0;
    servers[1].receive({ type: "built", id, rows: [], ok: true });
    expect(state().built).toEqual(fixed);
    expect(opened).toHaveLength(1);
  });

  it("設定の知らせが前のコードの分なら、いちばん新しい分が届くまで画面を開かない", () => {
    const { session, servers, opened } = start();
    session.setFiles({ ...files, ".env.local": "NEXT_PUBLIC_API=2" });
    servers[0].receive({ ...CONFIGURED, env: { NEXT_PUBLIC_API: "1" } });
    expect(opened).toHaveLength(0);
    servers[0].receive({ ...CONFIGURED, env: { NEXT_PUBLIC_API: "2" } });
    expect(opened.map(({ env }) => env)).toEqual([{ NEXT_PUBLIC_API: "2" }]);
  });

  it("ビルドの途中で組み立てられないコードに変えて押したら、前のビルドで起きた間違いを足さない", () => {
    const { session, servers, state } = start({ mode: "production" });
    servers[0].receive(CONFIGURED);
    session.build({ ...files, "app/page.tsx": "export default function (" });
    servers[0].receive({ type: "problem", problem: { code: "unknown", phase: "server", title: "", message: "前のコード", hint: "" } });
    expect(state().problems.map(({ code }) => code)).toEqual(["syntax"]);
    // サーバーにも、前のビルドをやめさせる
    expect(kinds(servers[0])).toEqual(["project", "build", "project"]);
  });

  it("はじめから組み立てられないコードを読み込み直しても、待っている表示にしない", () => {
    const { session, state } = start({ files: { ...files, "app/page.tsx": "export default function (" } });
    session.reload();
    expect(state()).toMatchObject({ loading: false, problems: [{ code: "syntax" }] });
  });
});
