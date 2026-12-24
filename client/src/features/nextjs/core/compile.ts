import { transform } from "sucrase";
import { noteMark } from "@/lib/challenge-check";
import {
  findBrokenTag,
  findDirectives,
  findExports,
  findImports,
  parseSource,
  type ExportInfo,
  type ImportInfo,
  type Source,
} from "./parse";
import { makeProblem } from "./problems";
import { rewriteDirectives } from "./rewrite";
import { appDirOf, buildRoutes, specialFileOf } from "./routes";
import type { CompiledApp, CompiledModule, FilePlace, Problem } from "./types";

/** 仮想のプロジェクトのファイルを、サーバーとブラウザのまねで動かせる形に変換し、組み立てのときに分かる誤りを集める */

type Files = Readonly<Record<string, string>>;

const CODE = /\.(tsx|ts|jsx|js|mjs)$/;
const EXTENSIONS = ["", ".tsx", ".ts", ".jsx", ".js", ".json", ".css"];

/** ブラウザで動く部品だけが使える物 */
const CLIENT_ONLY: Record<string, readonly string[]> = {
  react: [
    "useState",
    "useEffect",
    "useLayoutEffect",
    "useInsertionEffect",
    "useReducer",
    "useRef",
    "useContext",
    "createContext",
    "useTransition",
    "useOptimistic",
    "useActionState",
    "useSyncExternalStore",
    "useDeferredValue",
    "useImperativeHandle",
    "useEffectEvent",
    "Component",
    "PureComponent",
  ],
  "react-dom": ["useFormStatus", "useFormState", "createPortal", "flushSync"],
  "next/navigation": [
    "useRouter",
    "usePathname",
    "useSearchParams",
    "useParams",
    "useSelectedLayoutSegment",
    "useSelectedLayoutSegments",
  ],
};

/** サーバーの部品だけが使える物。空の配列は、読み込むだけで誤りになる */
const SERVER_ONLY: Record<string, readonly string[]> = {
  "server-only": [],
  "next/headers": [],
  "next/cache": [
    "revalidatePath",
    "revalidateTag",
    "updateTag",
    "refresh",
    "cacheLife",
    "cacheTag",
    "unstable_cache",
  ],
};

/** この模擬環境が持っている、プロジェクトの外の部品 */
export const PROVIDED: ReadonlySet<string> = new Set([
  "react",
  "react-dom",
  "react/jsx-runtime",
  "react/jsx-dev-runtime",
  "server-only",
  "client-only",
  "next",
  "next/cache",
  "next/dynamic",
  "next/font/google",
  "next/font/local",
  "next/form",
  "next/headers",
  "next/image",
  "next/link",
  "next/navigation",
  "next/script",
  "next/server",
]);

const SEGMENT_CONFIG = ["dynamic", "revalidate", "fetchCache", "runtime"];

interface Analyzed {
  path: string;
  code: string;
  source: Source;
  imports: ImportInfo[];
  exports: ExportInfo[];
  directive: CompiledModule["directive"];
  deps: Record<string, string>;
}

const dirOf = (path: string) => path.split("/").slice(0, -1);

/** importの書き方から、プロジェクトの中のファイルを探す。無ければnull */
export function resolveImport(
  spec: string,
  from: string,
  files: Files,
): string | null {
  const alias = spec.startsWith("@/");
  const inSrc = appDirOf(Object.keys(files)) === "src/app";
  const parts = alias ? (inSrc ? ["src"] : []) : dirOf(from);
  for (const part of (alias ? spec.slice(2) : spec).split("/")) {
    if (part === "..") parts.pop();
    else if (part !== ".") parts.push(part);
  }
  const path = parts.join("/");
  for (const end of [...EXTENSIONS, "/index.tsx", "/index.ts"])
    if (`${path}${end}` in files) return `${path}${end}`;
  return null;
}

const isLocal = (spec: string) => /^(\.{1,2}\/|@\/|\.{1,2}$)/.test(spec);

function syntaxProblem(error: unknown, file: string): Problem {
  const raw = error instanceof Error ? error.message : String(error);
  const at = /\((\d+):(\d+)\)/.exec(raw);
  return makeProblem("syntax", raw.replace(/^Error transforming [^:]+: /, ""), {
    file,
    line: at ? Number(at[1]) : undefined,
  });
}

