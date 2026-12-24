import { describe, expect, it } from "vitest";
import { checkDocument, listOperations } from "./document";
import { unknownKeywords, validate } from "./schema";
import { parseYaml } from "./yaml";

const read = (source: string) => {
  const result = parseYaml(source);
  if (!result.ok) throw new Error(`${result.line}: ${result.reason}`);
  return result;
};
const fail = (source: string) => {
  const result = parseYaml(source);
  if (result.ok) throw new Error("読めてしまった");
  return result;
};

describe("parseYaml", () => {
  it("入れ子・一覧・1行の書き方・引用符・コメントを読む", () => {
    expect(
      read(`# 先頭のコメント
openapi: 3.1.0
info:
  title: "ユーザー: API" # 行末のコメント
  version: '1.0.0'
paths:
  /users/{id}:
    get:
      tags: [users, "admin"]
      parameters:
        - name: id
          in: path
          required: true
          schema: { type: integer, minimum: 1 }
      responses:
        "200":
          description: OK
servers:
- url: https://api.example.com
- url: https://staging.example.com
`).value,
    ).toEqual({
      openapi: "3.1.0",
      info: { title: "ユーザー: API", version: "1.0.0" },
      paths: {
        "/users/{id}": {
          get: {
            tags: ["users", "admin"],
            parameters: [
              {
                name: "id",
                in: "path",
                required: true,
                schema: { type: "integer", minimum: 1 },
              },
            ],
            responses: { "200": { description: "OK" } },
          },
        },
      },
      servers: [
        { url: "https://api.example.com" },
        { url: "https://staging.example.com" },
      ],
    });
  });

  it("引用符の無い値を、数値・真偽値・null・文字列に分ける", () => {
    expect(
      read("a: 1\nb: 3.1\nc: true\nd: null\ne:\nf: 2026-06-20\ng: '1'\nh: yes")
        .value,
    ).toEqual({
      a: 1,
      b: 3.1,
      c: true,
      d: null,
      e: null,
      f: "2026-06-20",
      g: "1",
      h: "yes",
    });
  });

  it("値の場所と、書いてある行を対応づける", () => {
    const { lines } = read(
      "info:\n  title: a\npaths:\n  /users/{id}:\n    get: {}",
    );
    expect(lines.get("/info/title")).toBe(2);
    expect(lines.get("/paths/~1users~1{id}/get")).toBe(5);
  });

  it.each([
    ["a:\n\tb: 1", 2, "タブ"],
    ["a: 1\na: 2", 2, "2回"],
    ["a: 1\n  b: 2", 2, "深く"],
    ["a:\n    b: 1\n  c: 2", 3, "そろって"],
    ["a: 1\nb：2", 2, "全角"],
    ["a: 1\nb:2", 2, "半角スペース"],
    ["a: 1\nbbb", 2, "形"],
    ["a: [1, 2", 1, "]"],
    ['a: "abc', 1, "閉じて"],
    ["a: b: c", 1, "引用符"],
    ["a: |", 1, "使えません"],
    ["a: 1\n- b", 2, "混ざって"],
  ])("%jは%i行目を指して断る", (source, line, reason) => {
    const result = fail(source);
    expect(result.line).toBe(line);
    expect(result.reason).toContain(reason);
  });

  it("書いている途中のどの長さでも、落ちずに結果を返す", () => {
    const source =
      'openapi: 3.1.0\npaths:\n  /a:\n    get:\n      tags: [a, "b"]\n      x: { y: 1 }\n      list:\n        - name: id\n          in: path\n';
    for (let n = 0; n <= source.length; n++) {
      expect(() => parseYaml(source.slice(0, n))).not.toThrow();
    }
  });
});

const VALID = `openapi: 3.1.0
info:
  title: ユーザーAPI
  version: 1.0.0
paths:
  /users/{id}:
    get:
      operationId: getUser
      summary: 1人を取得
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      responses:
        "200":
          description: OK
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/User"
components:
  schemas:
    User:
      type: object
`;

const check = (source: string) => {
  const { value, lines } = read(source);
  return checkDocument(value, lines);
};

