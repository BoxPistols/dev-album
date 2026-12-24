import { LabError, makeProblem, type ProblemCode } from "../../core/problems";
import type { Problem } from "../../core/types";
import { httpError, redirectError } from "../errors";
import { asModule, type ModuleExports } from "../modules";
import { currentScope, track, type Recorder, type Scope } from "./context";
import { pathTag, type Data } from "./data";
import {
  cookieReader,
  NextRequest,
  NextResponse,
  readCookieArgs,
  type CookieArgs,
} from "./web";

/** サーバーの側で読み込む、next/headers・next/cache・next/navigation・next/server */

const FOREVER = Number.POSITIVE_INFINITY;

interface Deps {
  data: Data;
  recorder: Recorder;
  onProblem: (problem: Problem) => void;
  dynamic: (scope: Scope, name: string) => Promise<never> | null;
  /** next.config.tsのexperimental.authInterrupts */
  hasAuthInterrupts: () => boolean;
}

/** awaitを忘れて中身を読んだときに知らせる約束 */
export function exotic<T extends object>(
  promise: Promise<T>,
  label: string,
  isKey: (key: string) => boolean,
  onProblem: (problem: Problem) => void,
  /** 待ち始めたときに呼ぶ */
  onWait?: () => void,
): Promise<T> {
  const made = currentScope();
  let told = false;
  return new Proxy(promise, {
    get(target, key) {
      if (key === "then") onWait?.();
      if (typeof key === "string" && isKey(key) && !told) {
        told = true;
        // paramsは部品の外で作られるので、読んだ部品のファイルを指す
        const { file } = currentScope() ?? made ?? {};
        onProblem(makeProblem("sync-dynamic", `${label}.${key}`, { file }));
      }
      const value: unknown = Reflect.get(target, key);
      return typeof value === "function" ? value.bind(target) : value;
    },
    set: (target, key, value) => Reflect.set(target, key, value),
  });
}

export function requireScope(name: string): Scope {
  const scope = currentScope();
  if (!scope)
    throw new Error(
      `\`${name}\` was called outside a request scope. Read more: https://nextjs.org/docs/messages/next-dynamic-api-wrong-context`,
    );
  if (scope.cache) throw new LabError("dynamic-in-cache", name);
  return scope;
}

const isRendering = (scope: Scope) => scope.phase === "render" || scope.phase === "static";

function normalizePath(path: string, type?: "page" | "layout"): string {
  // "/"にlayoutを付けると、すべてのページが対象になる
  return path === "/" && type === "layout" ? "*" : path;
}

