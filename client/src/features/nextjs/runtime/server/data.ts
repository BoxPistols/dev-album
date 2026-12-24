import {
  CacheStore,
  lifetimeOf,
  shortest,
  type Lifetime,
} from "../../core/cache";
import { LabError } from "../../core/problems";
import type { CacheResult } from "../../core/types";
import { apiResponse, untilAborted } from "../api-response";
import type { FlightClient, FlightServer } from "../libs";
import {
  currentScope,
  runIn,
  track,
  type CacheScope,
  type Recorder,
  type Scope,
} from "./context";
import { ORIGIN } from "./web";

/** データの取得と、その結果を残しておく仕組み（fetchのcache、"use cache"） */

const NEVER = Number.POSITIVE_INFINITY;

export const pathTag = (path: string) => `path:${path}`;

/** revalidatePathで捨てるために、いまのページの道を並べる */
const softTags = (scope: Scope | null) =>
  scope ? [pathTag(scope.request.pathname), pathTag(scope.request.route), pathTag("*")] : [];

interface NextInit extends RequestInit {
  next?: { revalidate?: number | false; tags?: string[] };
}

interface SavedResponse {
  status: number;
  json: unknown;
}

/** 計算の結果。画面の要素も残せるように、ブラウザへ送るときと同じ形で持つ */
interface Computed {
  chunks: Uint8Array[];
  life: Lifetime;
  tags: string[];
}

/** 計算の結果を残す場所と、記録に出す名前 */
interface Place {
  store: CacheStore<Computed>;
  key: string;
  file?: string;
  name: string;
  isPage: boolean;
  /**
   * 本物と同じく、"use cache"は計算を始めた時点の値とみなす。途中で付いた印も、古い値を捨てる。
   * unstable_cacheは、終わった時点の値とみなす
   */
  fromStart: boolean;
}

export interface DataDeps {
  recorder: Recorder;
  /** 進めた時間を足した、いまの時刻（秒） */
  now: () => number;
  /** 外のAPIに聞く */
  callApi: (method: string, url: string, body: unknown) => Promise<SavedResponse>;
  /** 同じアプリのroute.tsに聞く */
  callSelf: (url: string, init: RequestInit) => Promise<Response>;
  Flight: FlightServer;
  FlightClient: FlightClient;
  manifest: Parameters<FlightServer["renderToReadableStream"]>[1];
  /** 動的な物を使った印を付ける。前もって作っているときは、終わらない約束を返す */
  dynamic: (scope: Scope, name: string) => Promise<never> | null;
}

function noteLife(scope: Scope, life: Lifetime, tags: readonly string[]): void {
  const { request, cache } = scope;
  if (cache) cache.inner = cache.inner ? shortest(cache.inner, life) : life;
  request.life = request.life ? shortest(request.life, life) : life;
  for (const tag of tags) {
    request.tags.add(tag);
    cache?.tags.add(tag);
  }
}

/** ページに渡したprops。ページに付けた"use cache"だけは、searchParamsの扱いが、ほかの関数と違う */
const pageProps = new WeakSet<object>();

export function asPageProps<T extends object>(props: T): T {
  pageProps.add(props);
  return props;
}

const isPageProps = (arg: unknown): arg is object => typeof arg === "object" && arg !== null && pageProps.has(arg);

/** ページのsearchParamsは、待つと間違いになるので、本物と同じく引数の見分けに入れない */
const withoutSearch = (arg: unknown): unknown => (isPageProps(arg) ? { ...arg, searchParams: undefined } : arg);

