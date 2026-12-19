// 演習の「世界」。標的のサーバー・攻撃者のサーバー・内部のサーバーと、
// 攻撃者役・被害者役それぞれのブラウザ（Cookieの入れ物と通信の規則）を1つにまとめる。
//
// ここにあるのはすべて模擬で、実際のネットワークには一切出ない。
// サーバーのコードは文字列で受け取り、Expressに似たAPI（app.get / req / res）を渡して実行する。
// 学習者が書き換えたコードもここで動くので、World自体はWeb Workerの中に置く（lab.worker.ts）。

import {
  base64UrlDecode,
  base64UrlEncode,
  base64UrlEncodeBytes,
  hmacSha256Bytes,
  hmacSha256Hex,
  sha256Hex,
  utf8,
} from "./sha256";
import {
  MiniDb,
  SqlError,
  analyzeSql,
  type SqlRow,
  type SqlValue,
} from "./miniSql";
import { shellExec, shellExecFile, type ShellEnv } from "./miniShell";
import {
  VirtualFs,
  basename,
  dirname,
  extname,
  joinPath,
  normalizePath,
  resolvePath,
} from "./virtualFs";
import type {
  AccessLogLine,
  Actor,
  AttackerLogEntry,
  BrowserRequestInit,
  BrowserResult,
  Cookie,
  CookieDecision,
  HttpRequest,
  HttpResponse,
  LabState,
  NetworkEntry,
  RequestKind,
  SameSite,
  Scenario,
  ScriptRunResult,
  SiteDef,
  SiteState,
  TraceEvent,
} from "./types";

// ── URLとヘッダの小道具 ──

export function originOf(url: string): string {
  return new URL(url).origin;
}

/**
 * 「サイト」を返す。スキームと登録可能ドメイン（ここでは末尾2ラベル）の組。
 * shop.exampleとblog.shop.exampleは同じサイト、shop.exampleとevil.exampleは別のサイト。
 * オリジン（スキーム・ホスト・ポートの組）より粗い単位で、SameSiteの判定に使う
 */
export function siteOf(url: string): string {
  const parsed = new URL(url);
  const host = parsed.hostname;
  const isIp = /^[0-9.]+$/.test(host) || host.includes(":");
  const registrable = isIp ? host : host.split(".").slice(-2).join(".");
  return `${parsed.protocol}//${registrable}`;
}

export function getHeader(
  response: HttpResponse,
  name: string,
): string | undefined {
  const lower = name.toLowerCase();
  return response.headers.find(([key]) => key.toLowerCase() === lower)?.[1];
}

export function getHeaders(response: HttpResponse, name: string): string[] {
  const lower = name.toLowerCase();
  return response.headers
    .filter(([key]) => key.toLowerCase() === lower)
    .map(([, v]) => v);
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseQuery(search: string): Record<string, string> {
  const out: Record<string, string> = {};
  new URLSearchParams(search).forEach((value, key) => {
    out[key] = value;
  });
  return out;
}

export function parseCookieHeader(
  header: string | undefined,
): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    const name = part.slice(0, index).trim();
    if (name) out[name] = part.slice(index + 1).trim();
  }
  return out;
}

export function isPrivateIp(ip: string): boolean {
  if (ip === "::1" || ip === "[::1]") return true;
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return false;
  const [a, b] = parts;
  return (
    a === 10 ||
    a === 127 ||
    a === 0 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254)
  );
}

// ── 乱数（毎回同じ並びになる。テストを安定させるため） ──

function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── JWT ──

export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
}

export function jwtDecode(token: string): DecodedJwt {
  const parts = String(token).split(".");
  if (parts.length !== 3)
    throw new Error("JWTの形（ヘッダ.ペイロード.署名）になっていません");
  try {
    return {
      header: JSON.parse(base64UrlDecode(parts[0])),
      payload: JSON.parse(base64UrlDecode(parts[1])),
      signature: parts[2],
    };
  } catch {
    throw new Error("JWTのヘッダかペイロードをJSONとして読めません");
  }
}

export function jwtSign(
  payload: Record<string, unknown>,
  secret: string,
  options: { alg?: string } = {},
): string {
  const alg = options.alg ?? "HS256";
  const head = base64UrlEncode(JSON.stringify({ alg, typ: "JWT" }));
  const body = base64UrlEncode(JSON.stringify(payload));
  if (alg === "none") return `${head}.${body}.`;
  if (alg !== "HS256")
    throw new Error(`この演習で使える署名方式はHS256だけです: ${alg}`);
  const signature = base64UrlEncodeBytes(
    hmacSha256Bytes(utf8(secret), utf8(`${head}.${body}`)),
  );
  return `${head}.${body}.${signature}`;
}

export function timingSafeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

export function jwtVerify(
  token: string,
  secret: string,
  options: { algorithms?: string[]; now?: number } = {},
): Record<string, unknown> {
  const algorithms = options.algorithms ?? ["HS256"];
  const decoded = jwtDecode(token);
  const alg = String(decoded.header.alg);
  if (!algorithms.includes(alg)) {
    throw new Error(`許可していない署名方式です: ${alg}`);
  }
  if (alg !== "none") {
    const [head, body] = token.split(".");
    const expected = base64UrlEncodeBytes(
      hmacSha256Bytes(utf8(secret), utf8(`${head}.${body}`)),
    );
    if (!timingSafeEqual(expected, decoded.signature)) {
      throw new Error("署名が一致しません");
    }
  }
  const exp = decoded.payload.exp;
  if (
    typeof exp === "number" &&
    options.now !== undefined &&
    exp * 1000 < options.now
  ) {
    throw new Error("有効期限が切れています");
  }
  return decoded.payload;
}

// ── サーバー（1サイト） ──

interface RequestContext {
  from: Actor | "server" | "script";
  ip: string;
}

interface SessionConfig {
  name: string;
  httpOnly: boolean;
  secure: boolean;
  sameSite: SameSite | null;
  path: string;
  /** クライアントが送ってきた未知のIDを、そのまま新しいセッションのIDとして採用する */
  adoptUnknownId: boolean;
  /** URLのクエリ（?sid=）で渡されたIDも受け付ける */
  idFromQuery: boolean;
}

type Next = () => void;
type Handler = (req: LabReq, res: LabRes, next: Next) => void;

interface Layer {
  method: string | null;
  pattern: string;
  prefix: boolean;
  handler: Handler;
}

interface LabReq {
  method: string;
  url: string;
  path: string;
  query: Record<string, string>;
  body: Record<string, unknown>;
  rawBody: string;
  params: Record<string, string>;
  headers: Record<string, string>;
  cookies: Record<string, string>;
  ip: string;
  get(name: string): string | undefined;
  session: Record<string, unknown>;
  sessionId: string | null;
}

interface CookieOptions {
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: SameSite | "strict" | "lax" | "none" | null;
  path?: string;
  domain?: string;
  maxAge?: number;
}

