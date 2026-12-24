import type { FilePlace, LabState, LogEntry, RequestVia } from "./types";

/** サーバーの記録を、画面に出す日本語にする */

export interface LogRow {
  /** 何が起きたか */
  title: string;
  /** ファイル・URL・関数など、等幅で出す部分 */
  code: string;
  /** 印の種類。色だけに頼らず、アイコンと文でも区別する */
  tone: "server" | "browser" | "network" | "cache" | "error" | "plain";
}

const VIA: Record<RequestVia, string> = {
  document: "ページを開いた",
  navigation: "画面の中で移動した",
  prefetch: "リンク先を、先に取りに来た",
  action: "Server Actionを呼んだ",
  fetch: "fetchで呼んだ",
  build: "前もって画面を作った",
};

const FETCHED: Record<string, string> = {
  network: "APIに聞いた",
  skip: "残さずに、APIに聞いた",
  miss: "APIに聞いて、答えを残した",
  hit: "残してあった答えを使った",
  stale: "古い答えを先に使った",
  dedupe: "同じ問い合わせを、1回にまとめた",
  background: "裏で、APIに聞き直した",
};

const COMPUTED: Record<string, string> = {
  miss: "計算して、結果を残した",
  hit: "残してあった結果を使った",
  stale: "古い結果を先に使った",
  dedupe: "同じ計算を、いっしょに待った",
  background: "裏で、計算し直した",
};

const whereOf = ({ file = "", name = "" }: LogEntry) => (name ? `${file}（${name}）` : file);

const isCached = (cache?: string) => cache === "hit" || cache === "stale" || cache === "dedupe";

/** 本文の行。見出し（requestの行）には使わない */
export function rowOf(entry: LogEntry): LogRow {
  const { kind, cache, text = "", url = "", method = "GET", status } = entry;
  const where = whereOf(entry);
  switch (kind) {
    case "render":
      return {
        title: text === "paused" ? "ここで止めて、続きは開かれたときに作る" : text === "aborted" ? "途中でやめた" : "サーバーで動いた",
        code: where,
        tone: "server",
      };
    case "ssr":
      return { title: "最初のHTMLを作るために、サーバーでも動いた", code: where, tone: "browser" };
    case "fetch": {
      const title = FETCHED[text === "background" ? text : (cache ?? "network")];
      const failed = status !== undefined && (status === 0 || status >= 400);
      return {
        title: failed ? `${title}（${status === 0 ? "届かなかった" : `${status}が返った`}）` : title,
        code: `${method} ${url}`,
        tone: isCached(cache) ? "cache" : "network",
      };
    }
    case "cache":
      return text === "page"
        ? { title: cache === "stale" ? "古い画面を先に返した" : "前もって作った画面を返した", code: url, tone: "cache" }
        : { title: COMPUTED[text === "background" ? text : (cache ?? "miss")], code: where, tone: isCached(cache) ? "cache" : "server" };
    case "proxy":
      return { title: "ページより先に動いた", code: where, tone: "server" };
    case "action":
      return { title: "Server Actionが動いた", code: where, tone: "server" };
    case "handler":
      return { title: "Route Handlerが動いた", code: where, tone: "server" };
    case "metadata":
      return { title: "題や説明を決めた", code: where, tone: "server" };
    case "after":
      return { title: "返事をしたあとに動いた", code: where, tone: "server" };
    case "revalidate":
      return { title: "残してある物に、古くなった印を付けた", code: text, tone: "cache" };
    case "redirect":
      return { title: `別のURLへ移した（${status}）`, code: url, tone: "plain" };
    case "error":
      return { title: "エラー", code: where ? `${where}: ${text}` : text, tone: "error" };
    case "console":
      return { title: "console", code: text, tone: "plain" };
    default:
      return { title: kind, code: text || url, tone: "plain" };
  }
}

const OUTCOMES: Record<string, string> = {
  static: "前もって最後まで作れた",
  partial: "動的な所を空けて、前もって作れた",
  dynamic: "開かれるたびに作る画面",
  blocked: "前もって作れなかった",
  failed: "エラーで止まった",
  done: "終わった",
};

/** 見出しの行 */
export function headingOf({ via = "document", method = "GET", url = "", status, text = "" }: LogEntry): LogRow & { result: string } {
  const isBuild = url === "next build";
  return {
    title: isBuild ? "ビルド" : VIA[via],
    code: isBuild ? url : `${method} ${url}`,
    tone: status !== undefined && status >= 500 ? "error" : "plain",
    result: text === "aborted" ? "途中でやめた" : status !== undefined ? String(status) : (OUTCOMES[text] ?? ""),
  };
}

export interface LogGroup {
  head: LogEntry;
  rows: LogEntry[];
}

/** リクエストごとにまとめ、新しい順に並べる。中の行は起きた順のまま */
export function groupLog(log: readonly LogEntry[]): LogGroup[] {
  const groups = new Map<number, LogGroup>();
  const loose: LogEntry[] = [];
  for (const entry of log)
    if (entry.kind === "request") groups.set(entry.id, { head: entry, rows: [] });
    else {
      const group = groups.get(entry.request ?? 0);
      if (group) group.rows.push(entry);
      else loose.push(entry);
    }
  const list = [...groups.values()].reverse();
  return loose.length > 0 ? [...list, { head: { id: 0, at: 0, kind: "request", url: "", text: "" }, rows: loose }] : list;
}

/** ミリ秒。1秒からは秒で書く */
export const formatMs = (ms: number): string => (ms >= 1000 ? `${(ms / 1000).toFixed(1)}秒` : `${Math.round(ms)}ミリ秒`);

export const PLACE_LABEL: Record<FilePlace, string> = {
  server: "サーバー",
  browser: "ブラウザ",
  both: "両方",
  style: "見た目",
  config: "設定",
};

/** このページのためにサーバーで動き、ブラウザには届いていないファイル */
export function serverOnlyFiles({ log, delivered }: Pick<LabState, "log" | "delivered">): string[] {
  const start = log.findLastIndex((entry) => entry.kind === "request" && entry.via === "document");
  if (start === -1) return [];
  const used = log
    .slice(start)
    .filter((entry) => entry.kind === "render" || entry.kind === "cache" || entry.kind === "metadata")
    .flatMap((entry) => entry.file ?? []);
  return [...new Set(used)].filter((file) => !delivered.clientFiles.includes(file));
}

/** いま何が表示されているかの1文。読み上げにも使う */
export function summaryOf({
  loading,
  url,
  status,
  visits,
  build,
}: Pick<LabState, "loading" | "url" | "status" | "visits" | "build">): string {
  const last = visits.at(-1);
  if (loading) return "サーバーの返事を待っています";
  if (!last) return build === null ? "動かす準備をしています" : "ビルドが終わりました";
  // 戻る・進むは、サーバーに聞かずに前の画面を出すので、開いた記録には残らない
  if (last.url !== url) {
    const opened = visits.findLast((visit) => visit.url === url);
    return opened ? `${url} へ、戻る・進むで移動しました（${opened.status}）` : `${url} を開けませんでした`;
  }
  const how = last.via === "document" ? "を開きました" : "へ、画面の中で移動しました";
  return `${url} ${how}（${status}）`;
}
