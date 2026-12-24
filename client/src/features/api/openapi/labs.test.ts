import { describe, expect, it } from "vitest";
import {
  BROKEN_DOCUMENT,
  DOCUMENT_MISSIONS,
  inspectDocument,
} from "./documentLab";
import { SCHEMA_MISSIONS, USER_DATA, USER_SCHEMA, compare } from "./schemaLab";

const documentDone = (source: string) =>
  DOCUMENT_MISSIONS.filter((m) => m.done(inspectDocument(source))).map(
    (m) => m.id,
  );
const schemaDone = (schemaText: string, dataText: string) =>
  SCHEMA_MISSIONS.filter((m) =>
    m.done({ schemaText, result: compare(schemaText, dataText) }),
  ).map((m) => m.id);

const FIXED = BROKEN_DOCUMENT.replace(
  "  title: ユーザーAPI\n",
  "  title: ユーザーAPI\n  version: 1.0.0\n",
)
  .replace("in: path\n", "in: path\n          required: true\n")
  .replace("Usr", "User");

describe("文書の構造の演習", () => {
  it("はじめの文書には、書いてあるとおり3つの指摘がある", () => {
    const result = inspectDocument(BROKEN_DOCUMENT);
    expect(result.ok && result.findings.map((f) => f.line)).toEqual([2, 9, 19]);
    expect(documentDone(BROKEN_DOCUMENT)).toEqual([]);
  });

  it("手がかりのとおりに直すと、1つ目を達成する", () => {
    expect(documentDone(FIXED)).toEqual(["fix"]);
  });

  it("deleteを足すと、2つ目も達成する", () => {
    const added = FIXED.replace(
      "components:\n",
      `    delete:
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      responses:
        "204":
          description: 消した
components:
`,
    );
    expect(documentDone(added)).toEqual(["fix", "add"]);
  });

  it("字下げを崩すと、3つ目を達成する", () => {
    expect(
      documentDone(BROKEN_DOCUMENT.replace("    get:", "   get:")),
    ).toEqual([]);
    expect(
      documentDone(
        BROKEN_DOCUMENT.replace("          in: path", "         in: path"),
      ),
    ).toEqual(["indent"]);
  });

  it("versionを書いている途中の行では、字下げの印を付けない", () => {
    expect(
      documentDone(BROKEN_DOCUMENT.replace("paths:", "  ver\npaths:")),
    ).toEqual([]);
  });

  it("手がかりのとおりsummaryの前に1つ足すと、字下げの印が付く", () => {
    expect(
      documentDone(BROKEN_DOCUMENT.replace("      summary", "       summary")),
    ).toEqual(["indent"]);
  });

  it("深すぎる入れ子でも、止まらずに理由を返す", () => {
    const deep = [
      `a: ${"[".repeat(5000)}`,
      Array.from({ length: 3000 }, (_, i) => `${" ".repeat(i)}a:`).join("\n"),
    ];
    for (const source of deep) {
      const result = inspectDocument(source);
      expect(!result.ok && result.reason).toContain("深すぎ");
    }
  });
});

describe("スキーマの演習", () => {
  const goodData = USER_DATA.replace("hanako", "hanako@example.com")
    .replace("null", '"田中 花子"')
    .replace('"paused"', '"active",\n  "createdAt": "2026-06-20T09:00:00Z"');

  it("はじめは4つの指摘があり、どれも達成していない", () => {
    const result = compare(USER_SCHEMA, USER_DATA);
    expect(result.ok && result.issues.map((i) => i.keyword)).toEqual([
      "required",
      "format",
      "type",
      "enum",
    ]);
    expect(schemaDone(USER_SCHEMA, USER_DATA)).toEqual([]);
  });

  it("データだけを直すと達成する", () => {
    expect(schemaDone(USER_SCHEMA, goodData)).toEqual(["data"]);
  });

  it("nullを受け取る型に変えると達成する", () => {
    const nullable = USER_SCHEMA.replace(
      "name:\n    type: string",
      'name:\n    type: [string, "null"]',
    );
    expect(schemaDone(nullable, USER_DATA)).toEqual(["nullable"]);
  });

  it("nameを必須にして消すと達成する", () => {
    expect(
      schemaDone(
        USER_SCHEMA.replace("[id, email,", "[id, name, email,"),
        USER_DATA.replace('  "name": null,\n', ""),
      ),
    ).toEqual(["require"]);
  });

  it("書き間違えたキーワードは、無視したと伝える", () => {
    expect(
      schemaDone(USER_SCHEMA.replace("maxLength", "maxlength"), USER_DATA),
    ).toEqual(["typo"]);
    // minLengthを打っている途中や、ほかの知らないキーワードでは付けない
    expect(
      schemaDone(USER_SCHEMA.replace("maxLength", "nullable"), USER_DATA),
    ).toEqual([]);
  });

  it("空のスキーマは、合っているとは言わない", () => {
    expect(compare("", USER_DATA)).toMatchObject({ ok: false, side: "schema" });
    expect(compare("true", USER_DATA)).toMatchObject({ ok: true, issues: [] });
  });
});
