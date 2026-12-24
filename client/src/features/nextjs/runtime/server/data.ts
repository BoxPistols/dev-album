import {
  CacheStore,
  lifetimeOf,
  shortest,
  type Lifetime,
} from "../../core/cache";
import { LabError } from "../../core/problems";
import type { CacheResult } from "../../core/types";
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

const toResponse = ({ status, json }: SavedResponse) =>
  new Response(JSON.stringify(json), {
    status,
    headers: { "content-type": "application/json" },
  });

export function createData(deps: DataDeps) {
  const { recorder, now } = deps;
  const responses = new CacheStore<SavedResponse>();
  const results = new CacheStore<Uint8Array[]>();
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
    const url = input instanceof Request ? input.url : String(input);
    const method = (init.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    if (!/^https?:\/\//.test(url)) throw new LabError("relative-fetch", url);
    if (url.startsWith(`${ORIGIN}/`))
      return track(deps.callSelf(url.slice(ORIGIN.length), { ...init, method }), scope);
    if (!scope) return toResponse(await deps.callApi(method, url, init.body));

    const memoKey = `${method} ${url} ${JSON.stringify([init.cache, init.next])}`;
    const isRender = scope.phase === "render" || scope.phase === "static";
    const { memo } = scope.cache ?? scope.request;
    if (isRender && method === "GET") {
      const running = memo.get(memoKey);
      if (running) {
        recorder.here(scope, { kind: "fetch", url, method, cache: "dedupe", ms: 0 });
        return track(running.then((saved) => toResponse(saved as SavedResponse)), scope);
      }
    }
    const work = loadResponse(scope, method, url, init);
    if (isRender && method === "GET") memo.set(memoKey, work);
    return track(work.then(toResponse), scope);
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
    const save = (value: SavedResponse) => {
      if (value.status < 400)
        responses.set(url, { value, storedAt: now(), life: policy, tags });
      return value;
    };
    noteLife(scope, policy, tags);
    const found = responses.get(url, now(), softTags(scope));
    if (!found) return save(await ask("miss"));
    // 裏で画面を作り直すときは、古い値を使わず、新しい値がそろうまで待つ
    if (found.freshness === "stale" && isRebuilding(scope)) return save(await ask("stale"));
    recorder.here(scope, {
      kind: "fetch",
      url,
      method,
      cache: found.freshness === "fresh" ? "hit" : "stale",
      ms: 0,
      status: found.value.status,
    });
    if (found.freshness === "stale" && !refreshing.has(url)) {
      refreshing.add(url);
      ask(undefined, true)
        .then(save)
        .catch(() => {})
        .finally(() => refreshing.delete(url));
    }
    return found.value;
  }

  const isRebuilding = ({ phase, request }: Scope) => phase === "static" && !request.quiet;

  const labelOf = (id: string) => /#(.+?)\$?\d*$/.exec(id)?.[1] ?? id;

  /** 引数を、残した結果を探すための文字にする。画面の要素は見分けに使わない */
  const keyOf = (id: string, args: readonly unknown[]) =>
    `${id}(${JSON.stringify(args, (_, value: unknown) =>
      typeof value === "function" || (typeof value === "object" && value !== null && "$$typeof" in value)
        ? "$element"
        : value,
    )})`;

  /** 同じ関数を同じ引数で同時に呼んだときは、1回の計算をいっしょに待つ */
  const inFlight = new Map<string, ReturnType<typeof computeOnce>>();

  async function compute(...args: Parameters<typeof computeOnce>): ReturnType<typeof computeOnce> {
    const key = args[1];
    const work = computeOnce(...args);
    inFlight.set(key, work);
    try {
      return await work;
    } finally {
      inFlight.delete(key);
    }
  }

  async function computeOnce(
    id: string,
    key: string,
    scope: Scope,
    run: () => unknown,
  ): Promise<{ chunks: Uint8Array[]; life: Lifetime; tags: string[] }> {
    const cache: CacheScope = { memo: new Map(), tags: new Set(), life: null, inner: null };
    const inner: Scope = {
      ...scope,
      cache,
      file: id.split("#")[0],
      name: labelOf(id),
    };
    const value = await runIn(inner, () => Promise.resolve(run()));
    let failure: unknown;
    // 画面の要素も残せるように、ブラウザへ送るときと同じ形に直して持つ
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
    const tags = [...cache.tags];
    results.set(key, { value: chunks, storedAt: now(), life, tags });
    return { chunks, life, tags };
  }

  function revive(chunks: readonly Uint8Array[]): Promise<unknown> {
    return deps.FlightClient.createFromReadableStream(
      new ReadableStream({
        start(controller) {
          for (const chunk of chunks) controller.enqueue(chunk);
          controller.close();
        },
      }),
    );
  }

  async function useCache(id: string, args: readonly unknown[], run: () => unknown): Promise<unknown> {
    const scope = currentScope();
    if (!scope) return run();
    const key = keyOf(id, args);
    const file = id.split("#")[0];
    const name = labelOf(id);
    const found = results.get(key, now(), softTags(scope));
    if (found && !(found.freshness === "stale" && isRebuilding(scope))) {
      noteLife(scope, found.life, []);
      recorder.cache(scope, found.freshness === "fresh" ? "hit" : "stale", { file, name });
      if (found.freshness === "stale" && !refreshing.has(key)) {
        refreshing.add(key);
        const end = recorder.here(scope, { kind: "cache", file, name, text: "background" });
        compute(id, key, scope, run)
          .then(() => end())
          .catch(() => end())
          .finally(() => refreshing.delete(key));
      }
      return track(revive(found.value), scope);
    }
    const running = inFlight.get(key);
    const end = recorder.here(scope, { kind: "cache", cache: running ? "dedupe" : "miss", file, name });
    const work = (running ?? compute(id, key, scope, run)).then(({ chunks, life, tags }) => {
      end();
      noteLife(scope, life, tags);
      return revive(chunks);
    });
    return track(work, scope);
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

  return {
    fetch: serverFetch,
    useCache,
    cacheFn,
    cacheLife(profile: string | Partial<Lifetime>) {
      const cache = inCache("cacheLife");
      const life = lifetimeOf(profile);
      cache.life = cache.life ? shortest(cache.life, life) : life;
    },
    cacheTag(...tags: string[]) {
      const cache = inCache("cacheTag");
      for (const tag of tags) cache.tags.add(tag);
    },
    mark(tag: string, kind: "stale" | "expired") {
      responses.mark(tag, now(), kind);
      results.mark(tag, now(), kind);
      for (const listener of listeners) listener(tag, now(), kind);
    },
    /** 作り置きの画面も、同じ印で捨てられるようにする */
    onMark(listener: (tag: string, at: number, kind: "stale" | "expired") => void) {
      listeners.push(listener);
    },
    /** いま計算している"use cache"の関数の数 */
    computing: () => inFlight.size,
  };
}

export type Data = ReturnType<typeof createData>;
