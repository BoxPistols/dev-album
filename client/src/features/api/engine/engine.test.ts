import { describe, expect, it } from "vitest";
import { diffLines, markRows, summarizeChange } from "./diff";
import {
  buildRequest,
  getHeader,
  parseHeaderLines,
  renderMessage,
  requestParts,
  toCurl,
  withHeader,
  type RequestDraft,
} from "./http";
import { parseJson } from "./json";
import { json } from "./reply";
import { createHandler } from "./router";
import type { BaseState, DataTable } from "./types";

const HOST = "api.example.com";
const draft = (change: Partial<RequestDraft> = {}): RequestDraft => ({
  method: "GET",
  target: "/v1/users",
  headers: "",
  body: "",
  ...change,
});
const build = (change?: Partial<RequestDraft>) => {
  const built = buildRequest(draft(change), HOST);
  if (!built.ok) throw new Error(built.error);
  return built.request;
};

describe("buildRequest", () => {
  it("日本語が入ったヘッダーの値は、行番号を付けて断る", () => {
    const parsed = parseHeaderLines("Accept: */*\nX-Name: 青木");
    expect(parsed).toEqual({
      ok: false,
      error: expect.stringContaining("2行目の値"),
    });
  });

  it("Hostを足し、生のメッセージの形に並べる", () => {
    const request = build({
      method: "POST",
      headers: "Content-Type: application/json\n\nX-Id:  1 ",
      body: '{ "a": 1 }',
    });
    expect(renderMessage(requestParts(request))).toBe(
      `POST /v1/users HTTP/1.1
Host: api.example.com
Content-Type: application/json
X-Id: 1

{ "a": 1 }`,
    );
  });

  it("GETとHEADでは本文を送らない", () => {
    expect(build({ body: "x" }).body).toBe("");
    expect(build({ method: "HEAD", body: "x" }).body).toBe("");
    expect(build({ method: "DELETE", body: "x" }).body).toBe("x");
  });

  it("パスとクエリを分け、使えない文字を直し、URLごと貼っても読む", () => {
    const request = build({
      target: "https://api.example.com/v1/users?name=花子&page=2#top",
    });
    expect(request.path).toBe("/v1/users");
    expect(request.query.get("name")).toBe("花子");
    expect(request.query.get("page")).toBe("2");
    expect(request.target).toMatch(/^[\x21-\x7e]+$/);
  });

  it.each([
    [{ target: "v1/users" }, "「/」"],
    [{ target: "／v1/users" }, "全角"],
    [{ headers: "Accept application/json" }, "1行目"],
    [{ headers: "A: 1\nAccept：text/csv" }, "2行目のコロンが全角"],
  ])("%jは、理由を添えて送らない", (change, reason) => {
    const built = buildRequest(draft(change), HOST);
    expect(built.ok).toBe(false);
    expect(!built.ok && built.error).toContain(reason);
  });
});

describe("ヘッダー", () => {
  it("名前の大文字と小文字を区別せず、同じ名前はつなぐ", () => {
    const parsed = parseHeaderLines("ACCEPT: a\naccept: b");
    if (!parsed.ok) throw new Error(parsed.error);
    expect(getHeader(parsed, "Accept")).toBe("a, b");
  });

  it("withHeaderは、あれば置き換え、無ければ足す", () => {
    expect(withHeader("A: 1\nB: 2", "a", "3")).toBe("a: 3\nB: 2");
    expect(withHeader("", "A", "1")).toBe("A: 1");
  });
});

describe("toCurl", () => {
  it("メソッド・ヘッダー・本文を、引用符を守って並べる", () => {
    expect(toCurl(build())).toBe("curl -i 'https://api.example.com/v1/users'");
    expect(
      toCurl(
        build({
          method: "PUT",
          headers: "Content-Type: application/json",
          body: `{"a":"it's"}`,
        }),
      ),
    ).toBe(`curl -i -X PUT 'https://api.example.com/v1/users' \\
  -H 'Content-Type: application/json' \\
  --data-raw '{"a":"it'\\''s"}'`);
  });

  it("curlが自動で変える所を、送ったとおりに保つ", () => {
    // 本文だけを渡すと、curlはフォームの形式のContent-Typeを足す
    const noType = toCurl(build({ method: "POST", body: "{}" }));
    expect(noType).toContain("-H 'Content-Type:'");
    // 「X:」はヘッダーを消す指示、「X;」は空の値の指示になる
    expect(toCurl(build({ headers: "X-Empty:" }))).toContain("-H 'X-Empty;'");
    // [ ]と{ }は、いくつものURLを表す記号として読まれる
    expect(toCurl(build({ target: "/v1/users/{id}" }))).toContain("--globoff");
  });
});

