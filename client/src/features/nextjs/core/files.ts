import { appDirOf, buildRoutes, segmentTypeOf, specialFileOf } from "./routes";

/** ファイルの木を表示し、足す・名前を変える・消すための純関数 */

type Files = Readonly<Record<string, string>>;

export interface TreeFolder {
  kind: "folder";
  /** 中身が1つのフォルダだけのときは、app/blogのようにまとめて表示する */
  name: string;
  path: string;
  children: TreeNode[];
}

export interface TreeFile {
  kind: "file";
  name: string;
  path: string;
}

export type TreeNode = TreeFolder | TreeFile;

/** フォルダを先に、名前の順に並べた木 */
export function treeOf(paths: readonly string[]): TreeNode[] {
  const build = (prefix: string): TreeNode[] => {
    const inside = paths.filter((path) => path.startsWith(prefix)).map((path) => path.slice(prefix.length));
    const folders = [...new Set(inside.filter((rest) => rest.includes("/")).map((rest) => rest.split("/")[0]))].sort();
    const files = inside.filter((rest) => !rest.includes("/")).sort();
    return [
      ...folders.map((name): TreeFolder => {
        const path = `${prefix}${name}`;
        const children = build(`${path}/`);
        const [only] = children;
        return children.length === 1 && only.kind === "folder"
          ? { ...only, name: `${name}/${only.name}` }
          : { kind: "folder", name, path, children };
      }),
      ...files.map((name): TreeFile => ({ kind: "file", name, path: `${prefix}${name}` })),
    ];
  };
  return build("");
}

const EXTENSION = /\.(tsx|ts|jsx|js|css|json)$/;

