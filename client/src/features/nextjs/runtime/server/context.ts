import type { Lifetime } from "../../core/cache";
import type { CacheResult, LogEntry } from "../../core/types";
import type { CookieChange, FromServer, ServerRequest } from "../protocol";

/** いま、どのリクエストの、どのファイルを動かしているか */

export type Phase =
  | "render"
  | "action"
  | "handler"
  | "proxy"
  /** 画面をあとで使い回すために、前もって作っている */
  | "static";

export interface CacheScope {
  /** この計算の中の、同じfetchをまとめる。ページのほかの場所とは分ける */
  memo: Map<string, Promise<unknown>>;
  tags: Set<string>;
  /** cacheLifeで決めた期限。決めていなければnull */
  life: Lifetime | null;
  /** 中で使った、ほかのキャッシュの期限 */
  inner: Lifetime | null;
  /** ページそのものに付けた"use cache"か */
  isPage: boolean;
}

/** 1回のリクエストのあいだ共通の様子 */
export interface RequestState {
  source: ServerRequest;
  /** 記録の見出しの番号 */
  log: number;
  /** ページのURLの形（例: /blog/[slug]） */
  route: string;
  /** 画面を選ぶ道と、その?より後ろ。proxyが書き換えたら、sourceのURLとは別の物になる */
  pathname: string;
  search: string;
  startedAt: number;
  cookies: Map<string, string>;
  cookieChanges: CookieChange[];
  headers: Headers;
  /** 同じリクエストの中の、同じfetchをまとめる */
  memo: Map<string, Promise<unknown>>;
  /** revalidatePathなどで、画面を作り直す必要があるか */
  revalidated: boolean;
  /** このリクエストで、古くするか捨てたタグ */
  marked: Set<string>;
  /** 使った動的な物の名前（cookies()など） */
  dynamic: string | null;
  dynamicFile: string | undefined;
  /** 作り置きの画面の、続きだけを作っているか */
  resuming: boolean;
  /** 使ったデータの期限のうち、いちばん短い物 */
  life: Lifetime | null;
  tags: Set<string>;
  /** 記録に出さない（調べるためだけに動かすとき） */
  quiet: boolean;
  /** 前もって作るときに、動的な物を待たせたままにするか */
  holdDynamic: boolean;
  /** 前もって作るときに、まだ値の決まらない動的な区切りの名前 */
  openParams: readonly string[];
  /** 始まったときの、プロジェクトのバージョン。書き換える前のコードの結果を、あとの結果に混ぜないために使う */
  generation: number;
  /** afterに渡された処理 */
  after: (() => unknown)[];
  aborted: AbortSignal;
}

export interface Scope {
  request: RequestState;
  phase: Phase;
  file?: string;
  name?: string;
  cache?: CacheScope;
}

let current: Scope | null = null;

export const currentScope = (): Scope | null => current;

export function runIn<T>(scope: Scope, run: () => T): T {
  const before = current;
  current = scope;
  try {
    return run();
  } finally {
    current = before;
  }
}

/**
 * awaitの続きでも、どのリクエストの中かが分かるようにする。
 * 待っていた値を渡す直前に、呼んだときの様子へ戻す。
 */
export function track<T>(
  promise: PromiseLike<T>,
  scope: Scope | null = current,
): Promise<T> {
  return new Promise((resolve, reject) => {
    promise.then(
      (value) => {
        current = scope;
        resolve(value);
      },
      (error: unknown) => {
        current = scope;
        reject(error);
      },
    );
  });
}

/**
 * .thenでつないだ処理も、つないだときの様子へ戻してから動かす。
 * 2つのリクエストが同じ約束を待つと、続きが、もう一方のリクエストの様子で動いてしまうため。awaitはここを通らない。
 */
export function keepScopeInThen(): void {
  const { then } = Promise.prototype;
  const keep = <V, R>(run: ((value: V) => R) | null | undefined) => {
    if (typeof run !== "function") return run;
    const scope = current;
    return (value: V): R => {
      current = scope;
      return run(value);
    };
  };
  Promise.prototype.then = function <T, A, B>(
    this: Promise<T>,
    onDone?: ((value: T) => A | PromiseLike<A>) | null,
    onFail?: ((error: unknown) => B | PromiseLike<B>) | null,
  ) {
    return then.call(this, keep(onDone), keep(onFail)) as Promise<A | B>;
  };
}

type Boxed = { value: unknown } | { error: unknown };