export function createNextModules({ data, recorder, onProblem, dynamic, hasAuthInterrupts }: Deps): Record<string, ModuleExports> {
  const ensureWritable = (name: string, code: ProblemCode = "revalidate-in-render"): Scope => {
    const scope = currentScope();
    if (!scope || isRendering(scope)) throw new LabError(code, name);
    return scope;
  };

  function cookies() {
    const scope = requireScope("cookies()");
    const held = dynamic(scope, "cookies()");
    const { cookies: jar, cookieChanges } = scope.request;
    const write = (change: ReturnType<typeof readCookieArgs>) => {
      if (isRendering(scope)) throw new LabError("cookies-in-render");
      if (change.value === null) jar.delete(change.name);
      else jar.set(change.name, change.value);
      cookieChanges.push(change);
      // Server Actionでは、Cookieを変えると画面も作り直す
      scope.request.revalidated = true;
    };
    // 書き込める場所で受け取る物には、本物と同じくsizeも繰り返しも無い
    const { get, getAll, has, toString } = cookieReader(jar);
    const store = Object.assign(isRendering(scope) ? cookieReader(jar) : { get, getAll, has, toString }, {
      set: (...args: CookieArgs) => {
        write(readCookieArgs(args));
        return store;
      },
      delete: (name: string | { name: string }) => {
        write({ name: typeof name === "string" ? name : name.name, value: null });
        return store;
      },
    });
    return exotic(
      held ?? track(Promise.resolve(store), scope),
      "cookies()",
      (key) => key in store && key !== "toString",
      onProblem,
    );
  }

  function headers() {
    const scope = requireScope("headers()");
    const held = dynamic(scope, "headers()");
    const list = scope.request.headers;
    return exotic(
      held ?? track(Promise.resolve(list), scope),
      "headers()",
      (key) => ["get", "has", "entries", "forEach", "keys", "values"].includes(key),
      onProblem,
    );
  }

  function mark(scope: Scope, text: string, tag: string, kind: "stale" | "expired" = "expired"): void {
    data.mark(scope.request, tag, kind);
    // 古くするだけの印では、本物と同じく、開いている画面を作り直さない
    if (kind === "expired") scope.request.revalidated = true;
    recorder.here(scope, { kind: "revalidate", text, ms: 0 });
  }

  const cache = asModule({
    revalidatePath: (path: string, type?: "page" | "layout") => {
      const scope = ensureWritable(`revalidatePath("${path}")`);
      mark(scope, `revalidatePath("${path}")`, pathTag(normalizePath(path, type)));
    },
    revalidateTag: (tag: string, profile?: string | { expire?: number }) => {
      const scope = ensureWritable(`revalidateTag("${tag}")`);
      const now = profile === undefined || (typeof profile === "object" && profile.expire === 0);
      const text = `revalidateTag("${tag}"${profile === undefined ? "" : `, ${JSON.stringify(profile)}`})`;
      mark(scope, text, tag, now ? "expired" : "stale");
    },
    updateTag: (tag: string) => {
      const scope = ensureWritable(`updateTag("${tag}")`);
      if (scope.phase !== "action") throw new LabError("update-tag-place");
      mark(scope, `updateTag("${tag}")`, tag);
    },
    refresh: () => {
      const scope = ensureWritable("refresh()");
      scope.request.revalidated = true;
      recorder.here(scope, { kind: "revalidate", text: "refresh()", ms: 0 });
    },
    cacheLife: data.cacheLife,
    unstable_cacheLife: data.cacheLife,
    cacheTag: data.cacheTag,
    unstable_cacheTag: data.cacheTag,
    unstable_noStore: () => void dynamic(requireScope("noStore()"), "noStore()"),
    unstable_cache: (
      fn: (...args: unknown[]) => unknown,
      keyParts: string[] = [],
      { tags = [], revalidate = false }: { tags?: string[]; revalidate?: number | false } = {},
    ) => {
      const life = { stale: 0, revalidate: revalidate === false ? FOREVER : revalidate, expire: FOREVER };
      return (...args: unknown[]) => data.keepCache(fn, keyParts, args, life, tags);
    },
  });

  const inAction = () => currentScope()?.phase === "action";

  const navigation = asModule({
    redirect: (url: string, type?: "push" | "replace") => {
      throw redirectError(url, type ?? (inAction() ? "push" : "replace"), inAction() ? 303 : 307);
    },
    permanentRedirect: (url: string) => {
      throw redirectError(url, "replace", 308);
    },
    notFound: () => {
      throw httpError(404);
    },
    forbidden: () => {
      if (!hasAuthInterrupts()) throw new LabError("auth-interrupts", "forbidden");
      throw httpError(403);
    },
    unauthorized: () => {
      if (!hasAuthInterrupts()) throw new LabError("auth-interrupts", "unauthorized");
      throw httpError(401);
    },
    RedirectType: { push: "push", replace: "replace" },
  });

  const server = asModule({
    NextRequest,
    NextResponse,
    after: (task: (() => unknown) | Promise<unknown>) => {
      const scope = requireScope("after()");
      scope.request.after.push(typeof task === "function" ? task : () => task);
    },
    connection: () => {
      const scope = requireScope("connection()");
      return dynamic(scope, "connection()") ?? track(Promise.resolve(undefined), scope);
    },
  });

  return {
    "next/headers": asModule({ cookies, headers, draftMode: async () => ({ isEnabled: false }) }),
    "next/cache": cache,
    "next/navigation": navigation,
    "next/server": server,
    "server-only": {},
  };
}

/** フォントの名前から、似た形の手元のフォントを選ぶ。外からは読み込まない */
function fallbackFamily(name: string): string {
  if (/Mono|Code/.test(name)) return "ui-monospace, monospace";
  if (/Serif|Mincho|Playfair|Lora|Merriweather/.test(name)) return "ui-serif, 'Hiragino Mincho ProN', serif";
  return "ui-sans-serif, system-ui, sans-serif";
}

/** next/font/googleとnext/font/local。使った分のCSSをonCssへ渡す */
export function createFonts(onCss: (css: string) => void) {
  const font = (name: string) => (options: { variable?: string; weight?: string } = {}) => {
    const family = name.replace(/_/g, " ");
    const id = name.toLowerCase();
    const value = `'${family}', ${fallbackFamily(name)}`;
    const className = `__className_${id}`;
    const variable = `__variable_${id}`;
    onCss(
      `.${className}{font-family:${value}}${options.variable ? `.${variable}{${options.variable}:${value}}` : ""}`,
    );
    return { className, variable, style: { fontFamily: value } };
  };
  return {
    google: new Proxy<ModuleExports>(
      {},
      { get: (_, name) => (name === "__esModule" ? true : font(String(name))) },
    ),
    local: asModule({ default: font("Local_Font") }),
  };
}
