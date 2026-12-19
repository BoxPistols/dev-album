// 演習（ラボ）の型定義。
// 模擬の世界（World）はWeb Workerの中で動き、画面はLabClient越しに操作する。
// 単体テストでは同じWorldを直接呼ぶ。

import type { ShellCommand } from "./miniShell";
import type { SqlAnalysis, SqlRow, SqlTable, SqlValue } from "./miniSql";

export type Actor = "attacker" | "victim";

export interface HttpRequest {
  method: string;
  /** 絶対URL */
  url: string;
  /** ヘッダ名は小文字 */
  headers: Record<string, string>;
  body: string;
}

export interface HttpResponse {
  /** 0は「接続できなかった」を表す */
  status: number;
  /** Set-Cookieのように同名が複数ありうるので配列で持つ */
  headers: [string, string][];
  body: string;
}

// ── サーバーの中で起きたこと（画面の「サーバーの中」に出す） ──

export type TraceEvent =
  | {
      kind: "sql";
      sql: string;
      params: SqlValue[];
      analysis: SqlAnalysis;
      columns?: string[];
      /** 記録するのは先頭50行まで */
      rows?: SqlRow[];
      /** 切り詰める前の返却行数 */
      rowCount?: number;
      changes?: number;
      error?: string;
    }
  | {
      kind: "exec";
      mode: "shell" | "execFile";
      command: string;
      commands: ShellCommand[];
      stdout: string;
      stderr: string;
      code: number;
    }
  | {
      kind: "fs";
      op: "read" | "write" | "list" | "unlink";
      requested: string;
      resolved: string;
      ok: boolean;
      error?: string;
    }
  | {
      kind: "http";
      url: string;
      host: string;
      ip: string | null;
      internal: boolean;
      status?: number;
      error?: string;
    }
  | {
      kind: "session";
      action: "create" | "load" | "regenerate" | "destroy";
      id: string;
    }
  | { kind: "log"; message: string }
  | { kind: "error"; message: string };

// ── Cookie ──

export type SameSite = "Strict" | "Lax" | "None";

export interface Cookie {
  name: string;
  value: string;
  /** Cookieを設定したホスト */
  domain: string;
  /** Domain属性がなく、設定したホストだけに送られる */
  hostOnly: boolean;
  path: string;
  httpOnly: boolean;
  secure: boolean;
  /** 属性の指定がなければundefined。送信時は世界の既定値で扱う */
  sameSite?: SameSite;
  /** 仮想時刻（ミリ秒）。指定がなければセッションCookie */
  expiresAt?: number;
}

export interface CookieDecision {
  name: string;
  sent: boolean;
  /** 送らなかった理由。送った場合は空 */
  reason: string;
}

// ── 通信の記録（画面の「通信」に出す） ──

export type RequestKind =
  "navigate" | "frame" | "subresource" | "fetch" | "script" | "server";

export interface NetworkEntry {
  id: number;
  actor: Actor | "server" | "script";
  kind: RequestKind;
  /** この通信を起こした文書のURL。アドレスバーへの直接入力ならnull */
  initiator: string | null;
  request: HttpRequest;
  response: HttpResponse;
  trace: TraceEvent[];
  cookies: CookieDecision[];
  /** 受け取ったSet-Cookieのうち、保存しなかったものと理由 */
  cookieWarnings: string[];
  /** CORSで応答を読めなかった、プリフライトで止まった、などの注記 */
  note?: string;
  time: number;
}

export interface BrowserRequestInit {
  method?: string;
  url: string;
  /** フォームの値。オブジェクトならapplication/x-www-form-urlencodedで送る */
  body?: string | Record<string, string>;
  headers?: Record<string, string>;
  kind?: RequestKind;
  /** 通信を起こした文書のURL。nullはアドレスバーへの入力やブックマーク */
  initiator?: string | null;
  /** fetchのcredentials。既定はsame-origin */
  credentials?: "include" | "same-origin" | "omit";
  /** Sec-Fetch-Destに入れる値 */
  dest?: "document" | "iframe" | "image" | "script" | "style" | "empty";
  /** 起点の文書のReferrer-Policy */
  referrerPolicy?: string;
}