/** 学習者のコードのawaitを挟む3つの関数（core/awaits.ts）。続きが動き出す瞬間に、待ち始めたときの様子へ戻す */
export const awaiting = {
  $save: currentScope,
  $box: (value: unknown): Boxed | Promise<Boxed> => {
    if (typeof value !== "object" || value === null || !("then" in value) || typeof value.then !== "function")
      return { value };
    const thenable = value as PromiseLike<unknown>;
    return new Promise((resolve) => {
      thenable.then(
        (result) => resolve({ value: result }),
        (error: unknown) => resolve({ error }),
      );
    });
  },
  $resume: (scope: Scope | null, boxed: Boxed): unknown => {
    current = scope;
    if ("error" in boxed) throw boxed.error;
    return boxed.value;
  },
};

interface CallNode {
  next: Map<unknown, CallNode>;
  result?: { value: unknown } | { error: unknown };
}

/**
 * Reactのcache()。同じリクエストの中の、同じ引数の呼び出しを1回にまとめる。
 * ブラウザ向けのReactは、awaitのあとでどのリクエストの中かが分からなくなるので、上の様子を使って作り直した。
 * 'use cache'の中は、外とは別にまとめる。画面を作っていないとき（Route Handlerなど）は、まとめない。
 */
export function requestCache<A extends unknown[], R>(run: (...args: A) => R): (...args: A) => R {
  const calls = new WeakMap<object, CallNode>();
  return (...args) => {
    if (current?.phase !== "render" && current?.phase !== "static") return run(...args);
    const owner = current.cache ?? current.request;
    let node = calls.get(owner);
    if (!node) calls.set(owner, (node = { next: new Map() }));
    for (const arg of args) {
      let next = node.next.get(arg);
      if (!next) node.next.set(arg, (next = { next: new Map() }));
      node = next;
    }
    if (!node.result)
      try {
        node.result = { value: run(...args) };
      } catch (error) {
        node.result = { error };
      }
    if ("error" in node.result) throw node.result.error;
    return node.result.value as R;
  };
}

/** 学習者のコードに渡すsetTimeout。続きの処理でも様子を保つ */
export function trackedTimeout(
  run: (...args: unknown[]) => void,
  ms?: number,
  ...args: unknown[]
): ReturnType<typeof setTimeout> {
  const scope = current;
  return setTimeout(() => {
    current = scope;
    run(...args);
  }, ms);
}

/** サーバーの記録。始まりを書き、終わったら時間を足す */
export class Recorder {
  private next = 1;
  /** まだ終わっていない行。キーはリクエストの見出しの番号 */
  private open = new Map<number, Set<number>>();

  constructor(private post: (message: FromServer) => void) {}

  add(entry: Omit<LogEntry, "id" | "at">, quiet = false): (patch?: Partial<LogEntry>) => void {
    if (quiet) return () => {};
    const id = this.next++;
    const started = performance.now();
    this.post({ type: "log", entry: { id, ...entry } });
    if (entry.ms !== undefined) return () => {};
    const group = entry.request ?? 0;
    const open = this.open.get(group) ?? new Set();
    this.open.set(group, open.add(id));
    return (patch) => {
      if (!open.delete(id)) return;
      if (open.size === 0) this.open.delete(group);
      this.patch(id, { ms: Math.round(performance.now() - started), ...patch });
    };
  }

  /** 途中で止めたリクエストの、終わらなかった行を閉じる */
  stop(request: number, text: string): void {
    for (const id of this.open.get(request) ?? []) this.patch(id, { ms: 0, text });
    this.open.delete(request);
  }

  /** 見出しの行を作り、その番号を返す */
  request(entry: Omit<LogEntry, "id" | "at" | "kind">): number {
    const id = this.next++;
    this.post({ type: "log", entry: { id, kind: "request", ...entry } });
    return id;
  }

  patch(id: number, patch: Partial<LogEntry>): void {
    this.post({ type: "logged", id, patch });
  }

  /** いま動かしているファイルの名前を付けて記録する */
  here(
    scope: Scope | null,
    entry: Omit<LogEntry, "id" | "at" | "request">,
  ): (patch?: Partial<LogEntry>) => void {
    return this.add(
      {
        file: scope?.file,
        name: scope?.name,
        ...entry,
        request: scope?.request.log,
      },
      scope?.request.quiet,
    );
  }

  cache(scope: Scope | null, cache: CacheResult, entry: Partial<LogEntry>): void {
    this.here(scope, { kind: "cache", cache, ms: 0, ...entry });
  }
}