function analyze(
  path: string,
  code: string,
  files: Files,
  cacheComponents: boolean,
  provided: ReadonlySet<string>,
  problems: Problem[],
): Analyzed | null {
  let source: Source;
  try {
    source = parseSource(code, {
      jsx: /x$/.test(path) || path.endsWith(".js"),
      ts: /\.tsx?$/.test(path),
    });
  } catch (error) {
    problems.push(syntaxProblem(error, path));
    return null;
  }
  const broken = findBrokenTag(source);
  if (broken) {
    problems.push(
      makeProblem("jsx-close", broken.name, { file: path, line: broken.line }),
    );
    return null;
  }
  const imports = findImports(source);
  const exports = findExports(source);
  const uses = findDirectives(source);
  const first = uses.find((use) => use.place === "file")?.value;
  const directive =
    first === "use client"
      ? "client"
      : first === "use server"
        ? "server"
        : first?.startsWith("use cache")
          ? "cache"
          : null;
  for (const { value, line, place } of uses) {
    const where = { file: path, line };
    if (place === "stray")
      problems.push(makeProblem("directive-position", value, where));
    else if (value === "use server" && directive === "client")
      problems.push(makeProblem("action-in-client", "", where));
    else if (value.startsWith("use cache") && !cacheComponents)
      problems.push(makeProblem("cache-flag", value, where));
  }
  if (directive === "server" || directive === "cache")
    for (const { line, fn } of exports) {
      if (!fn || fn.async) continue;
      problems.push(
        directive === "server"
          ? makeProblem("action-not-async", "", { file: path, line })
          : makeProblem("cache-not-async", "use cache", { file: path, line }),
      );
    }

  const deps: Record<string, string> = {};
  for (const { spec, line, typeOnly } of imports) {
    if (typeOnly || provided.has(spec)) continue;
    const where = { file: path, line };
    if (spec === "next/router")
      problems.push(makeProblem("next-router", "", where));
    else if (!isLocal(spec))
      problems.push(makeProblem("package-missing", spec, where));
    else {
      const found = resolveImport(spec, path, files);
      if (found) deps[spec] = found;
      else problems.push(makeProblem("module-not-found", spec, where));
    }
  }
  return { path, code, source, imports, exports, directive, deps };
}

/** next.config.tsに、cacheComponents: trueがあるか。設定のファイルは、サイトの画面の中では動かさない */
export function hasCacheComponents(files: Files): boolean {
  const config = Object.entries(files).find(([path]) =>
    /^next\.config\.(ts|js|mjs)$/.test(path),
  )?.[1];
  if (!config) return false;
  const code = config.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
  return /\bcacheComponents\s*:\s*true\b/.test(code);
}