interface LabRes {
  status(code: number): LabRes;
  set(name: string, value: string): LabRes;
  header(name: string, value: string): LabRes;
  type(contentType: string): LabRes;
  cookie(name: string, value: string, options?: CookieOptions): LabRes;
  clearCookie(name: string, options?: CookieOptions): LabRes;
  send(body: unknown): LabRes;
  json(value: unknown): LabRes;
  redirect(url: string, status?: number): LabRes;
  end(): LabRes;
  readonly finished: boolean;
}

function matchPath(
  pattern: string,
  path: string,
  prefix: boolean,
): Record<string, string> | null {
  if (pattern === "*" || pattern === "/*") return {};
  const patternParts = pattern.split("/").filter(Boolean);
  const pathParts = path.split("/").filter(Boolean);
  const params: Record<string, string> = {};
  for (let i = 0; i < patternParts.length; i++) {
    const part = patternParts[i];
    if (part === "*") {
      params["0"] = pathParts.slice(i).join("/");
      return params;
    }
    const actual = pathParts[i];
    if (actual === undefined) return null;
    if (part.startsWith(":")) {
      try {
        params[part.slice(1)] = decodeURIComponent(actual);
      } catch {
        params[part.slice(1)] = actual;
      }
    } else if (part !== actual) {
      return null;
    }
  }
  if (!prefix && pathParts.length !== patternParts.length) return null;
  return params;
}

function serializeCookie(
  name: string,
  value: string,
  options: CookieOptions,
): string {
  let out = `${name}=${value}`;
  out += `; Path=${options.path ?? "/"}`;
  if (options.domain) out += `; Domain=${options.domain}`;
  if (options.maxAge !== undefined) out += `; Max-Age=${options.maxAge}`;
  if (options.httpOnly) out += "; HttpOnly";
  if (options.secure) out += "; Secure";
  if (options.sameSite) {
    const s = String(options.sameSite);
    out += `; SameSite=${s[0].toUpperCase()}${s.slice(1).toLowerCase()}`;
  }
  return out;
}

/** ハンドラのコードから見えなくする、Workerのグローバル。安全の境界ではなく、うっかり外へ出ないため */
const SHADOWED_GLOBALS = [
  "fetch",
  "self",
  "globalThis",
  "window",
  "postMessage",
  "importScripts",
  "XMLHttpRequest",
  "WebSocket",
  "indexedDB",
  "caches",
  "navigator",
  "document",
  "localStorage",
];

class Site {
  readonly db: MiniDb;
  readonly fs: VirtualFs;
  readonly env: Record<string, string>;
  readonly sessions = new Map<string, Record<string, unknown>>();
  readonly store: Record<string, unknown> = {};
  readonly logs: string[] = [];
  readonly accessLog: AccessLogLine[] = [];
  compileError?: string;

  private readonly layers: Layer[] = [];
  private readonly settings: Record<string, unknown> = { debug: false };
  private sessionConfig: SessionConfig = {
    name: "sid",
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
    path: "/",
    adoptUnknownId: false,
    idFromQuery: false,
  };
  private trace: TraceEvent[] = [];
  private inputs: string[] = [];

  constructor(
    readonly def: SiteDef,
    private readonly world: World,
    code: string,
  ) {
    this.db = new MiniDb(def.db ?? {});
    this.fs = new VirtualFs(def.files ?? {});
    this.env = { ...(def.env ?? {}) };
    this.compile(code);
  }

  private api(): Record<string, unknown> {
    const add =
      (method: string | null, prefix = false) =>
      (pattern: string | Handler, ...handlers: Handler[]) => {
        const all =
          typeof pattern === "function" ? [pattern, ...handlers] : handlers;
        const path = typeof pattern === "function" ? "*" : pattern;
        for (const handler of all) {
          this.layers.push({ method, pattern: path, prefix, handler });
        }
      };
    const app = {
      get: add("GET"),
      post: add("POST"),
      put: add("PUT"),
      patch: add("PATCH"),
      delete: add("DELETE"),
      options: add("OPTIONS"),
      all: add(null),
      use: add(null, true),
      set: (key: string, value: unknown) => {
        this.settings[key] = value;
      },
      /** セッションCookieの設定を変える */
      session: (config: Partial<SessionConfig>) => {
        this.sessionConfig = { ...this.sessionConfig, ...config };
      },
    };

    const record = (event: TraceEvent) => {
      this.trace.push(event);
    };

    const db = {
      query: (sql: string, params: SqlValue[] = []) => db.run(sql, params).rows,
      /** セミコロンで区切った複数の文も実行する（multi queryを有効にした接続に相当） */
      multi: (sql: string) => db.run(sql, [], true).rows,
      run: (sql: string, params: SqlValue[] = [], multi = false) => {
        const text = String(sql);
        const analysis = analyzeSql(
          text,
          this.inputs,
          Array.isArray(params) ? params : [],
        );
        try {
          const result = this.db.query(text, params, { multi });
          record({
            kind: "sql",
            sql: text,
            params,
            analysis,
            columns: result.columns,
            rows: result.rows.slice(0, 50),
            rowCount: result.rows.length,
            changes: result.changes,
          });
          return result;
        } catch (error) {
          const message =
            error instanceof Error ? error.message : String(error);
          record({ kind: "sql", sql: text, params, analysis, error: message });
          throw error;
        }
      },
    };

    const fsCall = <T>(
      op: "read" | "write" | "list" | "unlink",
      requested: string,
      run: () => T,
    ): T => {
      const resolved = this.fs.resolve(String(requested));
      try {
        const value = run();
        record({
          kind: "fs",
          op,
          requested: String(requested),
          resolved,
          ok: true,
        });
        return value;
      } catch (error) {
        record({
          kind: "fs",
          op,
          requested: String(requested),
          resolved,
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        });
        throw error;
      }
    };
    const fs = {
      readFile: (path: string) =>
        fsCall("read", path, () => this.fs.readFile(String(path))),
      writeFile: (path: string, content: string) =>
        fsCall("write", path, () =>
          this.fs.writeFile(String(path), String(content)),
        ),
      readdir: (path: string) =>
        fsCall("list", path, () => this.fs.readdir(String(path))),
      unlink: (path: string) =>
        fsCall("unlink", path, () => this.fs.unlink(String(path))),
      exists: (path: string) => this.fs.exists(String(path)),
    };
    const path = {
      join: joinPath,
      normalize: normalizePath,
      resolve: (...segments: string[]) => resolvePath(this.fs.cwd, ...segments),
      basename,
      dirname,
      extname,
    };

    const http = {
      /** サーバーから外へ出るGET。内部ネットワークにも届く */
      get: (
        url: string,
        options: {
          followRedirects?: boolean;
          headers?: Record<string, string>;
        } = {},
      ) => this.world.serverSideGet(this, String(url), options, record),
    };
    const net = {
      /** ホスト名をIPアドレスに解決する。解決できなければnull */
      lookup: (host: string) => this.world.lookup(String(host)),
      isPrivate: (ip: string) => isPrivateIp(String(ip)),
    };

    const shellEnv: ShellEnv = {
      fs: this.fs,
      env: this.env,
      user: "www-data",
      hostname: "web-01",
      httpGet: (url) => {
        const response = http.get(url);
        return { status: response.status, body: response.body };
      },
    };
    const shell = {
      /** シェルを通して実行する。; | $( ) などが解釈される */
      exec: (command: string) => {
        const run = shellExec(String(command), shellEnv);
        record({
          kind: "exec",
          mode: "shell",
          command: String(command),
          ...run,
        });
        return { stdout: run.stdout, stderr: run.stderr, code: run.code };
      },
      /** シェルを通さず、コマンドと引数の配列で実行する */
      execFile: (file: string, args: string[] = []) => {
        const list = args.map(String);
        const run = shellExecFile(String(file), list, shellEnv);
        record({
          kind: "exec",
          mode: "execFile",
          command: [file, ...list].join(" "),
          ...run,
        });
        return { stdout: run.stdout, stderr: run.stderr, code: run.code };
      },
    };

    const crypto = {
      randomId: (bytes = 16) => this.world.randomHex(bytes),
      sha256: (text: string) => sha256Hex(String(text)),
      hmac: (key: string, text: string) =>
        hmacSha256Hex(String(key), String(text)),
      timingSafeEqual: (a: string, b: string) =>
        timingSafeEqual(String(a), String(b)),
      /**
       * 意図的に遅いパスワードハッシュ（bcryptやArgon2idの代わり）。
       * costを1上げると1回の計算にかかる仮想時間が2倍になる
       */
      hashPassword: (password: string, options: { cost?: number } = {}) => {
        const cost = options.cost ?? 10;
        const salt = this.world.randomHex(8);
        this.world.spend(2 ** cost / 10);
        return `$lab$${cost}$${salt}$${sha256Hex(`${salt}:${cost}:${password}`)}`;
      },
      verifyPassword: (password: string, stored: string) => {
        const parts = String(stored).split("$");
        if (parts.length !== 5 || parts[1] !== "lab") return false;
        const cost = Number(parts[2]);
        this.world.spend(2 ** cost / 10);
        return timingSafeEqual(
          sha256Hex(`${parts[3]}:${cost}:${password}`),
          parts[4],
        );
      },
    };

    const jwt = {
      sign: (
        payload: Record<string, unknown>,
        secret: string,
        options?: { alg?: string },
      ) => jwtSign(payload, String(secret), options),
      decode: jwtDecode,
      verify: (
        token: string,
        secret: string,
        options: { algorithms?: string[] } = {},
      ) =>
        jwtVerify(String(token), String(secret), {
          ...options,
          now: this.world.clock,
        }),
    };

    return {
      app,
      db,
      fs,
      path,
      http,
      net,
      shell,
      crypto,
      jwt,
      env: this.env,
      store: this.store,
      /** 攻撃者のサイトが配るページ（学習者が「罠ページ」で編集したもの） */
      pages: this.world.trapPages,
      escapeHtml,
      now: () => this.world.clock,
      log: (message: unknown) => {
        const text =
          typeof message === "string" ? message : JSON.stringify(message);
        this.logs.push(text);
        record({ kind: "log", message: text });
      },
      console: {
        log: (...args: unknown[]) => {
          const text = args
            .map((a) => (typeof a === "string" ? a : JSON.stringify(a)))
            .join(" ");
          this.logs.push(text);
          record({ kind: "log", message: text });
        },
      },
    };
  }

