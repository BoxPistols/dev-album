// HTTPのメッセージを、送る前の下書き・送ったもの・文字の並びのあいだで変換する純関数

export const METHODS = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "HEAD",
  "OPTIONS",
] as const;

export type Method = (typeof METHODS)[number];

export interface HeaderField {
  name: string;
  value: string;
}

/** 入力欄に書かれているもの */
export interface RequestDraft {
  method: Method;
  /** パスとクエリ（例: /v1/users?limit=5） */
  target: string;
  /** 1行に1つの「名前: 値」 */
  headers: string;
  body: string;
}

export interface HttpRequest {
  method: Method;
  target: string;
  path: string;
  query: URLSearchParams;
  headers: HeaderField[];
  body: string;
}

export interface HttpResponse {
  status: number;
  headers: HeaderField[];
  /** 本文を持たない応答は空文字 */
  body: string;
}

/** 模擬サーバーが使うステータスコードの名前。RFC 9110とRFC 6585に載っている名前 */
export const REASONS: Record<number, string> = {
  200: "OK",
  201: "Created",
  202: "Accepted",
  204: "No Content",
  304: "Not Modified",
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  405: "Method Not Allowed",
  406: "Not Acceptable",
  409: "Conflict",
  410: "Gone",
  415: "Unsupported Media Type",
  422: "Unprocessable Content",
  429: "Too Many Requests",
  500: "Internal Server Error",
  503: "Service Unavailable",
};

export function statusText(status: number): string {
  return `${status} ${REASONS[status] ?? ""}`.trim();
}

const CLASS_MEANING: Record<number, string> = {
  2: "成功",
  3: "手元の控えを使うなど、続きの動作が要る",
  4: "送った側に原因がある",
  5: "サーバー側に原因がある",
};

/** ステータスコードの先頭の数字が表す意味 */
export function statusMeaning(status: number): string {
  return CLASS_MEANING[Math.floor(status / 100)] ?? "";
}

/** 名前は大文字と小文字を区別しない。同じ名前が複数あれば「, 」でつなぐ */
export function getHeader(
  message: { headers: HeaderField[] },
  name: string,
): string | undefined {
  const values = message.headers
    .filter((h) => h.name.toLowerCase() === name.toLowerCase())
    .map((h) => h.value);
  return values.length > 0 ? values.join(", ") : undefined;
}

/** 「application/json; charset=utf-8」の、セミコロンより前 */
export function mediaType(value: string | undefined): string {
  return (value ?? "").split(";")[0].trim().toLowerCase();
}