/** CSSのクラス名を、ファイルごとに違う名前へ変える（CSS Modules） */
export function scopeCss(
  css: string,
  path: string,
): { css: string; names: Record<string, string> } {
  const names: Record<string, string> = {};
  const file = (path.split("/").pop() ?? "").replace(/\.module\.css$/, "");
  let hash = 0;
  for (const char of path) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const suffix = hash.toString(36).slice(0, 5);
  // 波括弧の中（値）は変えず、セレクターの中の.nameだけを変える
  const scoped = css.replace(
    /([^{}]*)(\{)/g,
    (_, selector: string, brace: string) =>
      selector.replace(/\.(-?[A-Za-z_][\w-]*)/g, (__, name: string) => {
        names[name] = `${file}_${name}__${suffix}`;
        return `.${names[name]}`;
      }) + brace,
  );
  return { css: scoped, names };
}

function compileCode(
  analyzed: Analyzed,
  size: number,
  problems: Problem[],
): CompiledModule | null {
  const { path, code, directive, exports, deps } = analyzed;
  try {
    const plain = transform(code, {
      transforms: ["typescript", "jsx"],
      jsxRuntime: "automatic",
      production: false,
      filePath: path,
      disableESTransforms: true,
    }).code;
    const { code: marked, notAsync, awaitOutside } = rewriteDirectives(plain, path);
    for (const line of awaitOutside) problems.push(makeProblem("await-not-async", directive ?? "", { file: path, line }));
    for (const { line, value } of notAsync)
      problems.push(
        value === "use server"
          ? makeProblem("action-not-async", "", { file: path, line })
          : makeProblem("cache-not-async", value, { file: path, line }),
      );
    return {
      path,
      code: transform(marked, {
        transforms: ["imports"],
        disableESTransforms: true,
      }).code,
      directive,
      exports: exports.map(({ name }) => name),
      deps,
      size,
    };
  } catch (error) {
    problems.push(syntaxProblem(error, path));
    return null;
  }
}

/** サーバーの部品として読み込まれる側か、ブラウザの部品として読み込まれる側かをたどり、境目の誤りを探す */
function checkBoundary(
  analyzed: ReadonlyMap<string, Analyzed>,
  entries: readonly string[],
): Problem[] {
  const problems = new Map<string, Problem>();
  const seen = new Set<string>();
  const report = (problem: Problem) =>
    problems.set(`${problem.file}:${problem.line}:${problem.code}`, problem);

  const visit = (path: string, inherited: "server" | "client") => {
    const file = analyzed.get(path);
    if (!file) return;
    // "use server"のファイルは、どちらから読み込んでもサーバーで動く
    const side =
      file.directive === "client"
        ? "client"
        : file.directive === "server"
          ? "server"
          : inherited;
    const key = `${side}:${path}`;
    if (seen.has(key)) return;
    seen.add(key);
    const table = side === "server" ? CLIENT_ONLY : SERVER_ONLY;
    for (const { spec, names, line, typeOnly } of file.imports) {
      const limited = table[spec];
      if (!limited || typeOnly) continue;
      const code = side === "server" ? "client-hook" : "server-api";
      if (limited.length === 0) {
        report(makeProblem(code, spec, { file: path, line }));
        continue;
      }
      for (const used of names)
        if (limited.includes(used.name))
          report(
            makeProblem(code, used.name, { file: path, line: used.line }),
          );
    }
    for (const next of Object.values(file.deps)) visit(next, side);
  };
  for (const path of entries) visit(path, "server");
  return [...problems.values()];
}

/** ファイルの置き場所ごとの決まり */
function checkConventions(
  analyzed: ReadonlyMap<string, Analyzed>,
  paths: readonly string[],
  cacheComponents: boolean,
): Problem[] {
  const appDir = appDirOf(paths);
  const problems: Problem[] = [];
  const { routes, problems: conflicts } = buildRoutes(paths);
  problems.push(...conflicts);
  const orphan = routes.find((r) => r.kind === "page");
  if (orphan && !orphan.segments.some((s) => s.files.layout))
    problems.push(
      makeProblem("missing-layout", orphan.file.replace(`${appDir}/`, ""), {
        file: orphan.file,
      }),
    );
  for (const file of analyzed.values()) {
    const role = specialFileOf(file.path, appDir)?.role;
    const lineOf = (name: string) =>
      file.exports.find((e) => e.name === name)?.line;
    if (role?.endsWith("error") && file.directive !== "client")
      problems.push(
        makeProblem("error-needs-client", file.path, {
          file: file.path,
          line: 1,
        }),
      );
    if (role && file.directive === "client")
      for (const name of ["metadata", "generateMetadata"])
        if (lineOf(name))
          problems.push(
            makeProblem("client-metadata", name, {
              file: file.path,
              line: lineOf(name),
            }),
          );
    if (role && cacheComponents)
      for (const name of SEGMENT_CONFIG)
        if (lineOf(name))
          problems.push(
            makeProblem("segment-config", name, {
              file: file.path,
              line: lineOf(name),
            }),
          );
    const proxy = /^(src\/)?(proxy|middleware)\.(ts|js)$/.exec(file.path)?.[2];
    if (proxy && !lineOf(proxy) && !lineOf("default"))
      problems.push(makeProblem("proxy-export", file.path, { file: file.path }));
  }
  return problems;
}

/** サーバーで動き始める入口のファイル */
export function entryFiles(paths: readonly string[]): string[] {
  const appDir = appDirOf(paths);
  return paths.filter(
    (path) =>
      specialFileOf(path, appDir) ||
      /^(src\/)?(proxy|middleware)\.(ts|js)$/.test(path),
  );
}

/** {と}の数が合わない所。閉じ忘れなら、そのまとまりの見出しを返す。余りなら、見出しはnull */
export function unevenBrace(css: string): { heading: string | null; line: number } | null {
  // コメントと文字列の中の括弧は数えない。行の位置を変えないように、空白へ置き換える
  const bare = css.replace(/\/\*[\s\S]*?(\*\/|$)|"[^"\n]*"|'[^'\n]*'/g, (text) => text.replace(/[^\n]/g, " "));
  const lineAt = (index: number) => bare.slice(0, index).split("\n").length;
  const opened: number[] = [];
  for (const { index, 0: brace } of bare.matchAll(/[{}]/g)) {
    if (brace === "{") opened.push(index);
    else if (opened.pop() === undefined) return { heading: null, line: lineAt(index) };
  }
  const last = opened.at(-1);
  if (last === undefined) return null;
  const start = Math.max(...["{", "}", ";"].map((mark) => bare.lastIndexOf(mark, last - 1))) + 1;
  // すぐ上のコメントを見出しに入れないように、始まりはコメントを消した側で探す
  const at = last - bare.slice(start, last).trimStart().length;
  return { heading: css.slice(at, last).trim(), line: lineAt(at) };
}

/** 閉じ忘れで止まるのは、Tailwindが読むCSSだけ。ふつうのCSSは、終わりで閉じた物として読まれる（16.5.3で確かめた） */
function checkCss(path: string, css: string): Problem[] {
  const isTailwind = TAILWIND_IMPORT.test(css);
  const uneven = unevenBrace(css);
  if (!uneven || (uneven.heading !== null && !isTailwind)) return [];
  const { heading, line } = uneven;
  const message = heading !== null ? `Missing closing } at ${heading}` : isTailwind ? "Missing opening {" : "Parsing CSS source code failed";
  return [makeProblem("css-brace", message, { file: path, line })];
}

const TAILWIND_IMPORT = /@import\s+["']tailwindcss["']/;

/** providedには、プロジェクトの外から読み込める部品の名前を渡す */
export function compileProject(files: Files, provided: ReadonlySet<string> = PROVIDED): CompiledApp {
  const problems: Problem[] = [];
  const modules: CompiledModule[] = [];
  const analyzed = new Map<string, Analyzed>();
  const paths = Object.keys(files);
  const cacheComponents = hasCacheComponents(files);
  const encoder = new TextEncoder();
  for (const [path, code] of Object.entries(files)) {
    const size = encoder.encode(code).length;
    const base = { path, directive: null, exports: [], deps: {}, size };
    if (path.endsWith(".css")) problems.push(...checkCss(path, code));
    if (path.endsWith(".module.css")) {
      const { css, names } = scopeCss(code, path);
      modules.push({
        ...base,
        code: `module.exports=${JSON.stringify(names)}`,
        css,
      });
    } else if (path.endsWith(".css")) {
      // Tailwindの書き方は、そのままではブラウザが読めない
      modules.push({ ...base, code: "", ...(TAILWIND_IMPORT.test(code) ? { css: "", tailwind: code } : { css: code }) });
    } else if (path.endsWith(".json")) {
      modules.push({ ...base, code: `module.exports=${code}` });
    } else if (path.startsWith(".env")) {
      modules.push({ ...base, code });
    } else if (CODE.test(path) && !path.endsWith(".d.ts")) {
      const result = analyze(path, code, files, cacheComponents, provided, problems);
      if (!result) continue;
      analyzed.set(path, result);
      const compiled = compileCode(result, size, problems);
      if (compiled) modules.push(compiled);
    }
  }
  problems.push(
    ...checkConventions(analyzed, paths, cacheComponents),
    ...checkBoundary(analyzed, entryFiles(paths)),
  );
  return { modules, problems };
}

/** 空欄（___）が残っているファイル。残っているあいだは動かさない。元の行を説明にして控えに残した物は数えない */
export function filesWithBlank(files: Files): string[] {
  return Object.entries(files)
    .filter(([, code]) => code.split("\n").some((row) => /(^|[^\w$])_{3,}(?![\w$])/.test(row) && !noteMark(row)))
    .map(([path]) => path);
}

/** 'use client'のファイルから読み込まれる物も合わせて、ブラウザにコードが届くファイルを並べる */
export function sentFiles({ modules }: CompiledApp, clientFiles: readonly string[]): string[] {
  const byPath = new Map(modules.map((m) => [m.path, m]));
  const sent = new Set<string>();
  const visit = (path: string) => {
    const module = byPath.get(path);
    // Server Actionのファイルは、番号だけが届く。CSSは、部品のコードではない
    if (!module || sent.has(path) || module.directive === "server" || path.endsWith(".css")) return;
    sent.add(path);
    Object.values(module.deps).forEach(visit);
  };
  clientFiles.forEach(visit);
  return [...sent];
}

/** ファイルがどこで動くか。ファイルの木に印を付けるために使う */
export function placesOf(app: CompiledApp): Record<string, FilePlace> {
  const byPath = new Map(app.modules.map((m) => [m.path, m]));
  const sides = new Map<string, Set<"server" | "client">>();
  const visit = (path: string, inherited: "server" | "client") => {
    const module = byPath.get(path);
    if (!module) return;
    const side =
      module.directive === "client"
        ? "client"
        : module.directive === "server"
          ? "server"
          : inherited;
    const seen = sides.get(path) ?? new Set();
    if (seen.has(side)) return;
    sides.set(path, seen.add(side));
    for (const next of Object.values(module.deps)) visit(next, side);
  };
  for (const path of entryFiles([...byPath.keys()])) visit(path, "server");
  const places: Record<string, FilePlace> = {};
  for (const { path } of app.modules) {
    const used = sides.get(path);
    places[path] = path.endsWith(".css")
      ? "style"
      : /^(next\.config|\.env)/.test(path)
        ? "config"
        : used?.size === 2
          ? "both"
          : used?.has("client")
            ? "browser"
            : "server";
  }
  return places;
}
