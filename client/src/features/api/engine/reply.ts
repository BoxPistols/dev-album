// 模擬サーバーの応答を組み立てる部品

import {
  getHeader,
  mediaType,
  REASONS,
  type HeaderField,
  type HttpRequest,
  type HttpResponse,
} from "./http";
import { isObject, parseJson, toJson, type JsonObject } from "./json";

type HeaderList = [name: string, value: string][];

const toFields = (headers: HeaderList): HeaderField[] =>
  headers.map(([name, value]) => ({ name, value }));

export function json(
  status: number,
  value: unknown,
  headers: HeaderList = [],
): HttpResponse {
  return {
    status,
    headers: toFields([["Content-Type", "application/json"], ...headers]),
    body: toJson(value),
  };
}

/** 本文の無い応答（204・304など） */
export function empty(status: number, headers: HeaderList = []): HttpResponse {
  return { status, headers: toFields(headers), body: "" };
}

export interface ProblemOptions {
  /** 種類を表すURI。省くとabout:blankの扱いになり、titleはステータスの名前にする */
  type?: string;
  title?: string;
  extra?: Record<string, unknown>;
  headers?: HeaderList;
}

/** エラーの応答。RFC 9457のProblem Detailsで返す */
export function problem(
  status: number,
  detail: string,
  { type, title, extra = {}, headers = [] }: ProblemOptions = {},
): HttpResponse {
  return {
    status,
    headers: toFields([
      ["Content-Type", "application/problem+json"],
      ...headers,
    ]),
    body: toJson({
      ...(type ? { type } : {}),
      title: title ?? REASONS[status],
      status,
      detail,
      ...extra,
    }),
  };
}

export type BodyResult =
  | { ok: true; value: JsonObject }
  | { ok: false; response: HttpResponse; note: string };

/** 本文をJSONのオブジェクトとして読む。読めないときの応答も、ここで決める */
export function readBody(
  request: HttpRequest,
  accepted: string[] = ["application/json"],
): BodyResult {
  const type = mediaType(getHeader(request, "content-type"));
  if (!accepted.includes(type)) {
    return {
      ok: false,
      response: problem(
        415,
        type === ""
          ? "Content-Typeがありません。JSONを送るときは「Content-Type: application/json」を付けます"
          : `「${type}」は受け取れません。application/jsonで送ります`,
      ),
      note: "Content-Typeを見て、JSONではないと判断し、本文を読まずに断った",
    };
  }
  const parsed = parseJson(request.body);
  if (!parsed.ok) {
    return {
      ok: false,
      response: problem(
        400,
        request.body === ""
          ? "本文が空です"
          : `本文をJSONとして読めません（${parsed.line}行目: ${parsed.reason}）`,
      ),
      note: "本文をJSONとして読もうとして、途中で止まった",
    };
  }
  if (!isObject(parsed.value)) {
    return {
      ok: false,
      response: problem(400, "本文は { } で囲んだJSONにします"),
      note: "本文は読めたが、項目の集まり（オブジェクト）ではなかった",
    };
  }
  return { ok: true, value: parsed.value };
}
