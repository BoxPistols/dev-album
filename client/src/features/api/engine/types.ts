import type { HttpRequest, HttpResponse, RequestDraft } from "./http";

/** 模擬サーバーの状態。どの演習も、サーバーの時計（1970年からの秒）を持つ */
export interface BaseState {
  now: number;
}

/** 1つのリクエストを処理した結果 */
export interface Reply<S extends BaseState> {
  response: HttpResponse;
  state: S;
  /** サーバーの中で何をしたか。画面に1文で出す */
  note: string;
}

export type Handler<S extends BaseState> = (
  request: HttpRequest,
  state: S,
) => Reply<S>;

export interface DataRow {
  /** 行を見分ける値。前後の状態を比べるときに使う */
  key: string;
  cells: string[];
}

/** サーバーが持っているデータの表 */
export interface DataTable {
  title: string;
  columns: string[];
  rows: DataRow[];
  /** 1行も無いときに出す文 */
  empty: string;
  /** いま並んでいるものだけを見せ、消えた行を残さない。画面の中身のように、入れ替わる表に使う */
  replaced?: boolean;
  /** 行が増えても下の部品が動かないように、はじめから高くしておく */
  tall?: boolean;
}

export interface Exchange<S extends BaseState> {
  kind: "exchange";
  id: number;
  request: HttpRequest;
  response: HttpResponse;
  note: string;
  before: S;
  after: S;
  /** 応答が途中で失われ、送った側に届かなかった */
  lost: boolean;
  /** どの例を読み込んで送ったか。例を使っていなければundefined */
  exampleId?: string;
}

/** リクエストのほかに、サーバーの側で起きたこと（時間が進む、ほかの人が登録するなど） */
export interface Happening<S extends BaseState> {
  kind: "event";
  id: number;
  eventId: string;
  note: string;
  before: S;
  after: S;
}

export type Entry<S extends BaseState> = Exchange<S> | Happening<S>;

export interface Example {
  id: string;
  label: string;
  draft: RequestDraft;
  /** 原因を当てる問い。壊れた要求の例に付ける */
  diagnosis?: { answer: string; why: string };
}

export interface Mission<S extends BaseState> {
  id: string;
  title: string;
  hint?: string;
  /** これまでのやり取り（古い順）から、達成したかを判定する */
  done: (entries: Entry<S>[]) => boolean;
}

/** 押すとサーバーの状態が変わるボタン */
export interface ServerEvent<S extends BaseState> {
  id: string;
  label: string;
  run: (state: S) => { state: S; note: string };
}

/** 押すと、書いているリクエストの一部を埋めるボタン */
export interface RequestTool<S extends BaseState> {
  id: string;
  label: string;
  /** 使えないときはnullを返す。そのときの理由はunavailableに書く */
  apply: (
    draft: RequestDraft,
    entries: Entry<S>[],
    state: S,
  ) => RequestDraft | null;
  unavailable: string;
}

/** レスポンスを受け取った画面の側のコード。動かした結果を並べて見せる */
export interface Reader {
  title: string;
  code: string;
  read: (response: HttpResponse) => { ok: boolean; text: string };
}

/** 集めたコードの一覧。出したことのあるステータスコードに印を付ける */
export interface Collection {
  label: string;
  items: { status: number; label: string }[];
}

/** 1つの演習。ApiConsoleは、この設定だけで中身が変わる */
export interface Lab<S extends BaseState> {
  id: string;
  title: string;
  /** 何をすると何が起きるか */
  hint: string;
  host: string;
  /** 本物のサーバーとの違い。1文ずつ */
  omits: string[];
  initial: S;
  handle: Handler<S>;
  tables: (state: S, entries: Entry<S>[]) => DataTable[];
  examples: Example[];
  missions: Mission<S>[];
  events?: ServerEvent<S>[];
  tools?: RequestTool<S>[];
  reader?: Reader;
  collection?: Collection;
  /** 「応答を途中で失わせる」を選べるようにする */
  canLose?: boolean;
  /** 「N回続けて送る」ボタンの回数 */
  repeat?: number;
  /** 例に付けた問いの選択肢 */
  causes?: string[];
  /** サーバーの中で何をしたかを伏せる。返事だけから原因を読む演習で使う */
  hideNote?: boolean;
  /** サーバーの時計を表示する */
  showClock?: boolean;
}

/** どの演習にも共通する、本物との違い */
export const COMMON_OMITS =
  "通信はこのページの中だけで完結し、外部には何も送りません。どのメッセージにも付くDateやContent-Lengthは省き、JSONの本文は読みやすいように改行しています。";