export interface BrowserResult {
  /** リダイレクトを含む、発生した通信すべて */
  entries: NetworkEntry[];
  /** リダイレクトをたどった後のURL */
  url: string;
  response: HttpResponse;
  /** fetchで、スクリプトが応答を読めない場合の理由 */
  corsError?: string;
}

// ── 世界の状態（達成判定とテストが読む） ──

export interface SiteState {
  db: Record<string, SqlTable>;
  files: Record<string, string>;
  sessions: Record<string, Record<string, unknown>>;
  /** サーバーがセッションIDを読み書きするCookieの名前（app.sessionのname） */
  sessionCookieName: string;
  /** ハンドラが自由に使える入れ物（store）の中身 */
  store: Record<string, unknown>;
  logs: string[];
  accessLog: AccessLogLine[];
}

export interface AccessLogLine {
  time: number;
  ip: string;
  method: string;
  path: string;
  status: number;
  userAgent: string;
}

export interface AttackerLogEntry {
  time: number;
  /** 通信を起こした役（被害者のブラウザか、標的のサーバーか） */
  from: Actor | "server" | "script";
  method: string;
  url: string;
  query: Record<string, string>;
  headers: Record<string, string>;
  body: string;
}

/** ページの描画中に起きたこと。実ブラウザで描画したときだけ記録される */
export type LabEvent =
  | { type: "alert"; actor: Actor; url: string; message: string }
  | {
      type: "console";
      actor: Actor;
      url: string;
      level: "log" | "error";
      message: string;
    }
  | {
      type: "blocked";
      actor: Actor;
      url: string;
      by: "csp" | "frame" | "nosniff";
      detail: string;
    }
  | { type: "script"; actor: Actor; url: string; detail: string };

export interface ActorState {
  url: string;
  cookies: Cookie[];
  /** オリジンごとのlocalStorage */
  storage: Record<string, Record<string, string>>;
}

export interface LabState {
  sites: Record<string, SiteState>;
  actors: Record<Actor, ActorState>;
  attackerLog: AttackerLogEntry[];
  /** 発生した通信（新しいものが後ろ）。応答の中身を見て達成を判定する場合に使う */
  network: NetworkEntry[];
  events: LabEvent[];
  /** 仮想時刻（ミリ秒） */
  clock: number;
  /** ハンドラのコードが構文エラーなどで読み込めなかった場合のメッセージ */
  compileError?: string;
}

// ── シナリオ ──

export interface SiteDef {
  /** 例: https://shop.example */
  origin: string;
  ip: string;
  label: string;
  /** 内部ネットワークのサイト。ブラウザからは届かず、サーバーからだけ届く */
  internal?: boolean;
  /** 攻撃者が持つサイト。届いたリクエストはすべて受信ログに残る */
  attacker?: boolean;
  /** サーバーのコード（固定の部分）。学習者には参考として見せる */
  code: string;
  db?: Record<string, SqlRow[]>;
  files?: Record<string, string>;
  env?: Record<string, string>;
}

export interface TrapPage {
  /** 攻撃者のサイトでのパス。例: / */
  path: string;
  label: string;
  initial: string;
}

/** 演習の操作をまとめた窓口。達成判定の準備・被害者の行動・テストが使う */
export interface LabDriver {
  /**
   * 模擬ブラウザとして遷移する。Cookieとリダイレクトは処理するが、
   * ページ内のスクリプトは実行しない（表示専用）。
   */
  navigate(
    actor: Actor,
    init: BrowserRequestInit | string,
  ): Promise<BrowserResult>;
  /** ページを描画してスクリプトを動かし、落ち着くまで待つ。ブラウザ上でだけ使える */
  visit(actor: Actor, url: string): Promise<BrowserResult>;
  /** ブラウザを介さない生のリクエスト（curlに相当）。Cookieは付かない */
  raw(request: Partial<HttpRequest> & { url: string }): Promise<HttpResponse>;
  state(): Promise<LabState>;
  setTrapPage(path: string, html: string): Promise<void>;
  setCookie(actor: Actor, cookie: Cookie): Promise<void>;
  clearCookies(actor: Actor): Promise<void>;
  /** 仮想時刻を進める */
  advance(ms: number): Promise<void>;
  /** 実ブラウザで描画できるか。falseならvisitは使えない */
  readonly canRender: boolean;
}

