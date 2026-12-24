import type { Problem } from "./types";

/**
 * app/の中のファイル名から、URLとの対応を決める。
 * サーバーのまねと、画面（ファイルの木・URLの一覧）の両方が使う。
 */

export type SegmentType =
  | "root"
  | "static"
  | "dynamic"
  | "catchall"
  | "optional"
  | "group";

const SPECIAL = [
  "layout",
  "template",
  "error",
  "loading",
  "not-found",
  "forbidden",
  "unauthorized",
] as const;
export type SpecialFile = (typeof SPECIAL)[number];

export interface Segment {
  /** フォルダの道（例: app/blog/[slug]） */
  dir: string;
  /** フォルダの名前（例: [slug]）。ルートは空 */
  name: string;
  type: SegmentType;
  /** 動的な区切りの名前（例: slug） */
  param?: string;
  files: Partial<Record<SpecialFile, string>>;
}

export interface Route {
  kind: "page" | "handler";
  file: string;
  /** 例: /blog/[slug] */
  pattern: string;
  /** ルートのapp/から、page.tsxのあるフォルダまで */
  segments: Segment[];
}

export type Params = Record<string, string | string[]>;

export interface RouteMatch {
  route: Route;
  params: Params;
}

const CODE_FILE = /^(.+)\.(tsx|ts|jsx|js)$/;

/** app/の置き場所。src/の中に置く形もある */
export function appDirOf(paths: readonly string[]): string {
  return !paths.some((p) => p.startsWith("app/")) &&
    paths.some((p) => p.startsWith("src/app/"))
    ? "src/app"
    : "app";
}

/** フォルダの名前が、URLのどの種類の区切りになるか */
export function segmentTypeOf(name: string): {
  type: SegmentType;
  param?: string;
} {
  const optional = /^\[\[\.\.\.(.+)\]\]$/.exec(name);
  if (optional) return { type: "optional", param: optional[1] };
  const catchall = /^\[\.\.\.(.+)\]$/.exec(name);
  if (catchall) return { type: "catchall", param: catchall[1] };
  const dynamic = /^\[(.+)\]$/.exec(name);
  if (dynamic) return { type: "dynamic", param: dynamic[1] };
  if (/^\(.+\)$/.test(name)) return { type: "group" };
  return { type: "static" };
}

/** app/の中のファイルを、フォルダと種類（page、layoutなど）に分ける。決まった名前でなければnull */
export function specialFileOf(
  path: string,
  appDir: string,
): { dirs: string[]; role: string } | null {
  if (!path.startsWith(`${appDir}/`)) return null;
  const parts = path.slice(appDir.length + 1).split("/");
  const base = CODE_FILE.exec(parts.pop() ?? "")?.[1];
  if (!base) return null;
  // _で始まるフォルダは、URLに関係しない置き場所
  if (parts.some((part) => part.startsWith("_"))) return null;
  const known: readonly string[] = [
    ...SPECIAL,
    "page",
    "route",
    "global-error",
  ];
  return known.includes(base) ? { dirs: parts, role: base } : null;
}

export function buildRoutes(paths: readonly string[]): {
  routes: Route[];
  /** app/直下の区切り。どのURLにも合わないときに使う */
  root: Segment;
  problems: Problem[];
} {
  const appDir = appDirOf(paths);
  const specials = new Map<string, Segment["files"]>();
  const ends: { path: string; dirs: string[]; role: "page" | "route" }[] = [];
  for (const path of paths) {
    const special = specialFileOf(path, appDir);
    if (!special) continue;
    const { dirs, role } = special;
    if (role === "page" || role === "route") {
      ends.push({ path, dirs, role });
      continue;
    }
    const key = dirs.join("/");
    specials.set(key, { ...specials.get(key), [role]: path });
  }
  const segmentAt = (dirs: string[]): Segment => {
    const name = dirs.at(-1) ?? "";
    return {
      dir: [appDir, ...dirs].join("/"),
      name,
      ...(name ? segmentTypeOf(name) : { type: "root" as const }),
      files: specials.get(dirs.join("/")) ?? {},
    };
  };
  const routes = ends.map(({ path, dirs, role }): Route => {
    const segments = [[], ...dirs.map((_, i) => dirs.slice(0, i + 1))].map(
      segmentAt,
    );
    const shown = segments.filter((s) => s.name && s.type !== "group");
    return {
      kind: role === "page" ? "page" : "handler",
      file: path,
      pattern: `/${shown.map((s) => s.name).join("/")}`,
      segments,
    };
  });
  return { routes, root: segmentAt([]), problems: conflictsOf(routes) };
}

