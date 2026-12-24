/** Next.jsの模擬環境で使う型。見本の書き方はREADME.mdにある */

/** 画像などの素材。中身は大きさと色だけを決め、届いた幅を書いた絵を模擬環境が作る */
export interface LabAsset {
  width: number;
  height: number;
  /** 元のファイルの大きさ（KB） */
  kb: number;
  /** 絵の中に書く名前 */
  label: string;
  /** 下地の色。CSSの色の書き方 */
  color?: string;
}

export interface MockRequest {
  method: string;
  /** 問い合わせ先。`?`より後ろはqueryに分ける */
  url: string;
  query: Record<string, string>;
  body: unknown;
}

export interface MockReply {
  status?: number;
  /** 返すJSON */
  json: unknown;
}

/** 外にあるAPIのまね。サーバーの部品やブラウザの部品がfetchしたときに答える */
export interface MockApi {
  /** 問い合わせ先。`*`は任意の1区切り（例: https://api.example.com/posts/*） */
  url: string;
  /** 画面に出す名前（例: 記事のAPI） */
  label: string;
  /** 返事までの時間（ミリ秒）。画面で変えられる */
  delay: number;
  /** 何回目の問い合わせか（1から）を受け取り、返事を作る。同じ見本の中で数え続ける */
  reply: (request: MockRequest, count: number) => MockReply;
}

/** 画面で変えられる、外のAPIの様子 */
export interface ApiControl {
  delay: number;
  fail: boolean;
}

export type RunMode = "dev" | "production";

/** テストと「答え」の確認で、学習者の代わりに行う操作 */
export type Step =
  | { go: string }
  | { click: string }
  | { fill: string; value: string }
  | { reload: true }
  | { back: true }
  | { forward: true }
  | { edit: Record<string, string | null> }
  | { build: true }
  | { clock: number }
  | { api: string; delay?: number; fail?: boolean }
  | { wait: number };

export interface Mission {
  id: string;
  /** 何をするか。`で囲むとコードの見た目になる */
  text: string;
  /** 達成したとき（または止まったとき）に読む、1文の説明 */
  note?: string;
  /** 達成したかを、いまの様子から決める */
  done: (state: LabState) => boolean;
  /** 「答え」のコードで達成するまでの操作。テストが自動で行う */
  steps: Step[];
}

export interface FileTemplate {
  path: string;
  code: string;
}

export interface NextSample {
  /** 見本の名前。ほかの見本と重ならないようにする */
  id: string;
  title: string;
  /** 何をすると何が起きるか */
  lead: string;
  /** 仮想のプロジェクト。キーはルートからの道（例: app/page.tsx） */
  files: Record<string, string>;
  /** はじめに開くファイル。無ければapp/page.tsx */
  open?: string;
  /** はじめに開くURL。無ければ/ */
  url?: string;
  /** ファイルを足す・名前を変える・消すことができるか */
  manageFiles?: boolean;
  /** 「ファイルを足す」に並べる候補。中身のひな形が付く */
  templates?: FileTemplate[];
  /** next devか、next build + next startか。無ければdev */
  mode?: RunMode;
  apis?: MockApi[];
  /** public/に置いてある画像。キーは/から始まる道 */
  assets?: Record<string, LabAsset>;
  /** 時間を進めるボタン（キャッシュの期限を試す見本で使う）。単位は秒 */
  clock?: number[];
  /** はじめから開いておく下の欄。shareの欄は、これを指定した見本だけに出る */
  panel?: PanelId;
  missions: Mission[];
  /** 答えのファイル。見本のファイルに重ねる。nullはそのファイルを消す */
  answer: Record<string, string | null>;
  /** 本物のNext.jsとの違い。1文 */
  note?: string;
}

export type PanelId = "server" | "browser" | "share";

export type ProblemPhase = "build" | "server" | "browser";

export interface Problem {
  phase: ProblemPhase;
  /** 種類の名前。core/problems.tsの一覧のキーか、"unknown" */
  code: string;
  /** Next.jsやReactが出す英語の要旨 */
  message: string;
  /** 直し方 */
  hint: string;
  file?: string;
  line?: number;
  /** trueなら、画面は出ているが直したほうがよいもの */
  warning?: boolean;
}

export type RequestVia = "document" | "navigation" | "prefetch" | "action" | "fetch" | "build";

