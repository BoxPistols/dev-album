// OpenAPI 3.1.0の文書の骨格を確かめる純関数。決まりは仕様（OAI/OpenAPI-Specification）による

import { isObject, type JsonObject, type JsonValue } from "../engine/json";
import { pointerToken } from "./yaml";

export interface Finding {
  line: number;
  /** どこの話か（例: paths → /users/{id} → get） */
  where: string;
  message: string;
}

export const OPERATIONS = [
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
  "trace",
] as const;

const ROOT_KEYS = [
  "openapi",
  "info",
  "jsonSchemaDialect",
  "servers",
  "paths",
  "webhooks",
  "components",
  "security",
  "tags",
  "externalDocs",
];
const PATH_KEYS = ["$ref", "summary", "description", "servers", "parameters"];
const OPERATION_KEYS = [
  "tags",
  "summary",
  "description",
  "externalDocs",
  "operationId",
  "parameters",
  "requestBody",
  "responses",
  "callbacks",
  "deprecated",
  "security",
  "servers",
];
const PLACES = ["query", "header", "path", "cookie"];

/** #から始まる参照を、文書の中でたどる。無ければundefined */
export function resolveRef(
  root: JsonValue,
  ref: string,
): JsonValue | undefined {
  if (ref === "#") return root;
  if (!ref.startsWith("#/")) return undefined;
  let value: JsonValue | undefined = root;
  for (const token of ref.slice(2).split("/")) {
    const key = token.replaceAll("~1", "/").replaceAll("~0", "~");
    if (Array.isArray(value)) value = value[Number(key)];
    else if (isObject(value) && Object.hasOwn(value, key)) value = value[key];
    else return undefined;
  }
  return value;
}

/** 綴りの近い候補を探す。1文字の違い（足りない・多い・別の字）までを近いとみなす */
function nearest(key: string, known: readonly string[]): string | undefined {
  const near = (a: string, b: string) => {
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    const [x, y] = [a.slice(i), b.slice(i)];
    return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y;
  };
  return known.find((k) => near(k.toLowerCase(), key.toLowerCase()));
}