function conflictsOf(routes: readonly Route[]): Problem[] {
  const seen = new Map<string, Route>();
  const problems: Problem[] = [];
  for (const route of routes) {
    const other = seen.get(route.pattern);
    if (!other) {
      seen.set(route.pattern, route);
      continue;
    }
    const both = [other.file, route.file].join(" と ");
    problems.push(
      other.kind === route.kind
        ? {
            phase: "build",
            code: "parallel-pages",
            message: `You cannot have two parallel pages that resolve to the same path. (${route.pattern})`,
            hint: `${both}が、同じURL（${route.pattern}）になっています。(…)のフォルダはURLに出ないので、どちらかの置き場所を変えます。`,
            file: route.file,
          }
        : {
            phase: "build",
            code: "route-conflict",
            message: `Conflicting route and page at ${route.pattern}`,
            hint: `${both}が、同じURLを受け持っています。route.tsは、app/api/の中のように、page.tsxの無いフォルダに置きます。`,
            file: other.kind === "handler" ? other.file : route.file,
          },
    );
  }
  return [...problems, ...slugConflictsOf(routes)];
}

/** 同じURLの場所に、[slug]と[id]のような違う名前の動的なフォルダを並べたとき。(…)はURLに出ないので、またいで比べる */
function slugConflictsOf(routes: readonly Route[]): Problem[] {
  const names = new Map<string, Segment>();
  const problems = new Map<string, Problem>();
  for (const route of routes)
    route.segments.forEach((segment, i) => {
      if (!segment.param) return;
      const parents = route.segments.slice(0, i).filter((s) => s.type !== "group");
      const place = [...parents.map((s) => s.name), segment.type].join("/");
      const other = names.get(place) ?? segment;
      names.set(place, other);
      if (other.param === segment.param) return;
      problems.set(segment.dir, {
        phase: "build",
        code: "slug-names",
        message: `You cannot use different slug names for the same dynamic path ('${other.param}' !== '${segment.param}').`,
        hint: `同じ場所に、${other.name}と${segment.name}が並んでいます。どちらのフォルダがURLを受け持つか決まらないので、名前をどちらかにそろえます。`,
        file: route.file,
      });
    });
  return [...problems.values()];
}

const RANK: Record<SegmentType, number> = {
  root: 0,
  group: 0,
  static: 0,
  dynamic: 1,
  catchall: 2,
  optional: 3,
};

function matchSegments(
  segments: readonly Segment[],
  parts: readonly string[],
): { params: Params; score: string } | null {
  const params: Params = {};
  let i = 0;
  let score = "";
  for (const { type, name, param = "" } of segments) {
    if (type === "root" || type === "group") continue;
    if (type === "static") {
      if (parts[i] !== name) return null;
      i++;
    } else if (type === "dynamic") {
      if (parts[i] === undefined) return null;
      params[param] = parts[i++];
    } else {
      const rest = parts.slice(i);
      if (type === "catchall" && rest.length === 0) return null;
      if (rest.length > 0) params[param] = rest;
      i = parts.length;
    }
    score += RANK[type];
  }
  return i === parts.length ? { params, score } : null;
}

/** ページのparamsは、URLの書き方（%E6%97%A5など）のまま。route.tsのparamsだけは、元の文字に戻っている */
function paramsFor(kind: Route["kind"], params: Params): Params {
  if (kind === "handler") return params;
  const encoded = Object.entries(params).map(([name, value]) => [
    name,
    typeof value === "string" ? encodeURIComponent(value) : value.map(encodeURIComponent),
  ]);
  return Object.fromEntries(encoded);
}

/** URLの道に合うページを探す。名前の決まったフォルダを、[slug]より優先する */
export function matchRoute(
  routes: readonly Route[],
  pathname: string,
): RouteMatch | null {
  const parts = pathname
    .split("/")
    .filter(Boolean)
    .map((part) => decodeURIComponent(part));
  let best: (RouteMatch & { score: string }) | null = null;
  for (const route of routes) {
    const hit = matchSegments(route.segments, parts);
    if (hit && (!best || hit.score < best.score)) best = { route, ...hit };
  }
  return best && { route: best.route, params: paramsFor(best.route.kind, best.params) };
}

/** 動的な区切りに値を入れた、区切りの目印。値が変わると、別の画面として作り直す */
export function segmentKey(segment: Segment, params: Params): string {
  const value = segment.param ? params[segment.param] : undefined;
  return value === undefined
    ? segment.dir
    : `${segment.dir}=${[value].flat().join("/")}`;
}

/** ページのURLの一覧。[slug]のように値で変わるものは、そのままの形で返す */
export function listUrls(paths: readonly string[]): string[] {
  return buildRoutes(paths)
    .routes.map((route) => route.pattern)
    .sort();
}