const HEADER_LINE = /^([!#$%&'*+\-.^_`|~0-9A-Za-z]+):[ \t]*(.*)$/;

export function parseHeaderLines(
  text: string,
): { ok: true; headers: HeaderField[] } | { ok: false; error: string } {
  const headers: HeaderField[] = [];
  const lines = text.split("\n");
  for (const [i, line] of lines.entries()) {
    if (line.trim() === "") continue;
    const match = HEADER_LINE.exec(line.trim());
    if (!match) {
      return {
        ok: false,
        error: line.includes("：")
          ? `ヘッダーの${i + 1}行目のコロンが全角です。半角の「:」にします`
          : `ヘッダーの${i + 1}行目を「名前: 値」の形にします`,
      };
    }
    // fetchも、U+00FFより先の文字が入った値を受け付けない
    if (/[^\x00-\xff]/.test(match[2])) {
      return {
        ok: false,
        error: `ヘッダーの${i + 1}行目の値を、半角の英数字と記号だけにします`,
      };
    }
    headers.push({ name: match[1], value: match[2].trim() });
  }
  return { ok: true, headers };
}

/** 入力欄のヘッダーの、指定した名前の行を置き換える。無ければ末尾に足す */
export function withHeader(
  headers: string,
  name: string,
  value: string,
): string {
  const line = `${name}: ${value}`;
  const lines = headers.split("\n").filter((l) => l.trim() !== "");
  const index = lines.findIndex((l) =>
    l.trim().toLowerCase().startsWith(`${name.toLowerCase()}:`),
  );
  if (index === -1) lines.push(line);
  else lines[index] = line;
  return lines.join("\n");
}

/** 本文を送らないメソッド。fetchも、この2つに本文を付けるとエラーにする */
export const sendsBody = (method: Method) =>
  method !== "GET" && method !== "HEAD";

/** URLに使えない文字を、%で始まる形に直す。すでに直してある所はそのまま残す */
const encodeTarget = (target: string) =>
  target.replace(/[^\x21-\x7e]/gu, (char) => encodeURIComponent(char));

/** 入力欄の内容を、送るリクエストに直す。直せなければ理由を返す */
export function buildRequest(
  draft: RequestDraft,
  host: string,
): { ok: true; request: HttpRequest } | { ok: false; error: string } {
  const typed = draft.target.trim().replace(`https://${host}`, "");
  if (!typed.startsWith("/")) {
    return {
      ok: false,
      error: typed.startsWith("／")
        ? "パスの「／」が全角です。半角の「/」にします"
        : "パスは「/」から書き始めます",
    };
  }
  const parsed = parseHeaderLines(draft.headers);
  if (!parsed.ok) return parsed;
  const target = encodeTarget(typed.split("#")[0]);
  const [path, ...rest] = target.split("?");
  const headers = parsed.headers.some((h) => h.name.toLowerCase() === "host")
    ? parsed.headers
    : [{ name: "Host", value: host }, ...parsed.headers];
  return {
    ok: true,
    request: {
      method: draft.method,
      target,
      path,
      query: new URLSearchParams(rest.join("?")),
      headers,
      body: sendsBody(draft.method) ? draft.body.trim() : "",
    },
  };
}

/** 生のメッセージの部分。画面では、どこがどの部分かを名前付きで見せる */
export interface MessageParts {
  start: string;
  headers: HeaderField[];
  body: string;
}

export const requestParts = (request: HttpRequest): MessageParts => ({
  start: `${request.method} ${request.target} HTTP/1.1`,
  headers: request.headers,
  body: request.body,
});

export const responseParts = (response: HttpResponse): MessageParts => ({
  start: `HTTP/1.1 ${statusText(response.status)}`,
  headers: response.headers,
  body: response.body,
});

/** 生のメッセージ。1行目・ヘッダー・空行・本文の順に並べる */
export function renderMessage({ start, headers, body }: MessageParts): string {
  const head = [start, ...headers.map((h) => `${h.name}: ${h.value}`)];
  return body === "" ? head.join("\n") : [...head, "", body].join("\n");
}

const quote = (text: string) => `'${text.replaceAll("'", `'\\''`)}'`;

/** 同じリクエストを、ターミナルから送るときのcurl */
export function toCurl(request: HttpRequest): string {
  const host = getHeader(request, "host") ?? "";
  const url = quote(`https://${host}${request.target}`);
  const options = [
    // curlは、URLの[ ]と{ }を、いくつものURLをまとめて書く記号として読む
    ...(/[[\]{}]/.test(request.target) ? ["--globoff"] : []),
    request.method === "HEAD" ? "--head" : "-i",
  ];
  if (
    request.method !== "GET" &&
    request.method !== "HEAD" &&
    !(request.method === "POST" && request.body)
  ) {
    options.push(`-X ${request.method}`);
  }
  const lines = [`curl ${options.join(" ")} ${url}`];
  for (const { name, value } of request.headers) {
    if (name.toLowerCase() !== "host") {
      // 「名前:」で終えると、curlはそのヘッダーを消す。空の値は「名前;」と書く
      lines.push(
        `  -H ${quote(value === "" ? `${name};` : `${name}: ${value}`)}`,
      );
    }
  }
  if (request.body) {
    // 本文を渡すと、curlはフォームの形式のContent-Typeを足す。付けずに送ったなら、足させない
    if (getHeader(request, "content-type") === undefined) {
      lines.push("  -H 'Content-Type:'");
    }
    lines.push(`  --data-raw ${quote(request.body)}`);
  }
  return lines.join(" \\\n");
}

/** 本文の大きさ（バイト）。日本語は1文字が3バイトになる */
export const byteLength = (text: string) =>
  new TextEncoder().encode(text).length;

/** サーバーの時計を、JSONに入れる日時の形にする */
export const toIso = (now: number) =>
  new Date(now * 1000).toISOString().replace(".000Z", "Z");

/** ヘッダーに書く日時の形（例: Sat, 31 Jan 2026 23:59:59 GMT） */
export const toHttpDate = (now: number) => new Date(now * 1000).toUTCString();

export const fromIso = (iso: string) => Date.parse(iso) / 1000;