export interface Mission {
  id: string;
  /** 「〜する」の形で、何を達成するか */
  title: string;
  /** 補足。達成の条件を具体的に書く */
  detail?: string;
  phase: "attack" | "defend";
  /** 段階的な手がかり。上から順に開ける */
  hints?: string[];
  /** 攻撃のミッションの達成判定。防御のミッションはテストがすべて通れば達成 */
  check?: (state: LabState) => boolean;
}

export interface VictimAction {
  id: string;
  label: string;
  /** 何が起きるかの説明 */
  detail?: string;
  /** 被害者の行動に、学習者が用意したもの（リンクのURL、罠ページのHTMLなど）を渡す場合の入力欄 */
  input?: {
    label: string;
    initial: string;
    multiline?: boolean;
  };
  run: (lab: LabDriver, input: string) => Promise<void>;
}

/** 教材が示す入力例。画面ではボタンとして並び、押すと指定した入力欄に値が入る */
export interface InputExample {
  label: string;
  /** 値を入れるフォームの項目名（inputのname） */
  field: string;
  value: string;
  /** 何を確かめる入力か */
  note: string;
}

export interface LabTestResult {
  pass: boolean;
  /** 何を送り、何が返ったか。失敗の理由を学習者が読める形で */
  detail: string;
}

export interface LabTest {
  id: string;
  label: string;
  /** attackは「攻撃が止まること」、legitは「正規の使い方が壊れていないこと」 */
  kind: "attack" | "legit";
  /** ページ内のスクリプトを実際に動かす必要があるテスト。単体テストでは飛ばす */
  needsBrowser?: boolean;
  /**
   * 脆弱なコードの時点ですでに通らない正規のテスト。
   * 同じ欠陥が正規の利用も壊している場合に付ける（' を含む名前でエラーになる、など）
   */
  failsWhenVulnerable?: boolean;
  run: (lab: LabDriver) => Promise<LabTestResult>;
}

export interface Scenario {
  id: string;
  title: string;
  /** 演習の舞台の説明（1〜2文） */
  summary: string;
  sites: SiteDef[];
  /** 学習者が直す対象のサイト（origin） */
  target: string;
  /** 学習者が直すコード。targetのcodeの後ろに連結して実行する */
  vulnerableCode: string;
  /** 模範解答。vulnerableCodeの代わりに入れるとテストがすべて通る */
  solutionCode: string;
  /** 模範解答の要点（どこをなぜ変えたか） */
  solutionNotes: string[];
  actors: Actor[];
  startUrl: Partial<Record<Actor, string>>;
  /** SameSite属性のないCookieの扱い。既定はLax */
  defaultSameSite?: SameSite;
  /** Referrer-Policyの指定がない文書の扱い。既定はstrict-origin-when-cross-origin */
  defaultReferrerPolicy?: string;
  /** 追加のDNSレコード（ホスト名→IP）。攻撃者が自分のドメインを内部IPに向ける場合など */
  dns?: Record<string, string>;
  trapPages?: TrapPage[];
  /** 世界を作り直すたびに実行する準備（被害者をログインさせておく、など） */
  setup?: (lab: LabDriver) => Promise<void>;
  missions: Mission[];
  victimActions?: VictimAction[];
  tests: LabTest[];
  /** 教材が示す入力例 */
  examples?: InputExample[];
  /** 攻撃が成立することを機械で確かめる手順。単体テストが脆弱なコードに対して実行する */
  exploit?: (lab: LabDriver) => Promise<void>;
}

export interface ScriptRunResult {
  output: string[];
  error?: string;
  /** 送ったリクエストの数 */
  requests: number;
  /** 実行にかかった仮想時間（ミリ秒） */
  elapsed: number;
}