describe("parseJson", () => {
  it.each([
    '{"a":[1,-2.5e3,true,false,null,"\\u3042\\n"],"b":{}}',
    "[]",
    ' "x" ',
    "0",
  ])("%sは、JSON.parseと同じ値になる", (text) => {
    expect(parseJson(text)).toEqual({ ok: true, value: JSON.parse(text) });
  });

  it.each([
    '{"a":1,}',
    "{a:1}",
    "{'a':1}",
    '{"a":1',
    '{"a" 1}',
    '{"a":1 "b":2}',
    "[1,]",
    "01",
    "",
    '"a\nb"',
    "undefined",
  ])("%jは、JSON.parseと同じく断る", (text) => {
    expect(() => JSON.parse(text)).toThrow();
    expect(parseJson(text).ok).toBe(false);
  });

  it.each([
    ["{“a”:1}", "全角"],
    ['{"a"：1}', "全角"],
    ['{"a":1，"b":2}', "全角"],
    ["[".repeat(5000), "深すぎる"],
  ])("つまずきやすい書き間違い%#は、理由を名指しする", (text, reason) => {
    const result = parseJson(text);
    expect(!result.ok && result.reason).toContain(reason);
  });

  it("どの行で止まったかを返す", () => {
    const result = parseJson('{\n  "a": 1\n  "b": 2\n}');
    expect(!result.ok && result.line).toBeGreaterThanOrEqual(2);
  });
});

describe("createHandler", () => {
  const handle = createHandler<BaseState>([
    {
      path: "/users/{id}",
      on: {
        GET: ({ state, params }) => ({
          response: json(200, params),
          state,
          note: "",
        }),
      },
    },
  ]);
  const send = (change: Partial<RequestDraft>) =>
    handle(build(change), { now: 0 }).response;

  it("パスの変数を渡し、無いパスは404、無いメソッドは405とAllowにする", () => {
    expect(send({ target: "/users/7" }).body).toContain('"7"');
    expect(send({ target: "/users" }).status).toBe(404);
    const refused = send({ target: "/users/7", method: "PUT" });
    expect(refused.status).toBe(405);
    expect(getHeader(refused, "Allow")).toBe("GET, HEAD, OPTIONS");
  });

  it("HEADはGETと同じヘッダーで本文だけを省き、OPTIONSはAllowを返す", () => {
    const head = send({ target: "/users/7", method: "HEAD" });
    expect(head).toMatchObject({ status: 200, body: "" });
    expect(getHeader(head, "Content-Type")).toBe("application/json");
    expect(send({ target: "/users/7", method: "OPTIONS" }).status).toBe(204);
  });
});

describe("差の計算", () => {
  it("行の並びから、足した行と消えた行を求める", () => {
    expect(diffLines("a\nb\nc", "a\nx\nc")).toEqual([
      { mark: "same", text: "a" },
      { mark: "removed", text: "b" },
      { mark: "added", text: "x" },
      { mark: "same", text: "c" },
    ]);
    expect(diffLines("a", "a").every((l) => l.mark === "same")).toBe(true);
  });

  const table = (...rows: [string, string][]): DataTable => ({
    title: "",
    columns: ["a"],
    rows: rows.map(([key, cell]) => ({ key, cells: [cell] })),
    empty: "",
  });

  it("表の行に、追加・変更・削除の印を付ける", () => {
    const before = table(["1", "a"], ["2", "b"], ["3", "c"]);
    const after = table(["1", "a"], ["3", "z"], ["4", "d"]);
    expect(markRows(before, after).map((r) => [r.key, r.mark])).toEqual([
      ["1", "same"],
      ["2", "removed"],
      ["3", "changed"],
      ["4", "added"],
    ]);
    expect(summarizeChange([before], [after])).toBe(
      "1行追加・1行変更・1行削除",
    );
    expect(summarizeChange([before], [before])).toBe("変化なし");
    // 画面の中身のように入れ替わる表では、消えた行を残さない
    expect(
      markRows(before, { ...after, replaced: true }).map((r) => r.key),
    ).toEqual(["1", "3", "4"]);
  });
});