  private compile(code: string): void {
    const api = this.api();
    const names = Object.keys(api);
    try {
      const factory = new Function(
        ...names,
        ...SHADOWED_GLOBALS,
        `"use strict";\n${code}`,
      );
      factory(...names.map((name) => api[name]));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      // 空のメッセージでも失敗として扱う
      this.compileError =
        message || "サーバーのコードの読み込み中にエラーが投げられました";
    }
    this.trace = [];
  }

  private newSession(id: string | null): {
    id: string;
    data: Record<string, unknown>;
  } {
    const sessionId = id ?? this.world.randomHex(16);
    const data: Record<string, unknown> = {};
    this.sessions.set(sessionId, data);
    this.trace.push({ kind: "session", action: "create", id: sessionId });
    return { id: sessionId, data };
  }

  handle(
    request: HttpRequest,
    context: RequestContext,
  ): { response: HttpResponse; trace: TraceEvent[] } {
    // ハンドラの中から同じサイトへ入れ子で要求しても、外側の記録が消えないよう戻す
    const outerTrace = this.trace;
    const outerInputs = this.inputs;
    try {
      return this.handleOne(request, context);
    } finally {
      this.trace = outerTrace;
      this.inputs = outerInputs;
    }
  }

  private handleOne(
    request: HttpRequest,
    context: RequestContext,
  ): { response: HttpResponse; trace: TraceEvent[] } {
    this.trace = [];
    const url = new URL(request.url);
    const response: HttpResponse = {
      status: 200,
      headers: [["Content-Type", "text/html; charset=utf-8"]],
      body: "",
    };
    let finished = false;

    const finish = () => {
      this.accessLog.push({
        time: this.world.clock,
        ip: context.ip,
        method: request.method,
        path: url.pathname + url.search,
        status: response.status,
        userAgent: request.headers["user-agent"] ?? "-",
      });
      const trace = this.trace;
      this.trace = [];
      return { response, trace };
    };

    if (this.compileError) {
      response.status = 500;
      response.headers = [["Content-Type", "text/plain; charset=utf-8"]];
      response.body = `サーバーのコードを読み込めませんでした: ${this.compileError}`;
      this.trace.push({ kind: "error", message: this.compileError });
      return finish();
    }

    const contentType = (request.headers["content-type"] ?? "").toLowerCase();
    let body: Record<string, unknown> = {};
    if (contentType.includes("application/json")) {
      try {
        const parsed: unknown = JSON.parse(request.body || "{}");
        if (parsed && typeof parsed === "object")
          body = parsed as Record<string, unknown>;
      } catch {
        body = {};
      }
    } else if (contentType.includes("application/x-www-form-urlencoded")) {
      body = parseQuery(request.body);
    }
    const query = parseQuery(url.search);
    const cookies = parseCookieHeader(request.headers.cookie);

    // SQLなどの表示で「どこに利用者の入力が入ったか」を示すために、入力の値を集めておく
    const inputs = new Set<string>();
    const collect = (value: unknown) => {
      if (typeof value === "string") {
        if (value.length > 0) inputs.add(value);
      } else if (typeof value === "number") {
        inputs.add(String(value));
      } else if (value && typeof value === "object") {
        Object.values(value).forEach(collect);
      }
    };
    collect(query);
    collect(body);
    collect(cookies);
    this.inputs = Array.from(inputs).sort((a, b) => b.length - a.length);

    // セッション
    const config = this.sessionConfig;
    let sessionId: string | null = null;
    let sessionData: Record<string, unknown> | null = null;
    let sessionCookieDirty = false;
    let sessionCleared = false;
    const attach = (data: Record<string, unknown>) => {
      Object.defineProperty(data, "regenerate", {
        enumerable: false,
        configurable: true,
        value: () => {
          if (sessionId) {
            this.sessions.delete(sessionId);
          }
          sessionId = this.world.randomHex(16);
          this.sessions.set(sessionId, data);
          sessionCookieDirty = true;
          this.trace.push({
            kind: "session",
            action: "regenerate",
            id: sessionId,
          });
        },
      });
      Object.defineProperty(data, "destroy", {
        enumerable: false,
        configurable: true,
        value: () => {
          if (sessionId) {
            this.sessions.delete(sessionId);
            this.trace.push({
              kind: "session",
              action: "destroy",
              id: sessionId,
            });
          }
          sessionId = null;
          sessionData = null;
          sessionCleared = true;
        },
      });
      return data;
    };
    const loadSession = (): Record<string, unknown> => {
      if (sessionData) return sessionData;
      const offered =
        cookies[config.name] ??
        (config.idFromQuery ? query[config.name] : undefined);
      const fromQuery =
        cookies[config.name] === undefined && offered !== undefined;
      if (offered && this.sessions.has(offered)) {
        sessionId = offered;
        sessionData = attach(
          this.sessions.get(offered) as Record<string, unknown>,
        );
        this.trace.push({ kind: "session", action: "load", id: offered });
        if (fromQuery) sessionCookieDirty = true;
      } else {
        const created = this.newSession(
          offered && config.adoptUnknownId ? offered : null,
        );
        sessionId = created.id;
        sessionData = attach(created.data);
        sessionCookieDirty = true;
      }
      return sessionData;
    };

    const req = {
      method: request.method,
      url: url.pathname + url.search,
      path: url.pathname,
      query,
      body,
      rawBody: request.body,
      params: {} as Record<string, string>,
      headers: request.headers,
      cookies,
      ip: context.ip,
      get: (name: string) => request.headers[name.toLowerCase()],
    } as LabReq;
    Object.defineProperty(req, "session", {
      get: loadSession,
      enumerable: true,
    });
    Object.defineProperty(req, "sessionId", {
      get: () => {
        loadSession();
        return sessionId;
      },
      enumerable: true,
    });

    const setHeader = (name: string, value: string) => {
      const lower = name.toLowerCase();
      if (lower !== "set-cookie") {
        response.headers = response.headers.filter(
          ([key]) => key.toLowerCase() !== lower,
        );
      }
      response.headers.push([name, String(value)]);
    };
    const res: LabRes = {
      status: (code) => {
        response.status = code;
        return res;
      },
      set: (name, value) => {
        setHeader(name, value);
        return res;
      },
      header: (name, value) => res.set(name, value),
      type: (value) => res.set("Content-Type", value),
      cookie: (name, value, options = {}) => {
        response.headers.push([
          "Set-Cookie",
          serializeCookie(name, String(value), options),
        ]);
        return res;
      },
      clearCookie: (name, options = {}) => {
        response.headers.push([
          "Set-Cookie",
          serializeCookie(name, "", { ...options, maxAge: 0 }),
        ]);
        return res;
      },
      send: (value) => {
        if (finished) return res;
        if (value !== null && typeof value === "object") return res.json(value);
        response.body = String(value ?? "");
        finished = true;
        return res;
      },
      json: (value) => {
        if (finished) return res;
        setHeader("Content-Type", "application/json; charset=utf-8");
        response.body = JSON.stringify(value);
        finished = true;
        return res;
      },
      redirect: (target, status = 302) => {
        if (finished) return res;
        response.status = status;
        setHeader("Location", String(target));
        response.body = "";
        finished = true;
        return res;
      },
      end: () => {
        finished = true;
        return res;
      },
      get finished() {
        return finished;
      },
    };

    const matching = this.layers.filter(
      (layer) => layer.method === null || layer.method === request.method,
    );
    try {
      let index = 0;
      let matchedRoute = false;
      const runNext = (): void => {
        while (index < matching.length && !finished) {
          const layer = matching[index++];
          const params = matchPath(layer.pattern, url.pathname, layer.prefix);
          if (!params) continue;
          if (!layer.prefix) matchedRoute = true;
          req.params = params;
          let calledNext = false;
          layer.handler(req, res, () => {
            calledNext = true;
          });
          if (!calledNext) return;
        }
      };
      runNext();
      if (!finished) {
        if (matchedRoute) {
          response.status = 500;
          response.body =
            "ハンドラが応答を返さずに終わりました（res.sendなどを呼んでいない）";
        } else {
          response.status = 404;
          response.body = "<h1>404 Not Found</h1>";
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.trace.push({ kind: "error", message });
      response.status = 500;
      response.headers = response.headers.filter(
        ([key]) => key.toLowerCase() === "set-cookie",
      );
      response.headers.unshift(["Content-Type", "text/html; charset=utf-8"]);
      // 既定ではエラーの中身を返さない。app.set('debug', true) のときだけ返す（情報の露出の例）
      response.body = this.settings.debug
        ? `<h1>500 Internal Server Error</h1><pre>${escapeHtml(
            error instanceof SqlError ? `SqlError: ${message}` : message,
          )}</pre>`
        : "<h1>500 Internal Server Error</h1>";
    }

    if (sessionCleared) {
      response.headers.push([
        "Set-Cookie",
        serializeCookie(config.name, "", { path: config.path, maxAge: 0 }),
      ]);
    } else if (sessionCookieDirty && sessionId) {
      response.headers.push([
        "Set-Cookie",
        serializeCookie(config.name, sessionId, {
          path: config.path,
          httpOnly: config.httpOnly,
          secure: config.secure,
          sameSite: config.sameSite,
        }),
      ]);
    }
    return finish();
  }

  snapshot(): SiteState {
    const sessions: Record<string, Record<string, unknown>> = {};
    this.sessions.forEach((data, id) => {
      sessions[id] = JSON.parse(JSON.stringify(data));
    });
    return {
      db: this.db.dump(),
      files: this.fs.dump(),
      sessions,
      sessionCookieName: this.sessionConfig.name,
      store: JSON.parse(JSON.stringify(this.store)),
      logs: [...this.logs],
      accessLog: [...this.accessLog],
    };
  }
}

// ── ブラウザ（役ごと） ──

interface BrowserState {
  url: string;
  jar: Cookie[];
  storage: Record<string, Record<string, string>>;
}

const ACTOR_IP: Record<Actor, string> = {
  attacker: "198.51.100.23",
  victim: "192.0.2.44",
};

const USER_AGENT = "Mozilla/5.0 (LabBrowser)";

/** 攻撃者のサイトの既定のコード。届いたリクエストは世界が受信ログに残す */
export const ATTACKER_SITE_CODE = `
// 盗んだ情報の受け口。何を送られてもokを返す
app.all('/collect', (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.type('text/plain').send('ok');
});

// 「罠ページ」で編集したHTMLを、そのまま配る
app.get('*', (req, res) => {
  const html = pages[req.path];
  if (html === undefined) return res.status(404).send('Not Found');
  res.send(html);
});
`;

export type WorldScenario = Pick<
  Scenario,
  | "sites"
  | "target"
  | "defaultSameSite"
  | "dns"
  | "trapPages"
  | "defaultReferrerPolicy"
>;

const REDIRECT_STATUS = [301, 302, 303, 307, 308];
const MAX_SCRIPT_REQUESTS = 5000;

export class World {
  clock = Date.UTC(2026, 0, 15, 1, 0, 0);
  readonly trapPages: Record<string, string> = {};
  readonly attackerLog: AttackerLogEntry[] = [];
  readonly network: NetworkEntry[] = [];

  private readonly sites: Site[] = [];
  private readonly dns: Record<string, string> = {};
  private readonly actors: Record<Actor, BrowserState> = {
    attacker: { url: "about:blank", jar: [], storage: {} },
    victim: { url: "about:blank", jar: [], storage: {} },
  };
  private readonly random = createRandom(0x5ec0de);
  private nextEntryId = 1;
  private readonly defaultSameSite: SameSite;
  private readonly defaultReferrerPolicy: string;

  constructor(scenario: WorldScenario, targetCode: string) {
    this.defaultSameSite = scenario.defaultSameSite ?? "Lax";
    this.defaultReferrerPolicy =
      scenario.defaultReferrerPolicy ?? "strict-origin-when-cross-origin";
    for (const page of scenario.trapPages ?? []) {
      this.trapPages[page.path] = page.initial;
    }
    for (const def of scenario.sites) {
      this.dns[new URL(def.origin).hostname] = def.ip;
      const code =
        def.origin === scenario.target
          ? `${def.code}\n${targetCode}`
          : def.code;
      this.sites.push(new Site(def, this, code));
    }
    Object.assign(this.dns, scenario.dns ?? {});
  }

  // ── サーバー側 ──

  randomHex(bytes: number): string {
    let out = "";
    for (let i = 0; i < bytes; i++) {
      out += Math.floor(this.random() * 256)
        .toString(16)
        .padStart(2, "0");
    }
    return out;
  }

  /** 仮想時刻を進める */
  spend(ms: number): void {
    this.clock += ms;
  }

  lookup(host: string): string | null {
    const lower = host.toLowerCase().replace(/^\[|\]$/g, "");
    if (/^[0-9.]+$/.test(lower)) return lower;
    if (lower === "localhost") return "127.0.0.1";
    if (lower === "::1") return "127.0.0.1";
    return this.dns[lower] ?? null;
  }

  private findSite(url: URL): Site | null {
    const ip = this.lookup(url.hostname);
    if (!ip) return null;
    const port = url.port || (url.protocol === "https:" ? "443" : "80");
    return (
      this.sites.find((site) => {
        const origin = new URL(site.def.origin);
        const sitePort =
          origin.port || (origin.protocol === "https:" ? "443" : "80");
        return site.def.ip === ip && sitePort === port;
      }) ?? null
    );
  }

  /** 宛先のサイトにリクエストを届ける。ブラウザからは内部のサイトに届かない */
  dispatch(
    request: HttpRequest,
    context: RequestContext,
  ): { response: HttpResponse; trace: TraceEvent[] } {
    let url: URL;
    try {
      url = new URL(request.url);
    } catch {
      return {
        response: {
          status: 0,
          headers: [],
          body: `URLとして読めません: ${request.url}`,
        },
        trace: [],
      };
    }
    const site = this.findSite(url);
    if (!site) {
      return {
        response: {
          status: 0,
          headers: [],
          body: `接続できません: ${url.host}（名前を解決できない、または応答するサーバーがない）`,
        },
        trace: [],
      };
    }
    if (site.def.internal && context.from !== "server") {
      return {
        response: {
          status: 0,
          headers: [],
          body: `接続できません: ${url.host} は内部ネットワークにあり、インターネットからは届きません`,
        },
        trace: [],
      };
    }
    if (site.def.attacker) {
      const query: Record<string, string> = {};
      url.searchParams.forEach((value, key) => {
        query[key] = value;
      });
      this.attackerLog.push({
        time: this.clock,
        from: context.from,
        method: request.method,
        url: request.url,
        query,
        headers: { ...request.headers },
        body: request.body,
      });
    }
    return site.handle(request, context);
  }

  serverSideGet(
    from: Site,
    rawUrl: string,
    options: { followRedirects?: boolean; headers?: Record<string, string> },
    record: (event: TraceEvent) => void,
  ): {
    status: number;
    headers: Record<string, string>;
    body: string;
    url: string;
  } {
    let current = rawUrl;
    for (let hop = 0; hop < 5; hop++) {
      let url: URL;
      try {
        url = new URL(current);
      } catch {
        record({
          kind: "http",
          url: current,
          host: "",
          ip: null,
          internal: false,
          error: "URLとして読めません",
        });
        throw new Error(`URLとして読めません: ${current}`);
      }
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        record({
          kind: "http",
          url: current,
          host: url.host,
          ip: null,
          internal: false,
          error: "対応していないスキーム",
        });
        throw new Error(`対応していないスキームです: ${url.protocol}`);
      }
      const ip = this.lookup(url.hostname);
      const internal = ip !== null && isPrivateIp(ip);
      const headers: Record<string, string> = {
        "user-agent": "lab-http-client/1.0",
      };
      for (const [key, value] of Object.entries(options.headers ?? {})) {
        headers[key.toLowerCase()] = String(value);
      }
      const { response } = this.dispatch(
        { method: "GET", url: url.href, headers, body: "" },
        { from: "server", ip: from.def.ip },
      );
      if (response.status === 0) {
        record({
          kind: "http",
          url: url.href,
          host: url.host,
          ip,
          internal,
          error: response.body,
        });
        throw new Error(response.body);
      }
      record({
        kind: "http",
        url: url.href,
        host: url.host,
        ip,
        internal,
        status: response.status,
      });
      const location = getHeader(response, "location");
      if (
        REDIRECT_STATUS.includes(response.status) &&
        location &&
        options.followRedirects !== false
      ) {
        current = new URL(location, url).href;
        continue;
      }
      const flat: Record<string, string> = {};
      for (const [key, value] of response.headers)
        flat[key.toLowerCase()] = value;
      return {
        status: response.status,
        headers: flat,
        body: response.body,
        url: url.href,
      };
    }
    throw new Error("リダイレクトが多すぎます");
  }

  // ── Cookie ──

  private storeCookies(
    actor: Actor,
    url: URL,
    response: HttpResponse,
  ): string[] {
    const warnings: string[] = [];
    const jar = this.actors[actor].jar;
    for (const header of getHeaders(response, "set-cookie")) {
      const parts = header.split(";").map((p) => p.trim());
      const eq = parts[0].indexOf("=");
      if (eq <= 0) {
        warnings.push(`Set-Cookieを読めません: ${header}`);
        continue;
      }
      const cookie: Cookie = {
        name: parts[0].slice(0, eq),
        value: parts[0].slice(eq + 1),
        domain: url.hostname,
        hostOnly: true,
        path: "/",
        httpOnly: false,
        secure: false,
      };
      let remove = false;
      let hasDomain = false;
      for (const attribute of parts.slice(1)) {
        const [rawKey, ...rest] = attribute.split("=");
        const key = rawKey.toLowerCase();
        const value = rest.join("=");
        if (key === "httponly") cookie.httpOnly = true;
        else if (key === "secure") cookie.secure = true;
        else if (key === "path" && value.startsWith("/")) cookie.path = value;
        else if (key === "samesite") {
          const v = value.toLowerCase();
          cookie.sameSite =
            v === "strict" ? "Strict" : v === "none" ? "None" : "Lax";
        } else if (key === "max-age") {
          const seconds = Number(value);
          if (seconds <= 0) remove = true;
          else cookie.expiresAt = this.clock + seconds * 1000;
        } else if (key === "expires") {
          const time = Date.parse(value);
          if (!Number.isNaN(time)) {
            if (time <= this.clock) remove = true;
            else cookie.expiresAt = time;
          }
        } else if (key === "domain" && value) {
          hasDomain = true;
          cookie.domain = value.replace(/^\./, "").toLowerCase();
          cookie.hostOnly = false;
        }
      }
      const reject = (reason: string) => {
        warnings.push(`Cookie「${cookie.name}」を保存しなかった: ${reason}`);
      };
      if (cookie.secure && url.protocol !== "https:") {
        reject("Secure属性の付いたCookieはHTTPSの応答でしか設定できない");
        continue;
      }
      if (cookie.sameSite === "None" && !cookie.secure) {
        reject("SameSite=NoneにはSecure属性が必要");
        continue;
      }
      if (cookie.name.startsWith("__Secure-") && !cookie.secure) {
        reject("__Secure-で始まる名前にはSecure属性が必要");
        continue;
      }
      if (
        cookie.name.startsWith("__Host-") &&
        (!cookie.secure || hasDomain || cookie.path !== "/")
      ) {
        reject(
          "__Host-で始まる名前にはSecure属性とPath=/が必要で、Domain属性は付けられない",
        );
        continue;
      }
      if (
        hasDomain &&
        (!cookie.domain.includes(".") ||
          !(
            url.hostname === cookie.domain ||
            url.hostname.endsWith(`.${cookie.domain}`)
          ))
      ) {
        reject(
          `Domain=${cookie.domain} は応答したホスト ${url.hostname} と合わない`,
        );
        continue;
      }
      const index = jar.findIndex(
        (c) =>
          c.name === cookie.name &&
          c.domain === cookie.domain &&
          c.path === cookie.path,
      );
      if (index >= 0) jar.splice(index, 1);
      if (!remove) jar.push(cookie);
    }
    return warnings;
  }

  private cookieMatches(cookie: Cookie, url: URL): boolean {
    const hostOk = cookie.hostOnly
      ? url.hostname === cookie.domain
      : url.hostname === cookie.domain ||
        url.hostname.endsWith(`.${cookie.domain}`);
    if (!hostOk) return false;
    const path = url.pathname;
    return (
      cookie.path === "/" ||
      path === cookie.path ||
      path.startsWith(`${cookie.path}/`)
    );
  }

  private selectCookies(
    actor: Actor,
    url: URL,
    info: {
      crossSite: boolean;
      kind: RequestKind;
      method: string;
      credentialsBlocked: boolean;
    },
  ): { header: string; decisions: CookieDecision[] } {
    const state = this.actors[actor];
    state.jar = state.jar.filter(
      (c) => c.expiresAt === undefined || c.expiresAt > this.clock,
    );
    const decisions: CookieDecision[] = [];
    const pairs: string[] = [];
    for (const cookie of state.jar) {
      if (!this.cookieMatches(cookie, url)) continue;
      let reason = "";
      if (info.credentialsBlocked) {
        reason =
          "fetchの既定（credentials: same-origin）では、別オリジンへの通信にCookieを付けない";
      } else if (cookie.secure && url.protocol !== "https:") {
        reason = "Secure属性のCookieはHTTPには付かない";
      } else if (info.crossSite) {
        const effective = cookie.sameSite ?? this.defaultSameSite;
        const suffix =
          cookie.sameSite === undefined
            ? `（属性なし。このブラウザは${effective}として扱う）`
            : "";
        if (effective === "Strict") {
          reason = `SameSite=Strict${suffix}: 別のサイトを起点とする通信には付かない`;
        } else if (
          effective === "Lax" &&
          !(
            info.kind === "navigate" &&
            (info.method === "GET" || info.method === "HEAD")
          )
        ) {
          reason = `SameSite=Lax${suffix}: 別のサイトを起点とする場合、トップレベルのGET遷移以外には付かない`;
        }
      }
      decisions.push({ name: cookie.name, sent: reason === "", reason });
      if (reason === "") pairs.push(`${cookie.name}=${cookie.value}`);
    }
    return { header: pairs.join("; "), decisions };
  }

  private referer(
    initiator: string | null,
    target: URL,
    policy: string,
  ): string | undefined {
    if (!initiator || initiator.startsWith("about:")) return undefined;
    const from = new URL(initiator);
    const full = from.origin + from.pathname + from.search;
    const originOnly = `${from.origin}/`;
    const sameOrigin = from.origin === target.origin;
    const downgrade = from.protocol === "https:" && target.protocol === "http:";
    switch (policy.toLowerCase()) {
      case "no-referrer":
        return undefined;
      case "unsafe-url":
        return full;
      case "origin":
        return originOnly;
      case "same-origin":
        return sameOrigin ? full : undefined;
      case "strict-origin":
        return downgrade ? undefined : originOnly;
      case "origin-when-cross-origin":
        return sameOrigin ? full : originOnly;
      case "no-referrer-when-downgrade":
        return downgrade ? undefined : full;
      default:
        if (downgrade) return undefined;
        return sameOrigin ? full : originOnly;
    }
  }

  // ── ブラウザ側 ──

  private send(
    actor: Actor,
    kind: RequestKind,
    initiator: string | null,
    method: string,
    url: URL,
    headers: Record<string, string>,
    body: string,
    options: {
      credentialsBlocked: boolean;
      referrerPolicy?: string;
      dest: string;
    },
  ): NetworkEntry {
    const crossSite =
      initiator !== null &&
      !initiator.startsWith("about:") &&
      siteOf(initiator) !== siteOf(url.href);
    const selected = this.selectCookies(actor, url, {
      crossSite,
      kind,
      method,
      credentialsBlocked: options.credentialsBlocked,
    });
    const all: Record<string, string> = {
      "user-agent": USER_AGENT,
      ...headers,
    };
    if (selected.header) all.cookie = selected.header;
    const hasInitiator = initiator !== null && !initiator.startsWith("about:");
    const initiatorOrigin = hasInitiator ? originOf(initiator as string) : null;
    const referer = this.referer(
      initiator,
      url,
      options.referrerPolicy ?? this.defaultReferrerPolicy,
    );
    if (referer) all.referer = referer;
    if (
      initiatorOrigin &&
      ((method !== "GET" && method !== "HEAD") ||
        (kind === "fetch" && initiatorOrigin !== url.origin))
    ) {
      all.origin = initiatorOrigin;
    }
    all["sec-fetch-site"] = !hasInitiator
      ? "none"
      : initiatorOrigin === url.origin
        ? "same-origin"
        : crossSite
          ? "cross-site"
          : "same-site";
    all["sec-fetch-mode"] =
      kind === "navigate" || kind === "frame"
        ? "navigate"
        : kind === "fetch"
          ? "cors"
          : "no-cors";
    all["sec-fetch-dest"] = options.dest;

    const request: HttpRequest = { method, url: url.href, headers: all, body };
    this.clock += 1000;
    const { response, trace } = this.dispatch(request, {
      from: actor,
      ip: ACTOR_IP[actor],
    });
    const cookieWarnings =
      response.status === 0 ? [] : this.storeCookies(actor, url, response);
    const entry: NetworkEntry = {
      id: this.nextEntryId++,
      actor,
      kind,
      initiator,
      request,
      response,
      trace,
      cookies: selected.decisions,
      cookieWarnings,
      time: this.clock,
    };
    this.network.push(entry);
    if (this.network.length > 300) this.network.shift();
    return entry;
  }

  browserRequest(actor: Actor, init: BrowserRequestInit): BrowserResult {
    const kind = init.kind ?? "navigate";
    const initiator = init.initiator ?? null;
    let method = (init.method ?? "GET").toUpperCase();
    const headers: Record<string, string> = {};
    for (const [key, value] of Object.entries(init.headers ?? {})) {
      headers[key.toLowerCase()] = String(value);
    }
    let body = "";
    if (typeof init.body === "string") {
      body = init.body;
    } else if (init.body) {
      body = new URLSearchParams(init.body).toString();
      if (!headers["content-type"]) {
        headers["content-type"] = "application/x-www-form-urlencoded";
      }
    }
    if (body && !headers["content-type"])
      headers["content-type"] = "text/plain;charset=UTF-8";
    const dest =
      init.dest ??
      (kind === "navigate"
        ? "document"
        : kind === "frame"
          ? "iframe"
          : "empty");

    let url: URL;
    try {
      url = new URL(
        init.url,
        initiator && !initiator.startsWith("about:") ? initiator : undefined,
      );
    } catch {
      const response: HttpResponse = {
        status: 0,
        headers: [],
        body: `URLとして読めません: ${init.url}`,
      };
      return { entries: [], url: init.url, response };
    }

    const entries: NetworkEntry[] = [];
    const crossOrigin =
      kind === "fetch" &&
      initiator !== null &&
      originOf(initiator) !== url.origin;
    const credentials = init.credentials ?? "same-origin";
    const credentialsBlocked =
      kind === "fetch" &&
      (credentials === "omit" ||
        (credentials === "same-origin" && crossOrigin));
    const pageOrigin = initiator ? originOf(initiator) : null;

    const allowOrigin = (response: HttpResponse): boolean => {
      const value = getHeader(response, "access-control-allow-origin");
      if (!value) return false;
      if (credentials === "include") {
        return (
          value === pageOrigin &&
          getHeader(response, "access-control-allow-credentials") === "true"
        );
      }
      return value === "*" || value === pageOrigin;
    };

    // プリフライト。単純リクエストの条件から外れる別オリジンのfetchは、本体の前にOPTIONSで許可を確かめる
    if (crossOrigin) {
      const contentType = (headers["content-type"] ?? "")
        .split(";")[0]
        .trim()
        .toLowerCase();
      const simpleType =
        contentType === "" ||
        contentType === "application/x-www-form-urlencoded" ||
        contentType === "multipart/form-data" ||
        contentType === "text/plain";
      const customHeaders = Object.keys(headers).filter(
        (h) =>
          ![
            "accept",
            "accept-language",
            "content-language",
            "content-type",
          ].includes(h),
      );
      const simple =
        ["GET", "HEAD", "POST"].includes(method) &&
        simpleType &&
        customHeaders.length === 0;
      if (!simple) {
        const requested = [
          ...customHeaders,
          ...(simpleType ? [] : ["content-type"]),
        ];
        const preflight = this.send(
          actor,
          "fetch",
          initiator,
          "OPTIONS",
          url,
          {
            "access-control-request-method": method,
            ...(requested.length > 0
              ? { "access-control-request-headers": requested.join(", ") }
              : {}),
          },
          "",
          {
            credentialsBlocked: true,
            referrerPolicy: init.referrerPolicy,
            dest: "empty",
          },
        );
        entries.push(preflight);
        const allowedMethods = (
          getHeader(preflight.response, "access-control-allow-methods") ?? ""
        )
          .split(",")
          .map((m) => m.trim().toUpperCase());
        const allowedHeaders = (
          getHeader(preflight.response, "access-control-allow-headers") ?? ""
        )
          .split(",")
          .map((h) => h.trim().toLowerCase());
        const ok =
          preflight.response.status >= 200 &&
          preflight.response.status < 300 &&
          allowOrigin(preflight.response) &&
          (["GET", "HEAD", "POST"].includes(method) ||
            allowedMethods.includes(method)) &&
          requested.every(
            (h) => allowedHeaders.includes(h) || allowedHeaders.includes("*"),
          );
        if (!ok) {
          preflight.note =
            "プリフライト（事前確認のOPTIONS）が許可されなかったので、本体のリクエストは送られていない";
          return {
            entries,
            url: url.href,
            response: { status: 0, headers: [], body: "" },
            corsError: "CORSのプリフライトが通らず、リクエストは送られなかった",
          };
        }
        preflight.note =
          "プリフライト（事前確認のOPTIONS）。許可されたので本体を送る";
      }
    }

    let last: NetworkEntry | null = null;
    let tooManyRedirects = false;
    for (let hop = 0; ; hop++) {
      last = this.send(actor, kind, initiator, method, url, headers, body, {
        credentialsBlocked,
        referrerPolicy: init.referrerPolicy,
        dest,
      });
      entries.push(last);
      const location = getHeader(last.response, "location");
      if (!REDIRECT_STATUS.includes(last.response.status) || !location) break;
      let next: URL;
      try {
        next = new URL(location, url);
      } catch {
        break;
      }
      // 上限に達したら、まだ取得していない転送先へは進まずに失敗とする
      if (hop >= 9) {
        tooManyRedirects = true;
        break;
      }
      if (![307, 308].includes(last.response.status)) {
        method = "GET";
        body = "";
        delete headers["content-type"];
      }
      url = next;
    }
    const final = last as NetworkEntry;
    if (tooManyRedirects) {
      final.note = "リダイレクトが多すぎるため、ブラウザが遷移を止めた";
      return {
        entries,
        url: url.href,
        response: { status: 0, headers: [], body: "" },
      };
    }
    if (kind === "navigate" && final.response.status !== 0) {
      this.actors[actor].url = url.href;
    }
    const result: BrowserResult = {
      entries,
      url: url.href,
      response: final.response,
    };
    if (
      crossOrigin &&
      final.response.status !== 0 &&
      !allowOrigin(final.response)
    ) {
      final.note =
        "リクエストはサーバーに届いて処理された。ただしAccess-Control-Allow-Originがないので、ページのスクリプトは応答を読めない";
      result.corsError =
        "CORS: リクエストは送られたが、応答を読む許可（Access-Control-Allow-Origin）がない";
    }
    return result;
  }

  /** document.cookieで見えるCookie（HttpOnlyでないもの） */
  documentCookie(actor: Actor, pageUrl: string): string {
    const url = new URL(pageUrl);
    return this.actors[actor].jar
      .filter(
        (c) =>
          !c.httpOnly &&
          this.cookieMatches(c, url) &&
          (!c.secure || url.protocol === "https:") &&
          (c.expiresAt === undefined || c.expiresAt > this.clock),
      )
      .map((c) => `${c.name}=${c.value}`)
      .join("; ");
  }

  /** document.cookie = '...' の代入。スクリプトからHttpOnlyのCookieは作れない */
  setDocumentCookie(actor: Actor, pageUrl: string, text: string): void {
    const cleaned = text
      .split(";")
      .filter((part) => part.trim().toLowerCase() !== "httponly")
      .join(";");
    this.storeCookies(actor, new URL(pageUrl), {
      status: 200,
      headers: [["Set-Cookie", cleaned]],
      body: "",
    });
  }

  setCookie(actor: Actor, cookie: Cookie): void {
    const jar = this.actors[actor].jar;
    const index = jar.findIndex(
      (c) =>
        c.name === cookie.name &&
        c.domain === cookie.domain &&
        c.path === cookie.path,
    );
    if (index >= 0) jar.splice(index, 1);
    jar.push({ ...cookie });
  }

  deleteCookie(actor: Actor, name: string, domain: string): void {
    const state = this.actors[actor];
    state.jar = state.jar.filter(
      (c) => !(c.name === name && c.domain === domain),
    );
  }

  clearCookies(actor: Actor): void {
    this.actors[actor].jar = [];
  }

  setStorage(
    actor: Actor,
    origin: string,
    key: string,
    value: string | null,
  ): void {
    const storage = this.actors[actor].storage;
    storage[origin] ??= {};
    if (value === null) delete storage[origin][key];
    else storage[origin][key] = value;
  }

  getStorage(actor: Actor, origin: string): Record<string, string> {
    return { ...(this.actors[actor].storage[origin] ?? {}) };
  }

  /** ブラウザを介さない生のリクエスト（curlに相当）。攻撃者の端末から出る */
  raw(request: Partial<HttpRequest> & { url: string }): HttpResponse {
    const headers: Record<string, string> = { "user-agent": "curl/8.5.0" };
    for (const [key, value] of Object.entries(request.headers ?? {})) {
      headers[key.toLowerCase()] = String(value);
    }
    const method = (request.method ?? "GET").toUpperCase();
    this.clock += 1000;
    const full: HttpRequest = {
      method,
      url: request.url,
      headers,
      body: request.body ?? "",
    };
    const { response, trace } = this.dispatch(full, {
      from: "script",
      ip: ACTOR_IP.attacker,
    });
    this.network.push({
      id: this.nextEntryId++,
      actor: "script",
      kind: "script",
      initiator: null,
      request: full,
      response,
      trace,
      cookies: [],
      cookieWarnings: [],
      time: this.clock,
    });
    if (this.network.length > 300) this.network.shift();
    return response;
  }

  /** 攻撃者が手元で動かすスクリプト。send()で標的にリクエストを送れる */
  runScript(code: string): ScriptRunResult {
    const output: string[] = [];
    const started = this.clock;
    let requests = 0;
    const print = (...args: unknown[]) => {
      if (output.length < 500) {
        output.push(
          args
            .map((a) => (typeof a === "string" ? a : JSON.stringify(a)))
            .join(" "),
        );
      }
    };
    const send = (init: {
      method?: string;
      url: string;
      headers?: Record<string, string>;
      body?: string | Record<string, unknown>;
    }) => {
      if (++requests > MAX_SCRIPT_REQUESTS) {
        throw new Error(
          `1回の実行で送れるのは${MAX_SCRIPT_REQUESTS}件までです`,
        );
      }
      const headers: Record<string, string> = {
        "user-agent": "attack-script/1.0",
      };
      for (const [key, value] of Object.entries(init.headers ?? {})) {
        headers[key.toLowerCase()] = String(value);
      }
      let body = "";
      if (typeof init.body === "string") body = init.body;
      else if (init.body) {
        if ((headers["content-type"] ?? "").includes("json"))
          body = JSON.stringify(init.body);
        else {
          body = new URLSearchParams(
            Object.entries(init.body).map(([k, v]) => [k, String(v)]),
          ).toString();
          headers["content-type"] = "application/x-www-form-urlencoded";
        }
      }
      const request: HttpRequest = {
        method: (init.method ?? (body ? "POST" : "GET")).toUpperCase(),
        url: init.url,
        headers,
        body,
      };
      this.clock += 50;
      const { response, trace } = this.dispatch(request, {
        from: "script",
        ip: ACTOR_IP.attacker,
      });
      // 大量に送るので、通信の記録には最初の数件と最後の1件だけを残す
      if (requests <= 20) {
        this.network.push({
          id: this.nextEntryId++,
          actor: "script",
          kind: "script",
          initiator: null,
          request,
          response,
          trace,
          cookies: [],
          cookieWarnings: [],
          time: this.clock,
        });
      }
      const flat: Record<string, string> = {};
      const setCookies: string[] = [];
      for (const [key, value] of response.headers) {
        if (key.toLowerCase() === "set-cookie") setCookies.push(value);
        else flat[key.toLowerCase()] = value;
      }
      return {
        status: response.status,
        headers: flat,
        cookies: setCookies,
        body: response.body,
        json: () => JSON.parse(response.body),
      };
    };
    const api: Record<string, unknown> = {
      send,
      print,
      wait: (ms: number) => {
        this.clock += Math.max(0, Number(ms) || 0);
      },
      sha256: (text: string) => sha256Hex(String(text)),
      hmac: (key: string, text: string) =>
        hmacSha256Hex(String(key), String(text)),
      jwt: { sign: jwtSign, decode: jwtDecode, verify: jwtVerify },
      base64url: { encode: base64UrlEncode, decode: base64UrlDecode },
    };
    let error: string | undefined;
    try {
      const names = Object.keys(api);
      const run = new Function(
        ...names,
        ...SHADOWED_GLOBALS,
        `"use strict";\n${code}`,
      );
      run(...names.map((name) => api[name]));
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
    return { output, error, requests, elapsed: this.clock - started };
  }

  snapshot(): LabState {
    const sites: Record<string, SiteState> = {};
    let compileError: string | undefined;
    for (const site of this.sites) {
      sites[site.def.origin] = site.snapshot();
      if (site.compileError) compileError = site.compileError;
    }
    const actor = (name: Actor) => ({
      url: this.actors[name].url,
      cookies: this.actors[name].jar.map((c) => ({ ...c })),
      storage: JSON.parse(JSON.stringify(this.actors[name].storage)),
    });
    return {
      sites,
      actors: { attacker: actor("attacker"), victim: actor("victim") },
      attackerLog: this.attackerLog.map((entry) => ({ ...entry })),
      network: [...this.network],
      events: [],
      clock: this.clock,
      compileError,
    };
  }
}
