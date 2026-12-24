/** 時間の帯で使う型。書き方はfeatures/nextjs/README.mdにある */

/**
 * ある部分が、その時刻に何をしているか。
 * idle: まだ何も始まっていない / build: 前もって（ビルドのときに）作り終えている / server: サーバーで作っている /
 * send: ブラウザへ届いている途中 / browser: ブラウザで作っている / fallback: 読み込み中の表示 /
 * shown: 見える。ボタンなら、まだ押しても反応しない / ready: 押すと反応する（ボタンや入力欄で使う）
 */
export type Stage = "idle" | "build" | "server" | "send" | "browser" | "fallback" | "shown" | "ready";

/** 画面の1つの部分（見出し、記事の一覧など） */
export interface BandPart {
  label: string;
  /** [始まる時刻（ミリ秒）, 段階]。次の段階が始まるまで続き、最後の段階は帯の終わりまで続く */
  stages: [number, Stage][];
}

export interface BandMoment {
  at: number;
  /** その時刻に起きたこと。1文 */
  text: string;
}

/** 1つの作り方（SSG、SSRなど） */
export interface BandPlan {
  id: string;
  label: string;
  parts: BandPart[];
  /** 段送りで止まる時刻と説明。段階が変わる時刻には、必ず置く */
  moments: BandMoment[];
}

/** いま見ている作り方と時刻 */
export interface BandView {
  plan: string;
  time: number;
}

/** 達成すると印が付く、短い手順。無くてもよい */
export interface BandMission {
  id: string;
  /** 何をするか。`で囲むとコードの見た目になる */
  text: string;
  note?: string;
  done: (view: BandView) => boolean;
}

export interface BandSample {
  id: string;
  title: string;
  lead: string;
  /** 帯の右端の時刻（ミリ秒）。0は、URLを開いた瞬間 */
  length: number;
  plans: BandPlan[];
  missions?: BandMission[];
  /** 数字の前提や、本物との違い。1文 */
  note?: string;
}
