// OpenAPI 3.1のスキーマ（JSON Schema）の、よく使うキーワードだけを調べる純関数

import { isObject, type JsonObject, type JsonValue } from "../engine/json";
import { resolveRef } from "./document";

export interface Issue {
  /** データの中の場所（例: $.email） */
  path: string;
  /** 引っかかったキーワード */
  keyword: string;
  message: string;
}

const typeOf = (value: JsonValue): string => {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (typeof value === "number") {
    return Number.isInteger(value) ? "integer" : "number";
  }
  return typeof value;
};

const TYPE_LABEL: Record<string, string> = {
  string: "文字列",
  integer: "整数",
  number: "数値",
  boolean: "trueかfalse",
  null: "null",
  array: "配列",
  object: "オブジェクト",
};

const fits = (type: string, actual: string) =>
  type === actual || (type === "number" && actual === "integer");

const FORMATS: Record<string, { test: RegExp; example: string }> = {
  email: { test: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, example: "hanako@example.com" },
  uuid: {
    test: /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i,
    example: "123e4567-e89b-12d3-a456-426614174000",
  },
  date: { test: /^\d{4}-\d{2}-\d{2}$/, example: "2026-06-20" },
  "date-time": {
    test: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/i,
    example: "2026-06-20T09:00:00Z",
  },
};

/** この欄で調べるキーワードと、説明のためだけのキーワード */
export const KEYWORDS = [
  "$ref",
  "type",
  "required",
  "properties",
  "additionalProperties",
  "enum",
  "const",
  "minLength",
  "maxLength",
  "pattern",
  "format",
  "minimum",
  "maximum",
  "items",
  "minItems",
  "maxItems",
  "allOf",
  "anyOf",
  "oneOf",
  "title",
  "description",
  "default",
  "example",
  "examples",
];

const strings = (value: JsonValue | undefined): string[] =>
  Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string")
    : typeof value === "string"
      ? [value]
      : [];

const schemas = (value: JsonValue | undefined): JsonValue[] =>
  Array.isArray(value) ? value : [];

export function validate(
  schema: JsonValue,
  value: JsonValue,
  root: JsonValue,
  path = "$",
  depth = 0,
): Issue[] {
  if (!isObject(schema) || depth > 20) return [];
  const issues: Issue[] = [];
  const add = (keyword: string, message: string, where = path) =>
    issues.push({ path: where, keyword, message });
  const check = (inner: JsonValue, target = value, where = path) =>
    validate(inner, target, root, where, depth + 1);

  if (typeof schema.$ref === "string") {
    const target = resolveRef(root, schema.$ref);
    if (target === undefined) {
      add("$ref", `参照先の${schema.$ref}がありません`);
    } else {
      issues.push(...check(target));
    }
  }

  const types = strings(schema.type);
  const actual = typeOf(value);
  if (types.length > 0 && !types.some((type) => fits(type, actual))) {
    const wanted = types.map((type) => TYPE_LABEL[type] ?? type).join("か");
    add("type", `${wanted}にします。いまは${TYPE_LABEL[actual]}です`);
    // 型が違えば、ほかの決まりを調べても意味のある指摘にならない
    return issues;
  }
  if (Array.isArray(schema.enum)) {
    const allowed = schema.enum.map((v) => JSON.stringify(v));
    if (!allowed.includes(JSON.stringify(value))) {
      add("enum", `${allowed.join("・")}のどれかにします`);
    }
  }
  if (
    schema.const !== undefined &&
    JSON.stringify(schema.const) !== JSON.stringify(value)
  ) {
    add("const", `${JSON.stringify(schema.const)}にします`);
  }
  if (typeof value === "string") checkString(schema, value, add);
  if (typeof value === "number") {
    const { minimum, maximum } = schema;
    if (typeof minimum === "number" && value < minimum) {
      add("minimum", `${minimum}以上にします`);
    }
    if (typeof maximum === "number" && value > maximum) {
      add("maximum", `${maximum}以下にします`);
    }
  }
  if (Array.isArray(value)) {
    const { minItems, maxItems, items } = schema;
    if (typeof minItems === "number" && value.length < minItems) {
      add("minItems", `${minItems}件以上にします`);
    }
    if (typeof maxItems === "number" && value.length > maxItems) {
      add("maxItems", `${maxItems}件以下にします`);
    }
    if (items !== undefined) {
      value.forEach((item, i) => {
        issues.push(...check(items, item, `${path}[${i}]`));
      });
    }
  }
  if (isObject(value)) {
    for (const key of strings(schema.required)) {
      if (!Object.hasOwn(value, key)) add("required", `${key}がありません`);
    }
    const properties = isObject(schema.properties) ? schema.properties : {};
    for (const [key, inner] of Object.entries(properties)) {
      if (Object.hasOwn(value, key)) {
        issues.push(...check(inner, value[key], `${path}.${key}`));
      }
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!Object.hasOwn(properties, key)) {
          add(
            "additionalProperties",
            `${key}は、スキーマに無い項目です`,
            `${path}.${key}`,
          );
        }
      }
    }
  }

  for (const inner of schemas(schema.allOf)) issues.push(...check(inner));
  const passes = (list: JsonValue[]) =>
    list.filter((inner) => check(inner).length === 0).length;
  const any = schemas(schema.anyOf);
  if (any.length > 0 && passes(any) === 0) {
    add("anyOf", `${any.length}つの候補の、どれにも合いません`);
  }
  const one = schemas(schema.oneOf);
  if (one.length > 0 && passes(one) !== 1) {
    const count = passes(one);
    add(
      "oneOf",
      count === 0
        ? `${one.length}つの候補の、どれにも合いません`
        : `${count}つの候補に合っています。合うのは1つだけにします`,
    );
  }
  return issues;
}

function checkString(
  schema: JsonObject,
  value: string,
  add: (keyword: string, message: string) => void,
) {
  const { minLength, maxLength, pattern, format } = schema;
  const length = [...value].length;
  if (typeof minLength === "number" && length < minLength) {
    add("minLength", `${minLength}文字以上にします。いまは${length}文字です`);
  }
  if (typeof maxLength === "number" && length > maxLength) {
    add("maxLength", `${maxLength}文字以下にします。いまは${length}文字です`);
  }
  if (typeof pattern === "string") {
    try {
      if (!new RegExp(pattern, "u").test(value)) {
        add("pattern", `${pattern}に合いません`);
      }
    } catch {
      add("pattern", `${pattern}は、正規表現として読めません`);
    }
  }
  if (
    typeof format === "string" &&
    FORMATS[format]?.test.test(value) === false
  ) {
    add("format", `${format}の形にします（例: ${FORMATS[format].example}）`);
  }
}

/** 知らないキーワード。検証では無視されるので、書き間違いに気づきにくい */
export function unknownKeywords(schema: JsonValue, path = ""): string[] {
  if (!isObject(schema)) return [];
  return Object.entries(schema).flatMap(([key, inner]) => {
    const here = path ? `${path}.${key}` : key;
    if (key === "properties" && isObject(inner)) {
      return Object.entries(inner).flatMap(([name, child]) =>
        unknownKeywords(child, `${here}.${name}`),
      );
    }
    if (key === "items") return unknownKeywords(inner, here);
    if (["allOf", "anyOf", "oneOf"].includes(key) && Array.isArray(inner)) {
      return inner.flatMap((child, i) =>
        unknownKeywords(child, `${here}[${i}]`),
      );
    }
    return KEYWORDS.includes(key) ? [] : [here];
  });
}