export function checkDocument(
  root: JsonValue,
  lines: Map<string, number>,
): Finding[] {
  const findings: Finding[] = [];
  const at = (path: string[]) => {
    // 無い項目を指摘するときは、いちばん近い親の行を示す
    for (let n = path.length; n > 0; n--) {
      const line = lines.get(
        `/${path.slice(0, n).map(pointerToken).join("/")}`,
      );
      if (line) return line;
    }
    return 1;
  };
  const report = (path: string[], message: string) =>
    findings.push({
      line: at(path),
      where: path.length > 0 ? path.join(" → ") : "文書の先頭",
      message,
    });
  const checkKeys = (
    object: JsonObject,
    path: string[],
    known: readonly string[],
  ) => {
    for (const key of Object.keys(object)) {
      if (known.includes(key) || key.startsWith("x-")) continue;
      const guess = nearest(key, known);
      report(
        [...path, key],
        `「${key}」という項目は、ここには書けません${guess ? `。${guess}の書き間違いかもしれません` : ""}`,
      );
    }
  };
  /** 参照なら参照先を返す。参照先が無ければundefined（指摘は参照の検査で出す） */
  const follow = (value: JsonValue | undefined): JsonValue | undefined =>
    isObject(value) && typeof value.$ref === "string"
      ? resolveRef(root, value.$ref)
      : value;
  const isRef = (value: JsonValue | undefined) =>
    isObject(value) && typeof value.$ref === "string";

  if (!isObject(root)) {
    report([], "文書の全体を「名前: 値」の並びにします");
    return findings;
  }

  checkKeys(root, [], ROOT_KEYS);
  if (root.openapi === undefined) {
    report([], "openapi（書式のバージョン）が要ります");
  } else if (typeof root.openapi !== "string") {
    report(["openapi"], "openapiは「3.1.0」のように、3つの数字で書きます");
  } else if (!root.openapi.startsWith("3.1.")) {
    report(["openapi"], "この欄の検査は、3.1系の決まりで見ています");
  }

  if (!isObject(root.info)) {
    report(["info"], "info（titleとversion）が要ります");
  } else {
    for (const key of ["title", "version"]) {
      const value = root.info[key];
      if (value === undefined || value === null) {
        report(["info"], `infoには${key}が要ります`);
      } else if (typeof value !== "string") {
        report(["info", key], `${key}は文字列にします。引用符で囲みます`);
      }
    }
  }
  if (
    root.paths === undefined &&
    root.components === undefined &&
    root.webhooks === undefined
  ) {
    report([], "paths・components・webhooksのうち、少なくとも1つが要ります");
  }

  const operationIds = new Map<string, string>();
  const checkParameters = (
    list: JsonValue | undefined,
    path: string[],
    template: string,
  ): string[] => {
    if (list === undefined) return [];
    if (!Array.isArray(list)) {
      report(path, "parametersは「- 」で始まる一覧にします");
      return [];
    }
    return list.flatMap((item, i) => {
      const here = [...path, String(i)];
      const parameter = follow(item);
      if (parameter === undefined) return [];
      if (!isObject(parameter)) {
        report(here, "パラメータは「名前: 値」の並びにします");
        return [];
      }
      const { name, in: place, required, schema, content } = parameter;
      if (typeof name !== "string") {
        report(here, "パラメータにはnameが要ります");
        return [];
      }
      if (typeof place !== "string" || !PLACES.includes(place)) {
        report(
          here,
          `${name}のinは、query・header・path・cookieのどれかにします`,
        );
        return [];
      }
      if (schema === undefined && content === undefined) {
        report(here, `${name}には、型を書くschemaが要ります`);
      }
      if (place !== "path") return [];
      if (required !== true) {
        report(here, `${name}はパスの一部なので、required: trueが要ります`);
      }
      if (!template.includes(`{${name}}`)) {
        report(here, `パスの中に{${name}}がありません。名前をそろえます`);
      }
      return [name];
    });
  };

  if (root.paths !== undefined && !isObject(root.paths)) {
    report(["paths"], "pathsの下に、「/」から始まるパスを書きます");
  }
  for (const [template, rawItem] of Object.entries(
    isObject(root.paths) ? root.paths : {},
  )) {
    const path = ["paths", template];
    if (!template.startsWith("/")) {
      if (!template.startsWith("x-")) {
        report(path, "パスは「/」から書き始めます");
      }
      continue;
    }
    if (!isObject(rawItem)) {
      report(path, "パスの下に、getなどのメソッドを書きます");
      continue;
    }
    checkKeys(rawItem, path, [...PATH_KEYS, ...OPERATIONS]);
    const shared = checkParameters(
      rawItem.parameters,
      [...path, "parameters"],
      template,
    );
    for (const method of OPERATIONS) {
      if (!(method in rawItem)) continue;
      const operation = rawItem[method];
      const here = [...path, method];
      if (!isObject(operation)) {
        report(here, "メソッドの下に、responsesなどを書きます");
        continue;
      }
      checkKeys(operation, here, OPERATION_KEYS);
      const { operationId, responses, requestBody } = operation;
      if (typeof operationId === "string") {
        const used = operationIds.get(operationId);
        if (used) {
          report(
            [...here, "operationId"],
            `${operationId}は、${used}でも使われています。文書の中で1つだけにします`,
          );
        }
        operationIds.set(operationId, `${method} ${template}`);
      }
      const named = [
        ...shared,
        ...checkParameters(
          operation.parameters,
          [...here, "parameters"],
          template,
        ),
      ];
      for (const [, name] of template.matchAll(/\{([^}]+)\}/g)) {
        if (!named.includes(name)) {
          report(here, `パスの{${name}}を、parametersで説明します`);
        }
      }
      if (
        requestBody !== undefined &&
        !isRef(requestBody) &&
        !(isObject(requestBody) && isObject(requestBody.content))
      ) {
        report([...here, "requestBody"], "requestBodyにはcontentが要ります");
      }
      if (responses === undefined) {
        // 3.1.0の表ではresponsesにREQUIREDの印が無い
        continue;
      }
      if (!isObject(responses) || Object.keys(responses).length === 0) {
        report(
          [...here, "responses"],
          "responsesには、少なくとも1つのステータスコードを書きます",
        );
        continue;
      }
      for (const [code, rawResponse] of Object.entries(responses)) {
        if (code.startsWith("x-")) continue;
        const spot = [...here, "responses", code];
        if (!/^([1-5]\d\d|[1-5]XX|default)$/.test(code)) {
          report(spot, "200のような3けたの数字か、defaultにします");
        }
        const response = follow(rawResponse);
        if (response === undefined) continue;
        if (!isObject(response) || typeof response.description !== "string") {
          report(spot, `${code}の返事には、descriptionが要ります`);
        }
      }
    }
  }

  const walkRefs = (value: JsonValue, path: string[]) => {
    if (Array.isArray(value)) {
      value.forEach((item, i) => walkRefs(item, [...path, String(i)]));
      return;
    }
    if (!isObject(value)) return;
    const { $ref } = value;
    if (
      typeof $ref === "string" &&
      $ref.startsWith("#") &&
      resolveRef(root, $ref) === undefined
    ) {
      report([...path, "$ref"], `参照先の${$ref}が、文書の中にありません`);
    }
    for (const [key, child] of Object.entries(value)) {
      walkRefs(child, [...path, key]);
    }
  };
  walkRefs(root, []);

  return findings.sort((a, b) => a.line - b.line);
}

export interface Operation {
  method: string;
  path: string;
  summary: string;
  /** 返すと書いてあるステータスコード */
  codes: string[];
}

/** 文書から読み取れる操作の一覧 */
export function listOperations(root: JsonValue): Operation[] {
  if (!isObject(root) || !isObject(root.paths)) return [];
  return Object.entries(root.paths).flatMap(([path, item]) =>
    isObject(item)
      ? OPERATIONS.flatMap((method) => {
          const operation = item[method];
          if (!isObject(operation)) return [];
          return [
            {
              method: method.toUpperCase(),
              path,
              summary:
                typeof operation.summary === "string" ? operation.summary : "",
              codes: isObject(operation.responses)
                ? Object.keys(operation.responses)
                : [],
            },
          ];
        })
      : [],
  );
}
