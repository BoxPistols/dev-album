import type {
  BuildRow,
  CompiledModule,
  LabAsset,
  LogEntry,
  Problem,
  RequestVia,
  RunMode,
} from "../core/types";
import type { ImageConfig } from "../core/image";
import type { Params } from "../core/routes";

/** サーバーのまね（Worker）・画面（iframe）・ページのあいだで送り合う内容 */

export interface ProjectConfig {
  modules: CompiledModule[];
  mode: RunMode;
  assets: Record<string, LabAsset>;
}

export interface CookieChange {
  name: string;
  /** nullは消す */
  value: string | null;
}

/** FormDataはそのまま送れないので、名前と値の組にする */
export type WireBody = string | { entries: [string, FormDataEntryValue][] };

export interface ServerRequest {
  id: string;
  via: RequestVia;
  method: string;
  /** 道と?より後ろ */
  url: string;
  headers: Record<string, string>;
  cookies: Record<string, string>;
  body?: WireBody;
  /** ブラウザが今持っている区切りの目印。ここから先だけを作り直す */
  from?: string[];
  /** Server Actionの目印 */
  action?: string;
}

export type ToServer =
  | { type: "project"; config: ProjectConfig }
  | { type: "request"; request: ServerRequest }
  | { type: "abort"; id: string }
  | { type: "reply"; id: string; status: number; json: unknown }
  | { type: "failed"; id: string }
  | { type: "build"; id: number }
  | { type: "clock"; seconds: number }
  | { type: "ping"; id: number };

export interface ResponseHead {
  id: string;
  status: number;
  contentType: string;
  headers: Record<string, string>;
  cookies: CookieChange[];
  location?: string;
  /** はじめのHTMLを、not-foundかerrorで置き換えたとき */
  fallback?: Fallback;
}

export type FromServer =
  /** 渡したコードを読み始めた。このあと返事が無くなれば、止めたのはこのコード */
  | { type: "reading" }
  /** 設定のファイルを読み終えた。画面の側で要る分を知らせる */
  | { type: "configured"; images: ImageConfig; env: Record<string, string> }
  | { type: "head"; head: ResponseHead }
  | { type: "html"; id: string; text: string }
  | { type: "flight"; id: string; text: string }
  | { type: "end"; id: string }
  | { type: "log"; entry: Omit<LogEntry, "at"> }
  | { type: "logged"; id: number; patch: Partial<LogEntry> }
  | { type: "problem"; problem: Problem }
  | { type: "delivered"; id: string; files: string[] }
  | { type: "api"; id: string; method: string; url: string; body: unknown }
  | { type: "built"; id: number; rows: BuildRow[]; ok: boolean }
  | { type: "pong"; id: number }
  /** Reactのファイルを読み込めなかった。枠の外側が送る */
  | { type: "crashed" };

export interface PageRequest {
  id: string;
  via: RequestVia;
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: WireBody;
  from?: string[];
  action?: string;
}

export type FromPage =
  | { type: "ready" }
  | { type: "request"; request: PageRequest }
  /** 別の移動を始めたので、このリクエストの返事はもう待たない */
  | { type: "dropped"; id: string }
  | { type: "api"; id: string; method: string; url: string; body: unknown }
  /** ページを丸ごと読み込み直す */
  | { type: "load"; url: string; replace?: boolean }
  /** 画面を読み込み直さずにURLが変わった。restoredは、最後に読んだrestoreの番号 */
  | { type: "moved"; url: string; replace: boolean; entry: string; restored: number; status: number }
  | { type: "history"; delta: number }
  | { type: "status"; status: number }
  | { type: "hydrated" }
  | { type: "ran"; file: string }
  /** 画面を写した物。entryは、どの移動で出した画面か */
  | { type: "snapshot"; entry: string; html: string; text: string; title: string }
  | { type: "click"; text: string; hydrated: boolean }
  | { type: "problem"; problem: Problem }
  | { type: "console"; text: string }
  | { type: "crashed" };

export type ToPage =
  | { type: "head"; head: ResponseHead }
  | { type: "html"; id: string; text: string }
  | { type: "flight"; id: string; text: string }
  | { type: "end"; id: string }
  | { type: "reply"; id: string; status: number; json: unknown }
  /** APIかサーバーに届かなかったか、返事の途中で切れた。理由は、枠の外側が知らせる */
  | { type: "failed"; id: string }
  /** 模擬環境が足した見た目を替える */
  | { type: "look"; css: string }
  /** 戻る・進むで、同じ文書の中の別の画面へ移る。idは、文書ごとに1から付ける番号 */
  | { type: "restore"; id: number; entry: string; url: string };

/** はじめのHTMLを作るときに、受け止めた側で置き換えた場所 */
export interface Fallback {
  level: number;
  kind: "http" | "error";
  status: number;
  digest: string;
}

/** サーバーからブラウザへ届く、部品の木 */
export interface RoutePayload {
  /** URL */
  u: string;
  /** 動的な区切りの値 */
  p: Params;
  /** 状態コード */
  s: number;
  /** 何番目の区切りからか。それより前は、ブラウザが持っている物を使い続ける */
  from: number;
  segs: PayloadSegment[];
}

export interface PayloadSegment {
  /** 目印。同じなら、同じ画面として扱う */
  k: string;
  /** フォルダの名前 */
  n: string;
  node: React.ReactNode;
}

export interface ActionPayload {
  value: unknown;
  route?: RoutePayload;
}
