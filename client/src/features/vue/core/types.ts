/** 書き換えられるファイル1つ。App.vueが画面の入口になる */
export interface VueFile {
  /** App.vue・useCounter.ts・server/api/users.get.tsなど。ファイルどうしのimportはこの名前で探す */
  name: string;
  code: string;
}

/** 学習者に見せる、間違いや注意の1件 */
export interface Problem {
  /** compile: 変換の途中で止まった / runtime: 動かしている途中で止まった / warning: 動いてはいるが、Vueが注意を出した */
  kind: "compile" | "runtime" | "warning";
  /** 何が起きたか（日本語） */
  title: string;
  /** どこを見ればよいか（日本語） */
  hint?: string;
  /** 元のメッセージ（英語） */
  message: string;
  file?: string;
  /** 1から数えた行番号 */
  line?: number;
}

/** 枠の中で動かす、変換済みのファイル1つ */
export interface CompiledModule {
  name: string;
  code: string;
}

/** 変換後の行から、書いたファイルの行を引く表。添字は変換後の行（0から）、値は元の行（1から。0は対応なし） */
export type LineMap = readonly number[];

export interface CompiledApp {
  modules: CompiledModule[];
  css: string[];
  lineMaps: Record<string, LineMap>;
}

export type CompileResult =
  { ok: true; app: CompiledApp } | { ok: false; problem: Problem };

/** ナビゲーションで動くアプリのときに出す、いまの場所 */
export interface RouteState {
  path: string;
  canBack: boolean;
  canForward: boolean;
}

export interface LogEntry {
  id: number;
  level: "log" | "warn" | "error";
  text: string;
}

/** 枠の中の様子。変わるたびに届く */
export interface Snapshot {
  /** 画面に見えている文字 */
  text: string;
  /** 描かれたHTML */
  html: string;
  /** 学習者が押した回数（この枠を作り直してから） */
  clicks: number;
  /** 学習者が入力した回数（この枠を作り直してから） */
  inputs: number;
}

/** ミッションの判定に渡す、いまの状態 */
export interface MissionState extends Snapshot {
  /** いまのコード。名前で引く */
  code: Readonly<Record<string, string>>;
  /** はじめのコードから変わっているか */
  edited: boolean;
  logs: readonly string[];
  /** ルーターを使うアプリの、いまの場所。使わないアプリでは空 */
  path: string;
  /** 戻ったので、進む先がある */
  canForward: boolean;
  /** これまでに出た間違い（日本語の題）の一覧 */
  seenProblems: readonly string[];
  /** いま、エラーを出さずに動いているか */
  healthy: boolean;
  /** はじめに描かれたときの様子 */
  first: Snapshot;
}

export interface Mission {
  id: string;
  /** 何をすると何が起きるか */
  text: string;
  /** 達成したか。触った結果か、書き換えた結果で決める */
  done: (state: MissionState) => boolean;
  /** テスト用。この順に操作すると達成できる */
  solve: readonly SolveStep[];
}

/** 枠の中の操作と確かめ。答え合わせと、教材のテストで使う */
export type CheckStep =
  /** 文字の一致する要素か、`css=`で始まる選び方の要素を押す */
  | { click: string; times?: number }
  /** 入力欄に打ち込む。選択肢（select）では値を選ぶ */
  | { type: string; text: string }
  /** キーを1回押す。windowに登録した処理に届く */
  | { press: string }
  /** 見えている文字に、含まれる・含まれないを確かめる。inを付けると、その要素の中だけを見る */
  | { see: string; in?: string }
  | { notSee: string; in?: string }
  /** 実際に当たっているスタイルを確かめる */
  | { style: string; property: string; is: string }
  /** `scoped`の目印（data-v-…）が付いた要素かを確かめる */
  | { scoped: string }
  /** 当てはまる要素の数を確かめる */
  | { count: string; is: number }
  /** 描いたあとの待ち時間（ミリ秒） */
  | { wait: number };

export type SolveStep =
  | CheckStep
  /** コードを書き換える。最初に見つかった1か所だけ */
  | { edit: string; find: string; to: string }
  /** ルーターを使うアプリの、戻る・進む */
  | { go: "back" | "forward" };

/** 答え合わせの1項目。はじめの状態から、順に操作して確かめる */
export interface Check {
  /** 何を確かめるか（例: 「＋1」を押すと1になる） */
  name: string;
  steps: readonly CheckStep[];
}

export interface CheckResult {
  name: string;
  ok: boolean;
  /** 合わなかったときの、実際の様子 */
  detail?: string;
}

/** 枠から届いた、答え合わせの1項目 */
export interface CheckOutcome extends CheckResult {
  /** 確かめる前に止まったときの、元の間違い */
  error?: FrameError;
}

export interface VueSample {
  /** ページの中で重ならない名前 */
  id: string;
  title: string;
  /** 何をする欄か。1〜2文 */
  lead: string;
  files: readonly VueFile[];
  missions: readonly Mission[];
  /** 本物との違いなど、この枠についての断り */
  note?: string;
  /** Nuxtの自動importと、useFetch・server/api/などの動きをまねる */
  nuxt?: boolean;
  /** はじめに開いておく、結果の見方 */
  view?: ResultView;
  /** 書き換えずに見せるファイル（枠のために用意したもの） */
  readOnly?: readonly string[];
}

export interface VueExercise {
  id: string;
  title: string;
  description: string;
  /** 空欄（___）のあるコード */
  files: readonly VueFile[];
  /** 答え。書き換えるファイルだけを書く */
  answer: Readonly<Record<string, string>>;
  hints: readonly string[];
  checks: readonly Check[];
  note?: string;
  nuxt?: boolean;
  view?: ResultView;
}

export type ResultView = "screen" | "html" | "console";

/** 枠の中から親へ届く知らせ */
export type FrameMessage =
  | { type: "mounted"; snapshot: Snapshot }
  | { type: "failed"; error: FrameError }
  | { type: "error"; error: FrameError }
  | { type: "warning"; message: string }
  | { type: "snapshot"; snapshot: Snapshot }
  | { type: "log"; level: LogEntry["level"]; text: string }
  | { type: "route"; route: RouteState }
  | { type: "link"; href: string }
  | { type: "checked"; results: CheckOutcome[] };

export interface FrameError {
  message: string;
  /** 変換後のファイルでの場所 */
  file?: string;
  line?: number;
}