/** 足せない名前なら、直し方を返す。足せるならnull */
export function checkPath(path: string, files: Files): string | null {
  if (!path) return "ファイルの名前を、フォルダから書きます（例: app/about/page.tsx）";
  if (path in files) return `${path}は、もうあります`;
  if (path.startsWith("/") || path.includes("//") || path.split("/").some((part) => part === "." || part === ".."))
    return "はじめの/を付けずに、フォルダ/ファイルの形で書きます";
  if (/[\s\\:*?"<>|]/.test(path)) return "名前には、空白と記号（\\ : * ? \" < > |）を使いません";
  if (!EXTENSION.test(path)) return "名前の最後に、.tsxや.tsを付けます（例: page.tsx）";
  return null;
}

/** 貼り付けた道の、余分な書き方をそろえる */
export const tidyPath = (input: string): string => input.trim().replace(/^\.?\/+/, "").replace(/\/{2,}/g, "/");

/** そのファイルを足すと何が起きるか。URLが増えるときは、そのURLを伝える */
export function effectOf(path: string, files: Files): string {
  const paths = [...Object.keys(files), path];
  const appDir = appDirOf(paths);
  const special = specialFileOf(path, appDir);
  if (!special) {
    const wrong = path.startsWith(`${appDir}/`) && /(^|\/)(index|Page|pages?)\.\w+$/.test(path);
    return wrong
      ? "app/の中で画面になるのは、page.tsxという名前のファイルです"
      : "URLは増えません。ほかのファイルからimportして使います";
  }
  const route = buildRoutes(paths).routes.find(({ file }) => file === path);
  if (route) {
    const { pattern } = route;
    const dynamic = route.segments.find((segment) => segment.param);
    const example = pattern.replace(/\[{1,2}(?:\.{3})?([^\]]+)\]{1,2}/g, "$1の値");
    if (route.kind === "handler") return `${pattern}が、データを返すURLになります`;
    return dynamic ? `${example}のURLを、まとめて受け持ちます` : `${pattern}が、開けるURLになります`;
  }
  const place = special.dirs.filter((dir) => segmentTypeOf(dir).type !== "group").join("/");
  const area = place ? `/${place}とその下のページ` : "すべてのページ";
  return EFFECTS[special.role]?.(area) ?? "";
}

const EFFECTS: Record<string, (area: string) => string> = {
  layout: (area) => `${area}を包む、共通の枠になります`,
  template: (area) => `${area}を包みます。移動するたびに作り直されます`,
  loading: (area) => `${area}のデータを待つ間に表示されます`,
  error: (area) => `${area}で起きたエラーを受け止めます`,
  "not-found": (area) => `${area}で、見つからないときに表示されます`,
  forbidden: (area) => `${area}で、forbidden()を呼んだときに表示されます`,
  unauthorized: (area) => `${area}で、unauthorized()を呼んだときに表示されます`,
};

const RESERVED = /^(arguments|await|break|case|catch|class|const|continue|debugger|default|delete|do|else|enum|eval|export|extends|false|finally|for|function|if|import|in|instanceof|interface|let|new|null|package|params|private|protected|public|return|static|super|switch|this|throw|true|try|typeof|var|void|while|with|yield)$/;

const wordsOf = (name: string): string[] => name.match(/[A-Za-z0-9]+/g) ?? [];

const pascalOf = (words: readonly string[]) => words.map((word) => word[0].toUpperCase() + word.slice(1)).join("");

/** フォルダの名前から作る、部品の名前（about → AboutPage） */
function componentName(path: string, suffix: string): string {
  const folder = path.split("/").at(-2) ?? "";
  const name = folder === "app" ? "" : pascalOf(wordsOf(folder));
  return `${/^\d/.test(name) ? "" : name}${suffix}`;
}

/** [post-id]のような、そのままでは変数の名前にできないparamsを受け取る書き方 */
function paramNames(param: string): { key: string; local: string; taken: string } {
  if (/^[\p{ID_Start}$_][\p{ID_Continue}$]*$/u.test(param) && !RESERVED.test(param))
    return { key: param, local: param, taken: param };
  const [first = "", ...rest] = wordsOf(param);
  const camel = first + pascalOf(rest);
  const local = /^[A-Za-z]/.test(camel) && !RESERVED.test(camel) ? camel : "value";
  const key = JSON.stringify(param);
  return { key, local, taken: `${key}: ${local}` };
}

/** 足したファイルの、はじめの中身。名前の決まったファイルには、動く形を入れる */
export function templateFor(path: string): string {
  const base = path.split("/").at(-1) ?? "";
  const folder = path.split("/").at(-2) ?? "";
  const role = base.replace(EXTENSION, "");
  const { type, param } = segmentTypeOf(folder);
  if (path.endsWith(".module.css")) return `.title {\n  color: teal;\n}\n`;
  if (path.endsWith(".css")) return "";
  if (path.endsWith(".json")) return "{}\n";
  if (role === "page" && param) {
    const { key, local, taken } = paramNames(param);
    const field = { catchall: `${key}: string[]`, optional: `${key}?: string[]` }[type as string] ?? `${key}: string`;
    const shown = { catchall: `${local}.join(" / ")`, optional: `(${local} ?? []).join(" / ")` }[type as string] ?? local;
    return `export default async function ${componentName(path, "Page")}({
  params,
}: {
  params: Promise<{ ${field} }>;
}) {
  const { ${taken} } = await params;
  return <h1>{${shown}}のページ</h1>;
}
`;
  }
  if (/^(src\/)?app\/layout\.\w+$/.test(path))
    return `export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
`;
  const templates: Record<string, string> = {
    page: `export default function ${componentName(path, "Page")}() {
  return <h1>${folder === "app" ? "トップ" : folder}のページ</h1>;
}
`,
    layout: `export default function ${componentName(path, "Layout")}({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <section>
      <p>${folder}の共通の枠</p>
      {children}
    </section>
  );
}
`,
    template: `export default function ${componentName(path, "Template")}({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div>{children}</div>;
}
`,
    loading: `export default function Loading() {
  return <p>読み込み中…</p>;
}
`,
    "not-found": `export default function NotFound() {
  return <h1>ページが見つかりません</h1>;
}
`,
    error: `"use client";

export default function ErrorView({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div role="alert">
      <p>表示できませんでした: {error.message}</p>
      <button onClick={reset}>もう一度表示する</button>
    </div>
  );
}
`,
    route: `export async function GET() {
  return Response.json({ ok: true });
}
`,
    proxy: `import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  return NextResponse.next();
}
`,
  };
  if (templates[role]) return templates[role];
  const name = pascalOf(wordsOf(role));
  return path.endsWith("x")
    ? `export default function ${/^[A-Z]/.test(name) ? name : `Component${name}`}() {
  return <p>${role}</p>;
}
`
    : "";
}

/** 名前を変える。並び順は変えない */
export const renameFile = (files: Files, from: string, to: string): Record<string, string> =>
  Object.fromEntries(Object.entries(files).map(([path, code]) => [path === from ? to : path, code]));

export function removeFile(files: Files, path: string): Record<string, string> {
  return Object.fromEntries(Object.entries(files).filter(([name]) => name !== path));
}

/** いまのファイルに、答えのファイルを重ねる。nullのファイルは消す */
export function applyFiles(files: Files, changes: Readonly<Record<string, string | null>>): Record<string, string> {
  return Object.fromEntries(
    Object.entries({ ...files, ...changes }).filter((entry): entry is [string, string] => entry[1] !== null),
  );
}

export const sameFiles = (a: Files, b: Files): boolean => {
  const names = Object.keys(a);
  return names.length === Object.keys(b).length && names.every((name) => a[name] === b[name]);
};
