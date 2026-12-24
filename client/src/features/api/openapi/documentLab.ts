// 文書の構造を直す演習の、はじめの文書と、やってみること

import type { JsonValue } from "../engine/json";
import {
  checkDocument,
  listOperations,
  type Finding,
  type Operation,
} from "./document";
import { parseYaml } from "./yaml";

export const BROKEN_DOCUMENT = `openapi: 3.1.0
info:
  title: ユーザーAPI
paths:
  /users/{id}:
    get:
      summary: 1人を取得する
      parameters:
        - name: id
          in: path
          schema:
            type: integer
      responses:
        "200":
          description: 見つかった
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Usr"
components:
  schemas:
    User:
      type: object
      properties:
        id:
          type: integer
        name:
          type: string
`;

export type Inspection =
  | {
      ok: true;
      value: JsonValue;
      findings: Finding[];
      operations: Operation[];
    }
  | { ok: false; line: number; reason: string };

/** 字下げの崩れとして読めなかったか。書きかけの行のような、ほかの理由と分ける */
const brokenIndent = (result: Inspection) =>
  !result.ok && result.reason.includes("字下げ");

export function inspectDocument(source: string): Inspection {
  const parsed = parseYaml(source);
  if (!parsed.ok) return parsed;
  return {
    ok: true,
    value: parsed.value,
    findings: checkDocument(parsed.value, parsed.lines),
    operations: listOperations(parsed.value),
  };
}

export interface DocumentMission {
  id: string;
  title: string;
  hint?: string;
  done: (result: Inspection) => boolean;
}

export const DOCUMENT_MISSIONS: DocumentMission[] = [
  {
    id: "fix",
    title: "3つの指摘を直して、0件にする",
    hint: "行番号の所を見る。足すのはinfoのversionとidのrequired、直すのは$refの綴り",
    done: (result) => result.ok && result.findings.length === 0,
  },
  {
    id: "add",
    title: "/users/{id}にdeleteを足して、操作の一覧に出す",
    hint: "getと同じ深さにdelete:を書き、その下にparametersとresponsesを、getと同じ形で書く",
    done: (result) =>
      result.ok &&
      result.findings.length === 0 &&
      result.operations.some(
        (o) => o.method === "DELETE" && o.path === "/users/{id}",
      ),
  },
  {
    id: "indent",
    title: "どこかの行の字下げを崩して、何行目と言われるかを見る",
    hint: "summaryの行の先頭に、半角スペースを1つ足す。指摘は、深さが合わなくなった行に出る",
    done: brokenIndent,
  },
];