export function createData(deps: DataDeps) {
  const { recorder, now } = deps;
  const responses = new CacheStore<SavedResponse>();
  /** "use cache"の結果。書き換えるたびに捨てる */
  let results = new CacheStore<Computed>();
  /** unstable_cacheの結果。fetchの答えと同じく、書き換えても残る */
  const kept = new CacheStore<Computed>();
  let generation = 0;
  const refreshing = new Set<string>();
  const listeners: ((tag: string, at: number, kind: "stale" | "expired") => void)[] = [];

  function policyOf(init: NextInit, scope: Scope): Lifetime | "skip" | "auto" {
    const { cache, next } = init;
    if (cache === "no-store" || cache === "no-cache" || next?.revalidate === 0) return "skip";
    if (typeof next?.revalidate === "number")
      return { stale: 0, revalidate: next.revalidate, expire: NEVER };
    if (cache === "force-cache" || next?.revalidate === false)
      return { stale: 0, revalidate: NEVER, expire: NEVER };
    // "use cache"の中では、関数の結果ごと残るので、ここでは残さない
    return scope.cache ? "skip" : "auto";
  }

  async function serverFetch(input: string | URL | Request, init: NextInit = {}): Promise<Response> {
    const scope = currentScope();
    const signal = init.signal ?? (input instanceof Request ? input.signal : null);
    signal?.throwIfAborted();
    const answer = startFetch(input, init, scope);
    return signal ? track(untilAborted(answer, signal), scope) : answer;
  }

  async function startFetch(input: string | URL | Request, init: NextInit, scope: Scope | null): Promise<Response> {
    if (!(input instanceof Request)) return send(String(input), init, scope);
    // Requestの本文と見出しも引き継ぐ。2つ目の引数に書いた物が優先される
    const request = new Request(input, init);
    const { url, method, headers, cache } = request;
    const hasBody = method !== "GET" && method !== "HEAD";
    return send(url, { ...init, method, headers, cache, body: hasBody ? await request.text() : undefined }, scope);
  }

  async function send(url: string, init: NextInit, scope: Scope | null): Promise<Response> {
    const method = (init.method ?? "GET").toUpperCase();
    if (!/^https?:\/\//.test(url)) throw new LabError("relative-fetch", url);
    if (url.startsWith(`${ORIGIN}/`))
      return track(deps.callSelf(url.slice(ORIGIN.length), { ...init, method }), scope);
    if (!scope) return apiResponse(await deps.callApi(method, url, init.body));

    const memoKey = `${method} ${url} ${JSON.stringify([init.cache, init.next])}`;
    // signalを付けたfetchは、本物と同じく、ほかの呼び出しとまとめない
    const isShared = (scope.phase === "render" || scope.phase === "static") && method === "GET" && !init.signal;
    const { memo } = scope.cache ?? scope.request;
    if (isShared) {
      const running = memo.get(memoKey);
      if (running) {
        recorder.here(scope, { kind: "fetch", url, method, cache: "dedupe", ms: 0 });
        return track(running.then((saved) => apiResponse(saved as SavedResponse)), scope);
      }
    }
    const work = loadResponse(scope, method, url, init);
    if (isShared) memo.set(memoKey, work);
    return track(work.then(apiResponse), scope);
  }

  async function loadResponse(
    scope: Scope,
    method: string,
    url: string,
    init: NextInit,
  ): Promise<SavedResponse> {
    const ask = async (cache: CacheResult | undefined, quiet = false) => {
      const end = quiet
        ? recorder.add({ kind: "fetch", url, method, cache, request: scope.request.log, text: "background" })
        : recorder.here(scope, { kind: "fetch", url, method, cache });
      try {
        const saved = await deps.callApi(method, url, init.body);
        end({ status: saved.status });
        return saved;
      } catch (error) {
        end({ status: 0 });
        throw error;
      }
    };
    const policy = method === "GET" ? policyOf(init, scope) : "skip";
    if (policy === "skip" || policy === "auto") {
      if (!scope.cache && method === "GET") {
        const hold = policy === "skip" || scope.request.holdDynamic
          ? deps.dynamic(scope, policy === "skip" ? "fetch(…, { cache: \"no-store\" })" : "fetch(…)")
          : null;
        if (hold) return hold;
      }
      return ask(policy === "skip" && !scope.cache ? "skip" : undefined);
    }
    const tags = init.next?.tags ?? [];
    // 本物と同じく、cacheの書き方が違えば、別の答えとして残す
    const key = `${init.cache ?? ""} ${url}`;
    const save = (value: SavedResponse) => {
      if (value.status < 400)
        responses.set(key, { value, storedAt: now(), life: policy, tags });
      return value;
    };
    noteLife(scope, policy, tags);
    const found = responses.get(key, now(), {
      softTags: softTags(scope),
      justMarked: scope.request.marked,
      revalidate: policy.revalidate,
    });
    if (!found) return save(await ask("miss"));
    // 裏で画面を作り直すときは、古い値を使わず、新しい値がそろうまで待つ
    if (found.freshness === "stale" && isRebuilding(scope)) return save(await ask("miss"));
    recorder.here(scope, {
      kind: "fetch",
      url,
      method,
      cache: found.freshness === "fresh" ? "hit" : "stale",
      ms: 0,
      status: found.value.status,
    });
    if (found.freshness === "stale" && !refreshing.has(key)) {
      refreshing.add(key);
      ask(undefined, true)
        .then(save)
        .catch(() => {})
        .finally(() => refreshing.delete(key));
    }
    return found.value;
  }

  const isRebuilding = ({ phase, request }: Scope) => phase === "static" && !request.quiet;

  const labelOf = (id: string) => /#(.+?)\$?\d*$/.exec(id)?.[1] ?? id;

  /**
   * 引数を、残した結果を探すための文字にする。undefinedとnull、項目の有無も見分ける。
   * 渡した約束は、待って中身を使う。関数と画面の要素は、見分けに使わない。
   */
  async function keyOf(id: string, args: readonly unknown[]): Promise<string> {
    const body = await deps.FlightClient.encodeReply(args.map(withoutSearch), { temporaryReferences: new Map() });
    if (typeof body === "string") return `${id}(${body})`;
    // Uint8Arrayなどは、文字にすると違いが消えるので、バイトのまま比べる
    const bytesOf = async (blob: Blob) => [blob.type, ...new Uint8Array(await blob.arrayBuffer())];
    const parts = await Promise.all(
      [...body].map(async ([name, value]) => [name, typeof value === "string" ? value : await bytesOf(value)]),
    );
    return `${id}(${JSON.stringify(parts)})`;
  }

  /** 同じ関数を同じ引数で同時に呼んだときは、1回の計算をいっしょに待つ */
  const inFlight = new Map<string, Promise<Computed>>();

  async function compute(place: Place, scope: Scope, run: () => unknown): Promise<Computed> {
    const work = computeOnce(place, scope, run);
    inFlight.set(place.key, work);
    try {
      return await work;
    } finally {
      inFlight.delete(place.key);
    }
  }

  async function computeOnce(place: Place, scope: Scope, run: () => unknown): Promise<Computed> {
    const { store, key, file, name, isPage, fromStart } = place;
    const started = fromStart ? store.moment(now()) : undefined;
    const cache: CacheScope = { memo: new Map(), tags: new Set(), life: null, inner: null, isPage };
    const inner: Scope = { ...scope, cache, file, name };
    const value = await runIn(inner, () => Promise.resolve(run()));
    let failure: unknown;
    const stream = deps.Flight.renderToReadableStream(value, deps.manifest, {
      onError: (error) => {
        failure = error;
        return undefined;
      },
    });
    const chunks: Uint8Array[] = [];
    const reader = stream.getReader();
    for (let part = await reader.read(); !part.done; part = await reader.read())
      chunks.push(part.value);
    if (failure) throw failure;
    const own = cache.life ?? lifetimeOf("default");
    const life = cache.life || !cache.inner ? own : shortest(own, cache.inner);
    const made = { chunks, life, tags: [...cache.tags] };
    store.set(key, { value: made, storedAt: now(), life, tags: made.tags }, started);
    return made;
  }

  function revive({ chunks }: Computed): Promise<unknown> {
    return deps.FlightClient.createFromReadableStream(
      new ReadableStream({
        start(controller) {
          for (const chunk of chunks) controller.enqueue(chunk);
          controller.close();
        },
      }),
    );
  }

  /** 残してある結果があれば使い、無ければ計算して残す */
  async function remember(place: Place, scope: Scope, run: () => unknown): Promise<unknown> {
    const { store, key, file, name } = place;
    const found = store.get(key, now(), { softTags: softTags(scope), justMarked: scope.request.marked });
    if (found && !(found.freshness === "stale" && isRebuilding(scope))) {
      const { value, freshness, life } = found;
      // 結果を使っただけのページも、同じタグで捨てられるようにする
      noteLife(scope, life, value.tags);
      recorder.cache(scope, freshness === "fresh" ? "hit" : "stale", { file, name });
      if (freshness === "stale" && !refreshing.has(key)) {
        refreshing.add(key);
        const end = recorder.here(scope, { kind: "cache", file, name, text: "background" });
        compute(place, scope, run)
          .then(() => end())
          .catch(() => end())
          .finally(() => refreshing.delete(key));
      }
      return track(revive(value), scope);
    }
    const running = inFlight.get(key);
    const end = recorder.here(scope, { kind: "cache", cache: running ? "dedupe" : "miss", file, name });
    const work = (running ?? compute(place, scope, run)).finally(() => end()).then((made) => {
      noteLife(scope, made.life, made.tags);
      return revive(made);
    });
    return track(work, scope);
  }

  async function useCache(id: string, args: readonly unknown[], run: () => unknown): Promise<unknown> {
    const scope = currentScope();
    if (!scope) return run();
    const key = `${scope.request.generation}:${await keyOf(id, args)}`;
    const place = { store: results, key, file: id.split("#")[0], name: labelOf(id), isPage: args.some(isPageProps), fromStart: true };
    return remember(place, scope, run);
  }

  /** unstable_cache。関数の文字・keyParts・引数の3つで見分ける */
  async function keepCache(
    fn: (...args: unknown[]) => unknown,
    keyParts: readonly string[],
    args: readonly unknown[],
    life: Lifetime,
    tags: readonly string[],
  ): Promise<unknown> {
    const scope = currentScope();
    if (!scope) return fn(...args);
    const place: Place = {
      store: kept,
      key: `unstable_cache:${fn}:${keyParts.join(",")}:${JSON.stringify(args)}`,
      file: scope.file,
      name: keyParts.join("-") || fn.name || "unstable_cache",
      isPage: false,
      fromStart: false,
    };
    return remember(place, scope, () => {
      cacheLife(life);
      cacheTag(...tags);
      return fn(...args);
    });
  }

  const cacheFn =
    (id: string, fn: (...args: unknown[]) => unknown) =>
    (...args: unknown[]) =>
      useCache(id, args, () => fn(...args));

  const inCache = (name: string): CacheScope => {
    const cache = currentScope()?.cache;
    if (!cache) throw new LabError("cache-api-place", name);
    return cache;
  };

  function cacheLife(profile: string | Partial<Lifetime>): void {
    const cache = inCache("cacheLife");
    const life = lifetimeOf(profile);
    cache.life = cache.life ? shortest(cache.life, life) : life;
  }

  function cacheTag(...tags: string[]): void {
    const cache = inCache("cacheTag");
    for (const tag of tags) cache.tags.add(tag);
  }

  return {
    fetch: serverFetch,
    useCache,
    cacheFn,
    keepCache,
    cacheLife,
    cacheTag,
    mark({ marked }: Scope["request"], tag: string, kind: "stale" | "expired") {
      marked.add(tag);
      for (const store of [responses, results, kept]) store.mark(tag, now(), kind);
      for (const listener of listeners) listener(tag, now(), kind);
    },
    /** 作り置きの画面も、同じ印で捨てられるようにする */
    onMark(listener: (tag: string, at: number, kind: "stale" | "expired") => void) {
      listeners.push(listener);
    },
    /** いま計算している"use cache"の関数の数 */
    computing: () => inFlight.size,
    generation: () => generation,
    /** 書き換えたあとは、"use cache"の結果をすべて捨てる。fetchとunstable_cacheの結果は残す */
    forget() {
      generation++;
      results = new CacheStore();
    },
  };
}

export type Data = ReturnType<typeof createData>;
