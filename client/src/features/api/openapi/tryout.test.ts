import { describe, expect, it } from "vitest";
import { exchangesOf } from "../engine/session";
import {
  TOKEN,
  TRYOUT_DOCUMENT,
  execute,
  readTryout,
  startSessions,
  type Execution,
  type TryoutView,
} from "./tryout";

const view = (source = TRYOUT_DOCUMENT): TryoutView => {
  const reading = readTryout(source);
  if (!reading.ok) throw new Error(reading.reason);
  return reading.view;
};
const operation = (key: string, source?: string) => {
  const found = view(source).operations.find((o) => o.key === key);
  if (!found) throw new Error(`${key}が無い`);
  return found;
};
const [PRODUCTION, STAGING] = view().servers.map((s) => s.url);

const run = (key: string, change: Partial<Execution> = {}) =>
  execute(startSessions(), {
    server: PRODUCTION,
    operation: operation(key),
    values: { id: "42" },
    body: operation(key).body ?? "",
    token: "",
    ...change,
  });
const resultOf = (done: ReturnType<typeof run>) => {
  if (!done.ok) throw new Error(done.error);
  return exchangesOf(done.sessions[done.host].entries).at(-1)!;
};

describe("readTryout", () => {
  it("はじめの文書に、検証の指摘は無い", () => {
    const reading = readTryout(TRYOUT_DOCUMENT);
    expect(reading.ok && reading.findings).toEqual([]);
  });

  it("操作・欄・認証の要否・本文の見本を読み取る", () => {
    expect(view().operations.map((o) => [o.key, o.secured])).toEqual([
      ["get /users/{id}", false],
      ["delete /users/{id}", true],
      ["post /users", true],
    ]);
    expect(operation("get /users/{id}").fields).toEqual([
      {
        name: "id",
        place: "path",
        required: true,
        type: "integer",
        example: "42",
      },
    ]);
    expect(JSON.parse(operation("post /users").body ?? "")).toEqual({
      name: "山田 一郎",
      email: "ichiro@example.com",
    });
  });

  it("文書を書き換えると、画面の部品も変わる", () => {
    const changed = TRYOUT_DOCUMENT.replace("1人を取得する", "番号で探す")
      .replace("example: 42", "example: 41")
      .replace("in: path", "in: path\n          description: 番号");
    const get = operation("get /users/{id}", changed);
    expect(get.summary).toBe("番号で探す");
    expect(get.fields[0].example).toBe("41");
  });

  it("書いている途中のどの長さでも、落ちずに読める", () => {
    for (let n = 0; n <= TRYOUT_DOCUMENT.length; n += 3) {
      expect(() => readTryout(TRYOUT_DOCUMENT.slice(0, n))).not.toThrow();
    }
  });
});

describe("execute", () => {
  it("送信先のURLとパスをつなぎ、欄の値を入れて送る", () => {
    const { request, response } = resultOf(run("get /users/{id}"));
    expect(request.target).toBe("/v1/users/42");
    expect(response.status).toBe(200);
  });

  it("作成は、トークンが無ければ401、あれば201になる", () => {
    expect(resultOf(run("post /users")).response.status).toBe(401);
    expect(resultOf(run("post /users", { token: TOKEN })).response.status).toBe(
      201,
    );
  });

  it("検証用で消しても、本番のデータは変わらない", () => {
    const done = run("delete /users/{id}", { server: STAGING, token: TOKEN });
    if (!done.ok) throw new Error(done.error);
    expect(done.host).toBe("staging.example.com");
    expect(done.sessions["staging.example.com"].state.users).toHaveLength(1);
    expect(done.sessions["api.example.com"].state.users).toHaveLength(2);
  });

  it("必須の欄が空のときと、用意の無い送信先のときは送らない", () => {
    expect(run("get /users/{id}", { values: { id: " " } })).toEqual({
      ok: false,
      error: "idを入れます",
    });
    expect(run("get /users/{id}", { server: "https://example.net" }).ok).toBe(
      false,
    );
  });
});