describe("checkDocument", () => {
  it("決まりどおりの文書には、指摘を出さない", () => {
    expect(check(VALID)).toEqual([]);
  });

  it.each([
    ["openapi: 3.1.0\n", "", 1, "openapi"],
    ["openapi: 3.1.0", "openapi: 3.1", 1, "3つの数字"],
    ["  title: ユーザーAPI\n", "", 2, "title"],
    ["version: 1.0.0", "version: 1.0", 4, "文字列"],
    ["paths:", "path:", 5, "paths"],
    ["  /users/{id}:", "  users/{id}:", 6, "「/」から"],
    ["    get:", "    got:", 7, "get"],
    ["          required: true\n", "", 11, "required: true"],
    ["- name: id", "- name: userId", 11, "{userId}"],
    ["in: path", "in: url", 11, "query"],
    ["          description: OK\n", "", 17, "description"],
    ['"200":', '"2oo":', 17, "3けた"],
    ["schemas/User", "schemas/Usr", 22, "参照先"],
  ])("%jを%jに変えると、%i行目を指摘する", (from, to, line, word) => {
    expect(VALID).toContain(from);
    const found = check(VALID.replace(from, to));
    expect(found.map((f) => f.line)).toContain(line);
    expect(found.find((f) => f.line === line)?.message).toContain(word);
  });

  it("operationIdの重なりと、説明の無いパスの変数を見つける", () => {
    const twice = VALID.replace(
      "components:",
      `  /teams/{teamId}:
    get:
      operationId: getUser
      responses:
        "200":
          description: OK
components:`,
    );
    const messages = check(twice).map((f) => f.message);
    expect(messages.some((m) => m.includes("get /users/{id}でも"))).toBe(true);
    expect(messages.some((m) => m.includes("{teamId}"))).toBe(true);
  });

  it("pathsもcomponentsもwebhooksも無い文書を指摘する", () => {
    const found = check("openapi: 3.1.0\ninfo:\n  title: a\n  version: 1.0.0");
    expect(found).toHaveLength(1);
    expect(found[0].message).toContain("少なくとも1つ");
  });

  it("操作の一覧を読み取る", () => {
    expect(listOperations(read(VALID).value)).toEqual([
      {
        method: "GET",
        path: "/users/{id}",
        summary: "1人を取得",
        codes: ["200"],
      },
    ]);
  });
});

describe("validate", () => {
  const issues = (schema: string, value: unknown) => {
    const root = read(schema).value;
    return validate(root, JSON.parse(JSON.stringify(value)), root).map(
      (i) => `${i.path} ${i.keyword}`,
    );
  };

  it("型・必須・候補・長さ・範囲・形式を調べる", () => {
    const schema = `type: object
required: [id, email]
additionalProperties: false
properties:
  id: { type: integer, minimum: 1, maximum: 9 }
  email: { type: string, format: email }
  name: { type: string, minLength: 2, maxLength: 3 }
  status: { type: string, enum: [active, deleted] }
  tags: { type: array, maxItems: 1, items: { type: string } }`;
    expect(
      issues(schema, { id: 1, email: "a@example.com", name: "花子" }),
    ).toEqual([]);
    expect(
      issues(schema, {
        id: 10,
        name: "花",
        status: "none",
        tags: [1, "a"],
        role: "admin",
      }),
    ).toEqual([
      "$ required",
      "$.id maximum",
      "$.name minLength",
      "$.status enum",
      "$.tags maxItems",
      "$.tags[0] type",
      "$.role additionalProperties",
    ]);
    expect(issues(schema, { id: "1", email: "abc" })).toEqual([
      "$.id type",
      "$.email format",
    ]);
  });

  it("typeを配列にすると、nullも受け取る", () => {
    expect(issues('type: [string, "null"]', null)).toEqual([]);
    expect(issues("type: string", null)).toEqual(["$ type"]);
  });

  it("整数はnumberに合い、小数はintegerに合わない", () => {
    expect(issues("type: number", 1)).toEqual([]);
    expect(issues("type: integer", 1.5)).toEqual(["$ type"]);
  });

  it("allOfは全部、anyOfは1つ以上、oneOfはちょうど1つ", () => {
    const list = "[{ minimum: 5 }, { maximum: 9 }]";
    expect(issues(`allOf: ${list}`, 1)).toEqual(["$ minimum"]);
    expect(issues(`anyOf: ${list}`, 1)).toEqual([]);
    expect(issues(`oneOf: ${list}`, 1)).toEqual([]);
    expect(issues(`oneOf: ${list}`, 7)).toEqual(["$ oneOf"]);
    expect(issues("anyOf: [{ type: string }]", 1)).toEqual(["$ anyOf"]);
  });

  it("自分を指す参照でも止まる", () => {
    const loop = `type: object
properties:
  parent: { $ref: "#" }`;
    expect(issues(loop, { parent: { parent: 1 } })).toEqual([
      "$.parent.parent type",
    ]);
    expect(issues('$ref: "#"', 1)).toEqual([]);
  });

  it("知らないキーワードの場所を挙げる", () => {
    const schema = read(
      "type: object\nproperties:\n  name: { type: string, maxlength: 3 }\nnullable: true",
    ).value;
    expect(unknownKeywords(schema)).toEqual([
      "properties.name.maxlength",
      "nullable",
    ]);
  });
});