export type CacheResult = "hit" | "miss" | "stale" | "skip" | "dedupe";

/** サーバーの記録の1行 */
export interface LogEntry {
  id: number;
  /** この見本を動かし始めてからの時間（ミリ秒） */
  at: number;
  kind:
    | "request"
    | "proxy"
    | "render"
    | "ssr"
    | "fetch"
    | "cache"
    | "action"
    | "handler"
    | "metadata"
    | "revalidate"
    | "redirect"
    | "response"
    | "after"
    | "console"
    | "error"
    | "build";
  /** どのリクエストの中か。見出しの行のid */
  request?: number;
  file?: string;
  /** 部品・関数・タグの名前 */
  name?: string;
  method?: string;
  url?: string;
  via?: RequestVia;
  /** かかった時間。まだ終わっていなければ無い */
  ms?: number;
  cache?: CacheResult;
  status?: number;
  text?: string;
}

export interface Visit {
  url: string;
  via: "document" | "navigation";
  status: number;
}

export interface ClickRecord {
  /** 押した物の文字 */
  text: string;
  /** そのとき、ブラウザのReactが動いていたか */
  hydrated: boolean;
  /** そのとき、失敗させる印の付いたAPIがあったか */
  failing: boolean;
}

/** ブラウザに届いた物 */
export interface Delivered {
  /** はじめに届いたHTMLの、区切りごとの中身と時刻（リクエストからのミリ秒） */
  html: readonly { at: number; text: string }[];
  /** このページのために届いた'use client'のファイルと、そこから読み込まれるファイル */
  clientFiles: readonly string[];
  /** ブラウザで動いた回数。キーはファイル */
  browserRuns: Readonly<Record<string, number>>;
  /** ボタンが押せるようになった時刻（リクエストからのミリ秒） */
  hydratedAt?: number;
}

/** ブラウザの側で起きたこと */
export interface BrowserEntry {
  at: number;
  kind: "console" | "fetch";
  text: string;
}

export interface BuildRow {
  path: string;
  kind: "static" | "dynamic" | "partial" | "proxy";
  revalidate?: string;
  expire?: string;
}

/** ファイルが動く場所。bothは、サーバーの部品とブラウザの部品の両方から読み込まれているとき */
export type FilePlace = "server" | "browser" | "both" | "style" | "config";

/** ミッションの判定に渡す、いまの様子 */
export interface LabState {
  url: string;
  status: number;
  /** 画面の文字。続いた空白は1つにまとめる */
  text: string;
  html: string;
  title: string;
  /** 画面が、いまのURLかコードの物に替わるのを待っているか。text・html・titleは、替わるまで前の画面の物 */
  stale: boolean;
  loading: boolean;
  files: Readonly<Record<string, string>>;
  /** ファイルごとの、動く場所。画面にあるファイルの印と同じ */
  places: Readonly<Record<string, FilePlace>>;
  log: readonly LogEntry[];
  visits: readonly Visit[];
  clicks: readonly ClickRecord[];
  problems: readonly Problem[];
  delivered: Delivered;
  browserLog: readonly BrowserEntry[];
  /** 名前と値。値は、いまのブラウザが持っている物 */
  cookies: Readonly<Record<string, string>>;
  build: readonly BuildRow[] | null;
  /** いま動いているビルドの、元のファイル。next devではnull */
  built: Readonly<Record<string, string>> | null;
  /** 進めた時間の合計（秒） */
  clock: number;
  /** 戻る・進むで、前に開いた画面を出し直しているか */
  restored: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
}

/** 変換したファイル。サーバーとブラウザの両方に渡す */
export interface CompiledModule {
  path: string;
  /** CommonJSの形のコード。行番号は元のファイルと同じ */
  code: string;
  directive: "client" | "server" | "cache" | null;
  exports: string[];
  /** importの書き方から、プロジェクトの中のファイルへの対応 */
  deps: Record<string, string>;
  /** CSSのファイルなら、その中身 */
  css?: string;
  /** Tailwind CSSを読み込むCSS。画面の中のTailwindが受け取り、使ったクラスの分のCSSを作る */
  tailwind?: string;
  /** 元のファイルの大きさ（バイト） */
  size: number;
}

export interface CompiledApp {
  modules: CompiledModule[];
  problems: Problem[];
}
