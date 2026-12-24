// スキーマとデータを突き合わせる演習の、はじめの内容と、やってみること

import { isObject, parseJson, type JsonValue } from "../engine/json";
import { unknownKeywords, validate, type Issue } from "./schema";
import { parseYaml } from "./yaml";

/** 本文のコード例のUserと同じ決まり */
export const USER_SCHEMA = `type: object
required: [id, email, createdAt]
properties:
  id:
    type: string
    format: uuid
  email:
    type: string
    format: email
  name:
    type: string
    maxLength: 100
  status:
    type: string
    enum: [active, suspended, deleted]
  createdAt:
    type: string
    format: date-time
`;

export const USER_DATA = `{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "email": "hanako",
  "name": null,
  "status": "paused"
}`;

export type Comparison =
  | { ok: true; issues: Issue[]; ignored: string[]; data: JsonValue }
  | { ok: false; side: "schema" | "data"; line: number; reason: string };

export function compare(schemaText: string, dataText: string): Comparison {
  const schema = parseYaml(schemaText);
  if (!schema.ok) return { ...schema, side: "schema" };
  if (!isObject(schema.value) && typeof schema.value !== "boolean") {
    return {
      ok: false,
      side: "schema",
      line: 1,
      reason: "スキーマを「名前: 値」の並びで書きます",
    };
  }
  const data = parseJson(dataText);
  if (!data.ok) return { ...data, side: "data" };
  return {
    ok: true,
    issues: validate(schema.value, data.value, schema.value),
    ignored: unknownKeywords(schema.value),
    data: data.value,
  };
}

interface Attempt {
  schemaText: string;
  result: Comparison;
}

export interface SchemaMission {
  id: string;
  title: string;
  hint?: string;
  done: (attempt: Attempt) => boolean;
}

export const SCHEMA_MISSIONS: SchemaMission[] = [
  {
    id: "data",
    title: "データのほうだけを直して、指摘を0件にする",
    hint: "createdAtには「2026-06-20T09:00:00Z」のような日時を入れる",
    done: ({ schemaText, result }) =>
      schemaText === USER_SCHEMA && result.ok && result.issues.length === 0,
  },
  {
    id: "nullable",
    title: "nameがnullのまま、スキーマのほうを直して受け取れるようにする",
    hint: 'nameのtypeを[string, "null"]にする',
    done: ({ schemaText, result }) =>
      schemaText !== USER_SCHEMA &&
      result.ok &&
      isObject(result.data) &&
      result.data.name === null &&
      schemaText.includes("name:") &&
      !result.issues.some((i) => i.path === "$.name"),
  },
  {
    id: "require",
    title: "nameを必須にし、データからnameを消して、指摘が増えるのを見る",
    hint: "requiredの[ ]の中にnameを足す",
    done: ({ result }) =>
      result.ok &&
      result.issues.some(
        (i) => i.keyword === "required" && i.message.startsWith("name"),
      ),
  },
  {
    id: "typo",
    title: "maxLengthをmaxlengthに書き換えて、無視されるのを見る",
    done: ({ result }) =>
      result.ok && result.ignored.some((where) => where.endsWith("maxlength")),
  },
];
