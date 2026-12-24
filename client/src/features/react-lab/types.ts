import type { CompiledModule, Problem } from "@/features/nextjs/core/types";

/** 実践アプリの練習枠（ブラウザの中で動くReactの小さなプロジェクト）の型 */

export type Files = Readonly<Record<string, string>>;

export interface ApiRequest {
  method: string;
  url: string;
  /** 送ったJSON。無ければundefined */
  body: unknown;
  /** 画面を開いてから、このAPIに届いた何回目の通信か（1から） */
  count: number;
}

export interface ApiReply {
  status?: number;
  json?: unknown;
  /** 返事が届かない（通信が切れている） */
  offline?: boolean;
}

/** APIの様子。学習者がボタンで切り替える */
export interface ApiMode {
  id: string;
  label: string;
  reply: (request: ApiRequest) => ApiReply;
}

export interface LabApi {
  /** この文字で始まるURLへの通信を受け持つ */
  url: string;
  label: string;
  /** 返事までの時間（ミリ秒） */
  delay: number;
  modes: readonly ApiMode[];
}

export type Step =
  | { go: string }
  | { click: string }
  | { fill: string; value: string }
  | { reload: true }
  | { back: true }
  | { forward: true }
  | { edit: Record<string, string> }
  | { mode: string; api: string }
  | { wait: number };

export interface LabMission {
  id: string;
  /** 何をすると何が起きるか。`で囲んだところはコードの見た目になる */
  text: string;
  /** 達成したあとに見せる1文 */
  note?: string;
  done: (state: ReactLabState) => boolean;
  /** 答えのコードを動かしたあとに行う操作。テストが使う */
  steps: readonly Step[];
  /** はじめのコードのまま達成する。テストが使う */
  onStart?: true;
}

export interface ReactSample {
  id: string;
  title: string;
  lead: string;
  /** src/main.tsxから動き始める */
  files: Record<string, string>;
  /** はじめに開くファイル */
  open: string;
  url?: string;
  /** URL欄を出さない（1画面だけのアプリ） */
  singlePage?: boolean;
  /** 画面の欄を高くする（1画面に収まらないページ） */
  isTall?: boolean;
  apis?: readonly LabApi[];
  missions: readonly LabMission[];
  answer: Record<string, string>;
  /** 書き換えた内容を、同じ名前の枠どうしで引き継ぐファイル */
  shared?: readonly string[];
  /** 本物との違い。1文 */
  note?: string;
}

export type VisitVia = "document" | "link" | "back";

export interface Visit {
  url: string;
  /** document: 画面を読み込み直した / link: 読み込み直さずに切り替えた / back: 戻る・進む */
  via: VisitVia;
}

export interface SentRequest {
  id: string;
  method: string;
  url: string;
  body: unknown;
  /** 返事が届くまではundefined */
  status?: number | "offline";
  ms: number;
}

export interface ReactLabState {
  /** いま動かしているファイル */
  files: Files;
  loading: boolean;
  url: string;
  canGoBack: boolean;
  canGoForward: boolean;
  /** 画面に見えている文字 */
  text: string;
  html: string;
  /** 画面を開いてから、これまでに見えていた文字の移り変わり */
  seen: readonly string[];
  /** はじめに戻すまでに開いた画面 */
  visits: readonly Visit[];
  /** 最後に移動する直前に見えていた文字 */
  before: string;
  /** 画面を開いてから押した物の文字 */
  clicks: readonly string[];
  /** 画面を開いてから起きた通信 */
  requests: readonly SentRequest[];
  /** APIごとの、いまの様子 */
  modes: Readonly<Record<string, string>>;
  problems: readonly Problem[];
  /** 押された、外のサイトへのリンク */
  outside: string | null;
}

/** 画面のiframeに渡す、1回ぶんの準備 */
export interface PageConfig {
  modules: CompiledModule[];
  entries: string[];
  index: number;
  baseCss: string;
  tailwindCss: string;
}
