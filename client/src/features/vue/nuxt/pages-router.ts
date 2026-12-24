// app/pages/のファイル名からURLを決める規則。Nuxt 4の「pages」の説明にある形だけを扱う。
// 親子の入れ子（users.vueとusers/フォルダが両方ある形）と、名前付きビュー（@）は扱わない。

type Part =
  | { kind: "text"; text: string }
  | { kind: "param"; name: string; optional: boolean }
  | { kind: "rest"; name: string };

export interface PageRoute {
  file: string;
  /** Vue Routerのpathの書き方。読みやすいよう、Nuxtが付ける`()`は省いている */
  path: string;
  segments: readonly (readonly Part[])[];
}

export type PageResult =
  { ok: true; route: PageRoute } | { ok: false; reason: string };

export type RouteParams = Record<string, string | string[]>;

const TOKEN =
  /\[\[([\w-]+)\]\]|\[\.\.\.([\w-]+)\]|\[([\w-]+)\]|([^[\]]+)|([[\]])/g;

function parseSegment(segment: string): Part[] | null {
  const parts: Part[] = [];
  for (const [, optional, rest, param, text, stray] of segment.matchAll(
    TOKEN,
  )) {
    if (stray) return null;
    if (optional) parts.push({ kind: "param", name: optional, optional: true });
    else if (rest) parts.push({ kind: "rest", name: rest });
    else if (param) parts.push({ kind: "param", name: param, optional: false });
    else parts.push({ kind: "text", text });
  }
  return parts;
}

const pathOf = (part: Part): string => {
  if (part.kind === "text") return part.text;
  if (part.kind === "rest") return `:${part.name}(.*)*`;
  return `:${part.name}${part.optional ? "?" : ""}`;
};

/** ファイル名（app/pages/より後ろ）から、ルートを作る */
export function routeOfPage(input: string): PageResult {
  const file = input.trim().replace(/^\/?(?:app\/)?pages\//, "");
  if (file === "") return { ok: false, reason: "ファイル名が空です" };
  if (!file.endsWith(".vue")) {
    return { ok: false, reason: "末尾に.vueを付けます" };
  }
  if (/\s/.test(file)) {
    return { ok: false, reason: "ファイル名の空白を取ります" };
  }
  const names = file.slice(0, -".vue".length).split("/");
  if (names.some((name) => name === "")) {
    return { ok: false, reason: "/の前か後ろに、名前がありません" };
  }
  // (marketing)のような丸かっこのフォルダは、URLに出ない
  const visible = names.filter(
    (name, i) => i === names.length - 1 || !/^\(.+\)$/.test(name),
  );
  if (visible.at(-1) === "index") visible.pop();
  const segments: Part[][] = [];
  for (const name of visible) {
    const parts = parseSegment(name);
    if (!parts) {
      return { ok: false, reason: `${name}の角かっこの対と、中の名前を見ます` };
    }
    segments.push(parts);
  }
  const path = `/${segments.map((parts) => parts.map(pathOf).join("")).join("/")}`;
  return { ok: true, route: { file, path, segments } };
}

function matchSegment(
  parts: readonly Part[],
  value: string,
): Record<string, string> | null {
  const names: string[] = [];
  const pattern = parts
    .map((part) => {
      if (part.kind === "text") {
        return part.text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      }
      names.push(part.name);
      return "(.+?)";
    })
    .join("");
  const match = value.match(new RegExp(`^${pattern}$`, "i"));
  if (!match) return null;
  return Object.fromEntries(names.map((name, i) => [name, match[i + 1]]));
}

function matchFrom(
  segments: PageRoute["segments"],
  values: readonly string[],
): RouteParams | null {
  const [parts, ...others] = segments;
  if (!parts) return values.length === 0 ? {} : null;
  const [first] = parts;
  if (parts.length === 1 && first.kind === "rest") {
    // 何も続かないURLでは、名前ごと入らない（Vue Routerと同じ）
    return values.length > 0 ? { [first.name]: [...values] } : {};
  }
  if (values.length > 0) {
    const found = matchSegment(parts, values[0]);
    const rest = found && matchFrom(others, values.slice(1));
    if (found && rest) return { ...found, ...rest };
  }
  if (parts.length === 1 && first.kind === "param" && first.optional) {
    return matchFrom(others, values);
  }
  return null;
}

/** 決まった文字の多いルートほど先に当てる。[...slug]は最後 */
function specificity({ segments }: PageRoute): number {
  return segments.reduce((score, parts) => {
    if (parts.some(({ kind }) => kind === "rest")) return score - 100;
    if (parts.every(({ kind }) => kind === "text")) return score + 10;
    return score + (parts.length > 1 ? 6 : 4);
  }, 0);
}

export interface PageMatch {
  route: PageRoute;
  params: RouteParams;
}

/** URLを開いたときに使われるページ。合うものが無ければnull（404） */
export function matchPage(
  routes: readonly PageRoute[],
  url: string,
): PageMatch | null {
  const [path] = url.trim().split(/[?#]/);
  const values = path
    .split("/")
    .filter(Boolean)
    .map((value) => {
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    });
  const sorted = [...routes].sort((a, b) => specificity(b) - specificity(a));
  for (const route of sorted) {
    const params = matchFrom(route.segments, values);
    if (params) return { route, params };
  }
  return null;
}
