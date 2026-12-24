import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { idempotencyLab } from "../labs/idempotency";
import { httpLab } from "../labs/http";
import { cachingLab } from "../labs/caching";
import { debuggingLab } from "../labs/debugging";
import ApiConsole from "./ApiConsole";
import BrowserCacheLab from "./BrowserCacheLab";
import DocumentLab from "./DocumentLab";
import FetchStates from "./FetchStates";
import OpenApiTryout from "./OpenApiTryout";
import SchemaLab from "./SchemaLab";

const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const achieved = () => screen.queryAllByRole("img", { name: "達成" }).length;

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("ApiConsole", () => {
  it("送信すると、状態行・データの表・履歴・達成の印が変わる", () => {
    render(<ApiConsole lab={httpLab} />);
    click("ユーザーを作成");
    click("送信");
    expect(screen.getByText("HTTP/1.1 201 Created")).toBeTruthy();
    const table = screen.getByRole("region", {
      name: "サーバーが持っているユーザー",
    });
    expect(within(table).getByText("追加")).toBeTruthy();
    expect(screen.getByText(/201 Created、1行追加/)).toBeTruthy();
    expect(achieved()).toBe(1);
  });

  it("読めない入力は送らず、理由を出す", () => {
    render(<ApiConsole lab={httpLab} />);
    type("パス", "v1/users");
    click("送信");
    expect(screen.getByRole("alert").textContent).toContain("「/」");
    expect(screen.getByText("まだ何も送っていません。")).toBeTruthy();
  });

  it("Ctrl+Enterでも送れて、GETでは本文の欄を閉じる", () => {
    render(<ApiConsole lab={httpLab} />);
    fireEvent.keyDown(screen.getByLabelText("パス"), {
      key: "Enter",
      ctrlKey: true,
    });
    expect(screen.getByText("HTTP/1.1 200 OK")).toBeTruthy();
    expect(screen.getByLabelText<HTMLTextAreaElement>(/^本文/).disabled).toBe(
      true,
    );
  });

  it("前との違いのタブは、矢印キーで選べて、同じリクエストの差を出す", () => {
    render(<ApiConsole lab={idempotencyLab} />);
    click("送信");
    click("送信");
    const tab = screen.getByRole("tab", { name: "レスポンス" });
    fireEvent.keyDown(tab, { key: "End" });
    expect(
      screen
        .getByRole("tab", { name: "前との違い" })
        .getAttribute("aria-selected"),
    ).toBe("true");
    expect(screen.getByText(/リクエスト: 同じ/)).toBeTruthy();
    expect(screen.getByText(/レスポンス: 違う所がある/)).toBeTruthy();
  });

  it("返事を失わせる印は、1回送ると外れる", () => {
    render(<ApiConsole lab={idempotencyLab} />);
    const lose = screen.getByRole<HTMLInputElement>("checkbox");
    fireEvent.click(lose);
    click("送信");
    expect(screen.getByText("返事が届かなかった")).toBeTruthy();
    expect(lose.checked).toBe(false);
  });

  it("届かなかった返事の中身は、前との違いのタブでも見せない", () => {
    render(<ApiConsole lab={idempotencyLab} />);
    fireEvent.click(screen.getByRole("checkbox"));
    click("送信");
    click("送信");
    fireEvent.click(screen.getByRole("tab", { name: "前との違い" }));
    expect(screen.getByText("（返事が届かなかった）")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /#1 POST/ }));
    expect(screen.queryByText(/HTTP\/1\.1 201/)).toBeNull();
  });

  it("道具がリクエストを替えたら、選んだ例の印も替わる", () => {
    render(<ApiConsole lab={cachingLab} />);
    click("送信");
    click("題を書き換える");
    click("前に取得したときのETagを付ける");
    expect(
      screen
        .getByRole("button", { name: "記事を取得" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
  });

  it("使えない道具は、先に何をすればよいかを伝える", () => {
    render(<ApiConsole lab={cachingLab} />);
    click("前に取得したときのETagを付ける");
    expect(screen.getByText(/先に記事を取得すると/)).toBeTruthy();
  });

  it("履歴を選ぶと、そのときの返事とデータに戻り、最新へも戻れる", () => {
    render(<ApiConsole lab={httpLab} />);
    click("送信");
    click("ユーザーを作成");
    click("送信");
    click(/#1 GET/);
    expect(screen.getByText("HTTP/1.1 200 OK")).toBeTruthy();
    expect(screen.queryByText("ichiro@example.com")).toBeNull();
    click("最新に戻る");
    expect(screen.getByText("HTTP/1.1 201 Created")).toBeTruthy();
  });

  it("達成の印は開き直しても残り、消す操作で無くなる", () => {
    const { unmount } = render(<ApiConsole lab={httpLab} />);
    click("送信");
    unmount();
    render(<ApiConsole lab={httpLab} />);
    expect(achieved()).toBe(1);
    click("履歴と達成の印を消す");
    expect(achieved()).toBe(0);
  });

  it("原因を当てる問いは、サーバーの中を伏せ、選ぶと理由を出す", () => {
    render(<ApiConsole lab={debuggingLab} />);
    click("送信");
    expect(screen.getByText(/この演習では伏せています/)).toBeTruthy();
    click("本文");
    expect(screen.getByText(/本文ではなさそうです/)).toBeTruthy();
    click("URL");
    expect(screen.getByText("URLが原因です")).toBeTruthy();
  });
});

describe("OpenAPIの欄", () => {
  it("文書を直すと、指摘の件数と操作の一覧が変わる", () => {
    render(<DocumentLab />);
    expect(screen.getByText("指摘が3件")).toBeTruthy();
    const editor = screen.getByLabelText<HTMLTextAreaElement>("openapi.yaml");
    type("openapi.yaml", editor.value.replace("Usr", "User"));
    expect(screen.getByText("指摘が2件")).toBeTruthy();
    type("openapi.yaml", "openapi: 3.1.0\n\tinfo: 1");
    expect(screen.getByText(/タブは使えません/)).toBeTruthy();
    expect(achieved()).toBe(1);
  });

  it("データを直すと、スキーマの指摘が減る", () => {
    render(<SchemaLab />);
    expect(screen.getByText("指摘が4件")).toBeTruthy();
    const data = screen.getByLabelText<HTMLTextAreaElement>("データ（JSON）");
    type("データ（JSON）", data.value.replace("hanako", "a@example.com"));
    expect(screen.getByText("指摘が3件")).toBeTruthy();
  });

  it("Try it outとExecuteで送り、文書を書き換えると画面が変わる", () => {
    render(<OpenApiTryout />);
    click(/POST.*\/users/);
    click("Try it out");
    click("Execute");
    expect(screen.getByText("401 Unauthorized")).toBeTruthy();
    type(/^bearerAuth/, "demo-token");
    click("Authorize");
    click("Execute");
    expect(screen.getByText("201 Created")).toBeTruthy();
    const label = "もとの文書（openapi.yaml）";
    const editor = screen.getByLabelText<HTMLTextAreaElement>(label);
    type(label, editor.value.replace("1人を消す", "退会させる"));
    expect(screen.getByRole("button", { name: /退会させる/ })).toBeTruthy();
    expect(achieved()).toBe(2);
    // 途中で読めなくなっても、最後に読めた画面を残す
    type(label, "openapi: [");
    expect(screen.getByRole("button", { name: /退会させる/ })).toBeTruthy();
    expect(screen.getByText(/1行目: 「\]」で閉じていません/)).toBeTruthy();
    // はじめに戻すと、操作の欄に書いた値も戻る
    type("Request body", "{}");
    click("文書とデータをはじめに戻す");
    expect(
      screen.getByLabelText<HTMLTextAreaElement>("Request body").value,
    ).toContain("ichiro@example.com");
  });
});

describe("そのほかの図", () => {
  it("返事を逆の順に届けると、食い違いを知らせる", () => {
    render(<FetchStates />);
    expect(screen.getByText("読み込み中")).toBeTruthy();
    click("42番");
    click("返事を届ける（#2）");
    click("返事を届ける（#1）");
    expect(document.activeElement?.textContent).toContain("#1 GET");
    expect(screen.getByText(/見出しは42番なのに/)).toBeTruthy();
    expect(achieved()).toBe(1);
    expect(screen.getByText(/ミッション達成: 42番に切り替え/)).toBeTruthy();
  });

  it("max-age=60のうちに書き換えて開くと、前の内容が出る", () => {
    render(<BrowserCacheLab />);
    click("ページを開く");
    click("サーバーの記事を書き換える");
    click("ページを開く");
    expect(screen.getByText(/もう書き換わっている/)).toBeTruthy();
    expect(achieved()).toBe(2);
  });
});
