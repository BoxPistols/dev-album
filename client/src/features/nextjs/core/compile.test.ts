import { describe, expect, it, vi } from "vitest";
import {
  compileProject,
  filesWithBlank,
  hasCacheComponents,
  placesOf,
  resolveImport,
  scopeCss,
  unevenBrace,
  sentFiles,
} from "./compile";

const LAYOUT = `export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ja"><body>{children}</body></html>;
}`;

const problemsOf = (files: Record<string, string>) =>
  compileProject({ "app/layout.tsx": LAYOUT, ...files }).problems.map(
    ({ code, file, line }) => [code, file, line],
  );

const page = (code: string) => problemsOf({ "app/page.tsx": code });

describe("組み立てのときに分かる誤り", () => {
  it("ふつうのページには、誤りが無い", () => {
    expect(
      page(
        `import Link from "next/link";\nexport default async function Page() {\n  return <Link href="/a">It's a</Link>;\n}`,
      ),
    ).toEqual([]);
  });

  it("サーバーの部品でuseStateを読み込むと、その行を示す", () => {
    expect(
      page(
        `import Link from "next/link";\nimport { useState } from "react";\nexport default function Page() { const [a] = useState(0); return <Link href="/">{a}</Link>; }`,
      ),
    ).toEqual([["client-hook", "app/page.tsx", 2]]);
  });

  it("サーバーの部品から読み込まれたファイルも、サーバーの部品として調べる", () => {
    const counter = `import { useState } from "react";\nexport function Counter() { const [n] = useState(0); return <b>{n}</b>; }`;
    const home = `import { Counter } from "@/components/Counter";\nexport default function Page() { return <Counter />; }`;
    expect(
      problemsOf({ "app/page.tsx": home, "components/Counter.tsx": counter }),
    ).toEqual([["client-hook", "components/Counter.tsx", 1]]);
    expect(
      problemsOf({
        "app/page.tsx": home,
        "components/Counter.tsx": `"use client";\n${counter}`,
      }),
    ).toEqual([]);
  });

  it("どこからも使われていないファイルは、境目の誤りにしない", () => {
    expect(
      problemsOf({
        "app/page.tsx": `export default function Page() { return null; }`,
        "components/Old.tsx": `import { useState } from "react";\nexport const Old = () => useState(0);`,
      }),
    ).toEqual([]);
  });

  it("ブラウザの部品でnext/headersを読み込むと、その行を示す", () => {
    expect(
      page(
        `"use client";\nimport { cookies } from "next/headers";\nexport default function Page() { cookies(); return null; }`,
      ),
    ).toEqual([["server-api", "app/page.tsx", 2]]);
  });

  it("先頭に無い'use client'と、'use client'の中の'use server'を見つける", () => {
    expect(
      page(
        `import a from "./a";\n"use client";\nexport default function Page() { return <p>{a}</p>; }`,
      ),
    ).toEqual([
      ["directive-position", "app/page.tsx", 2],
      ["module-not-found", "app/page.tsx", 1],
    ]);
    expect(
      page(
        `"use client";\nexport default function Page() {\n  async function save() {\n    "use server";\n  }\n  return <form action={save} />;\n}`,
      ),
    ).toEqual([["action-in-client", "app/page.tsx", 4]]);
  });

  it("コメントのあとの'use client'は、先頭として扱う", () => {
    expect(
      page(
        `// 数を数える部品\n'use client'\nimport { useState } from "react";\nexport default function Page() { return <p>{useState(0)[0]}</p>; }`,
      ),
    ).toEqual([]);
  });

  it("1つのexportに並べた関数も、asyncを調べる", () => {
    expect(
      problemsOf({
        "app/page.tsx": `import { a } from "./actions";\nexport default function Page() { return <form action={a} />; }`,
        "app/actions.ts": `"use server";\nexport const a = async () => {}, b = () => {};`,
      }).map(([code]) => code),
    ).toEqual(["action-not-async"]);
  });

  it("asyncの無いServer Actionを見つける", () => {
    expect(
      problemsOf({
        "app/page.tsx": `import { a, b } from "./actions";\nexport default function Page() { return <form action={a}><button formAction={b}>x</button></form>; }`,
        "app/actions.ts": `"use server";\nexport async function a() {}\nexport function b() {}\nexport const c = async () => {};\nexport const d = () => {};`,
      }),
    ).toEqual([
      ["action-not-async", "app/actions.ts", 3],
      ["action-not-async", "app/actions.ts", 5],
    ]);
  });

  it.each([
    ["関数の宣言", `export default function Page({ params }) {\n  const { slug } = await params;\n  return <p>{slug}</p>;\n}`, 2],
    ["アロー関数", `const Page = ({ params }) => {\n  const { slug } = await params;\n  return <p>{slug}</p>;\n};\nexport default Page;`, 2],
    ["asyncの関数の中の、asyncの無い関数", `export default async function Page() {\n  const list = await get();\n  return list.map((id) => {\n    return await load(id);\n  });\n}`, 4],
    ["かっこの無い引数の、1つの式だけの関数", `export default async function Page() {\n  const load = async (id) =>\n    id => await get(id);\n  return load(1);\n}`, 3],
    ["ブラウザの部品の中の関数", `"use client";\nexport default function Page() {\n  const load = () => {\n    await fetch("/api");\n  };\n  return <button onClick={load}>a</button>;\n}`, 4],
    ["for await", `export default function Page() {\n  const read = (items) => {\n    for await (const item of items) item;\n  };\n  return <p>{String(read)}</p>;\n}`, 3],
  ])("asyncの無い関数の中のawaitの行を示す: %s", (_, code, line) => {
    expect(page(code)).toEqual([["await-not-async", "app/page.tsx", line]]);
  });

  it("ブラウザの部品のファイルでだけ、asyncを付けられない関数があると断る", () => {
    const code = `export default function Page({ params }) {\n  const { slug } = await params;\n  return <p>{slug}</p>;\n}`;
    const hintOf = (source: string) => compileProject({ "app/layout.tsx": LAYOUT, "app/page.tsx": source }).problems[0].hint;
    expect(hintOf(code)).not.toContain("useEffect");
    expect(hintOf(`"use client";\n${code}`)).toContain("ブラウザの部品そのものと、useEffectに渡す関数には付けられない");
  });

  it("asyncの付け忘れは、awaitがいくつあっても関数ごとに1つだけ知らせる", () => {
    expect(
      page(
        `export async function generateMetadata() { return { title: await name() }; }\nexport default function Page({ params, searchParams }) {\n  const { slug } = await params;\n  const { color } = await searchParams;\n  return <p>{slug}{color}</p>;\n}`,
      ),
    ).toEqual([["await-not-async", "app/page.tsx", 3]]);
  });

  it.each([
    "export async function a(x) { if (x) { await x; } for (const y of x) { await y; } try { await 1; } catch (e) { await e; } }",
    "export default async function (x) { await x; }",
    "export const a = async (x: string): Promise<void> => { await x; };",
    "export const a = async x => await x;",
    "export const a = (id) => async (x) => await id + x;",
    "export const a = async function b(x) { await x; };",
    "export async function* a(x) { yield await x; }",
    'export const a = { async b(x) { await x; }, async "c"(x) { await x; }, async *[Symbol.asyncIterator]() { yield await 1; } };',
    "export class A { static async a(x) { await x; } async #b(x) { await x; } async [String(1)](x) { await x; } async *c() { yield await this.#b(1); } }",
    "export const a = { await: 1 };\nexport const b = () => a.await;",
  ])("asyncの付いた関数の中のawaitは、誤りにしない: %s", (code) => {
    expect(problemsOf({ "lib/a.ts": code })).toEqual([]);
  });

  it("閉じるタグの食い違いと、書きかけのコードの行を示す", () => {
    expect(
      page(
        `export default function Page() {\n  return (\n    <main>\n      <h1>a</h2>\n    </main>\n  );\n}`,
      ),
    ).toEqual([["jsx-close", "app/page.tsx", 4]]);
    expect(page(`export default function Page() {\n  return (`)).toEqual([
      ["syntax", "app/page.tsx", 2],
    ]);
  });

  it("属性の中のタグや、閉じないタグを取り違えない", () => {
    expect(
      page(
        `export default function Page() { const n = 1; return <><img alt="" src={n > 0 ? "a" : "b"} /><div title={<b>x</b> as never}>{n < 2 && <i.a b="1" />}<br/></div></>; }`,
      ),
    ).toEqual([]);
  });

  it("'use cache'には、cacheComponentsの設定が要る", () => {
    const code = `async function getA() { "use cache"; return 1; }\nexport default async function Page() { return <p>{await getA()}</p>; }`;
    expect(page(code)).toEqual([["cache-flag", "app/page.tsx", 1]]);
    expect(
      problemsOf({
        "app/page.tsx": code,
        "next.config.ts": `export default { cacheComponents: true };`,
      }),
    ).toEqual([]);
    expect(
      hasCacheComponents({ "next.config.ts": "// cacheComponents: true\n" }),
    ).toBe(false);
  });

  it("error.tsx・metadata・proxyの決まりを確かめる", () => {
    expect(
      problemsOf({
        "app/page.tsx": `"use client";\nexport const metadata = { title: "a" };\nexport default function Page() { return null; }`,
        "app/error.tsx": `export default function E() { return null; }`,
        "proxy.ts": `export const config = { matcher: "/a" };`,
      }),
    ).toEqual([
      ["client-metadata", "app/page.tsx", 2],
      ["error-needs-client", "app/error.tsx", 1],
      ["proxy-export", "proxy.ts", undefined],
    ]);
  });

  it("無い部品と、next/routerを見つける", () => {
    expect(
      page(
        `import x from "lodash";\nimport { useRouter } from "next/router";\nexport default function Page() { useRouter(); return x; }`,
      ),
    ).toEqual([
      ["package-missing", "app/page.tsx", 1],
      ["next-router", "app/page.tsx", 2],
    ]);
  });
});

describe("変換", () => {
  const codeOf = (path: string, code: string) =>
    compileProject({ "app/layout.tsx": LAYOUT, [path]: code }).modules.find(
      (m) => m.path === path,
    );

  it("行番号を変えない", () => {
    const code = `import type { Metadata } from "next";\n\nexport const metadata: Metadata = {};\n\nexport default function Page() {\n  throw new Error("x");\n}`;
    const lines = codeOf("app/page.tsx", code)?.code.split("\n") ?? [];
    expect(lines[5]).toContain("throw new Error");
  });

  it("関数の中の'use server'に、目印を付ける", () => {
    const { code = "" } =
      codeOf(
        "app/page.tsx",
        `export default function Page() {\n  async function add(data) {\n    "use server";\n    save(data);\n  }\n  return <form action={add}><button formAction={async () => { "use server"; save(1); }}>x</button></form>;\n}`,
      ) ?? {};
    expect(code).toContain(`var add=$action("app/page.tsx#add$0",async function add(data) {`);
    expect(code).toContain(
      `$action("app/page.tsx#anonymous$1",async () => { "use server"; save(1); })`,
    );
  });

  it("セミコロンの無い行のあとの宣言にも、名前を残す", () => {
    const { code = "" } =
      codeOf("app/page.tsx", `const a = 1\nasync function add() { "use server" }\nexport default function Page() { return <form action={add}>{a}</form> }`) ?? {};
    expect(code).toContain("var add=$action(");
  });

  it("後置の++と--まで、awaitの待つ式に含める", () => {
    const { code = "" } = codeOf("lib/a.ts", `export async function a(n) {\n  await n++;\n  await n.x--;\n  await n\n  ++n\n}`) ?? {};
    expect(code).toContain("await $box( n++))");
    expect(code).toContain("await $box( n.x--))");
    expect(code).toContain("await $box( n))\n  ++n");
  });

  it.each(["\r", "\r\n", "\u2028", "\u2029"])("%jのあとの++は、次の文のはじまりとして読む", (end) => {
    const { code = "" } = codeOf("lib/a.ts", `export async function a(n) {${end}await n${end}++n${end}}`) ?? {};
    expect(code).toContain(`await $box( n))${end}++n`);
  });

  it("'use cache'の関数が読む外側の値を、残すときの目印に含める", () => {
    const { code = "" } =
      codeOf(
        "lib/data.ts",
        `const top = 1;
export async function page(user, list, open) {
  const slug = await user.slug;
  async function read(n) { "use cache"; return top + slug + user.name + list.map((x) => x + n) + (open && open.at); }
  const show = async (n) => { "use cache"; const top = n; return { slug, top }; };
  const own = async (slug) => { "use cache"; return slug; };
  return [read, show, own];
}`,
      ) ?? {};
    expect(code).toContain(`$cache("lib/data.ts#read$0",[[slug,user.name,list,open],...arguments],`);
    expect(code).toContain(`((...$args)=>$cache("lib/data.ts#show$1",[[slug],...$args],()=>(async (n) => {`);
    expect(code).toContain(`$cacheFn("lib/data.ts#own$2",async (slug) => {`);
  });

  it("くるむときに足す引数の名前は、書かれている名前と重ねない", () => {
    const { code = "" } =
      codeOf("lib/data.ts", `export function make() {\n  const $args = "A";\n  return async () => { "use cache"; return $args; };\n}`) ?? {};
    expect(code).toContain(`((...$args$)=>$cache("lib/data.ts#anonymous$0",[[$args],...$args$],()=>(`);
    expect(code).toContain(")(...$args$)))");
  });

  const argsNameFor = (body: string) =>
    /\(\.\.\.(\$args\$*)\)=>/.exec(
      codeOf("lib/data.ts", `export function make(a) {\n${body}\n  return async () => { "use cache"; return a; };\n}`)?.code ?? "",
    )?.[1];

  it.each([
    ["書かれていない", "", "$args"],
    ["$だけが並ぶ", "$$$.args;", "$args"],
    ["いちばん長い並びが先にある", "$args$$; $args;", "$args$$$"],
    ["いちばん長い並びが後にある", "$args; $args$$;", "$args$$$"],
    ["続きが別の文字になる", "$args$1; $args_;", "$args$$"],
    ["名前の途中と、文字列の中にある", `my$args$; "$args$$";`, "$args$$$"],
    ["すき間なく続く", "$args$args$$;", "$args$$$"],
  ])("くるむときに足す引数の名前は、いちばん長い並びより1つだけ長い（%s）", (_, body, name) => {
    expect(argsNameFor(body)).toBe(name);
  });

  it("足す引数の名前を探す回数は、$の並びが長くなっても増えない", () => {
    const includes = vi.spyOn(String.prototype, "includes");
    const searches = (length: number) => {
      includes.mockClear();
      const written = `$args${"$".repeat(length)}`;
      expect(argsNameFor(`${written};`) === `${written}$`).toBe(true);
      return includes.mock.calls.length;
    };
    try {
      expect(searches(40_000)).toBe(searches(10));
    } finally {
      includes.mockRestore();
    }
  });

  it("'use cache'の関数を、残す仕組みでくるむ", () => {
    const { code = "" } =
      codeOf(
        "lib/data.ts",
        `export async function getA(id) {\n  "use cache";\n  return id;\n}\nexport const getB = async (id) => {\n  "use cache";\n  return id;\n};`,
      ) ?? {};
    expect(code).toContain(
      `{return $cache("lib/data.ts#getA$0",[...arguments],async()=>{\n  "use cache";`,
    );
    expect(code).toContain(`$cacheFn("lib/data.ts#getB$1",async (id) => {`);
  });

  it("exportの名前を集める", () => {
    expect(
      codeOf(
        "lib/a.ts",
        `export const a = 1;\nexport function b() {}\nexport default class C {}\nconst d = 1, e = 2;\nexport { d, e as f };\nexport interface G {}\nexport type H = 1;`,
      )?.exports,
    ).toEqual(["a", "b", "default", "d", "f"]);
    expect(
      codeOf(
        "lib/b.ts",
        `export const a: Map<string, number> = new Map(), b = () => { const inner = 1, x = 2; return inner + x; }, { c, d: [e], ...rest } = f(1, 2);\nexport let g, h = 1\nconst no = 1;`,
      )?.exports,
    ).toEqual(["a", "b", "c", "e", "rest", "g", "h"]);
    // 既定の値の中で作った名前は、外へ出ない
    expect(
      codeOf(
        "lib/c.ts",
        `export const first = 1, { second = (() => { const hidden = 1; return hidden; })(), third: [fourth = (own) => own] } = {};`,
      )?.exports,
    ).toEqual(["first", "second", "fourth"]);
  });
});

describe("読み込みの道", () => {
  const files = {
    "app/page.tsx": "",
    "components/Card.tsx": "",
    "lib/data/index.ts": "",
    "app/globals.css": "",
  };
  it("@/・相対の道・index・拡張子の省略を解決する", () => {
    expect(resolveImport("@/components/Card", "app/page.tsx", files)).toBe(
      "components/Card.tsx",
    );
    expect(resolveImport("../lib/data", "app/page.tsx", files)).toBe(
      "lib/data/index.ts",
    );
    expect(resolveImport("./globals.css", "app/page.tsx", files)).toBe(
      "app/globals.css",
    );
    expect(resolveImport("./none", "app/page.tsx", files)).toBeNull();
  });
  it("src/の中に置いたときは、@/がsrc/を指す", () => {
    expect(
      resolveImport("@/lib/a", "src/app/page.tsx", {
        "src/app/page.tsx": "",
        "src/lib/a.ts": "",
      }),
    ).toBe("src/lib/a.ts");
  });
});

it("CSS Modulesのクラス名を、ファイルごとの名前に変える", () => {
  const { css, names } = scopeCss(
    ".card { padding: 1.5rem }\n.card:hover .title { color: red }",
    "components/Card.module.css",
  );
  expect(Object.keys(names)).toEqual(["card", "title"]);
  expect(css).toContain(`.${names.card}:hover .${names.title}`);
  expect(css).toContain("1.5rem");
});

describe("CSSの波括弧", () => {
  it("閉じ忘れた見出しと、余った}の行を示す", () => {
    expect(unevenBrace('@import "tailwindcss";\n\n@theme {\n  --color-brand: teal;\n')).toEqual({ heading: "@theme", line: 3 });
    expect(unevenBrace('@import "tailwindcss";\n\n/* ブランドの色 */\n@theme {\n  --color-brand: teal;\n')).toEqual({ heading: "@theme", line: 4 });
    expect(unevenBrace('a[href="x"] {')).toEqual({ heading: 'a[href="x"]', line: 1 });
    expect(unevenBrace(".a { color: red }\n.b { color: red }\n}")).toEqual({ heading: null, line: 3 });
    expect(unevenBrace("{ color: red")).toEqual({ heading: "", line: 1 });
    expect(unevenBrace("@media print { .a { color: red }")).toEqual({ heading: "@media print", line: 1 });
  });

  it("コメントと文字列の中の括弧は数えない", () => {
    expect(unevenBrace('/* { */\n.a::before { content: "}" }')).toBeNull();
    expect(unevenBrace("")).toBeNull();
  });

  it("閉じ忘れで止まるのは、Tailwindを読み込むCSSだけ", () => {
    expect(problemsOf({ "app/globals.css": '@import "tailwindcss";\n@theme {\n  --color-brand: teal;' })).toEqual([
      ["css-brace", "app/globals.css", 2],
    ]);
    expect(problemsOf({ "components/card.module.css": ".title {\n  color: teal;" })).toEqual([]);
    expect(problemsOf({ "components/card.module.css": ".title {\n  color: teal;\n}\n}" })).toEqual([
      ["css-brace", "components/card.module.css", 4],
    ]);
  });
});

it("空欄の残ったファイルを見つける", () => {
  expect(
    filesWithBlank({ a: "const x = ___;", b: "const __dirname = 1; a___b" }),
  ).toEqual(["a"]);
  expect(
    filesWithBlank({ a: "// const x = ___;\n{/* <p>{___}</p> */}\nf(1);" }),
  ).toEqual([]);
});

it("ファイルがどこで動くかを決める", () => {
  const app = compileProject({
    "app/layout.tsx": LAYOUT,
    "app/page.tsx": `import { Like } from "@/components/Like";\nimport { price } from "@/lib/format";\nexport default function Page() { return <Like>{price(1)}</Like>; }`,
    "components/Like.tsx": `"use client";\nimport { price } from "@/lib/format";\nexport function Like() { return <b>{price(1)}</b>; }`,
    "lib/format.ts": `export const price = (n: number) => n;`,
    "app/globals.css": "",
  });
  expect(placesOf(app)).toEqual({
    "app/layout.tsx": "server",
    "app/page.tsx": "server",
    "components/Like.tsx": "browser",
    "lib/format.ts": "both",
    "app/globals.css": "style",
  });
});

it("'use client'の部品が読み込むファイルも、ブラウザに届く", () => {
  const app = compileProject({
    "app/layout.tsx": LAYOUT,
    "app/page.tsx": `import { Panel } from "@/components/panel";\nimport { stock } from "@/lib/stock";\nexport default function Page() { return <Panel>{stock}</Panel>; }`,
    "app/actions.ts": `"use server";\nimport { stock } from "@/lib/stock";\nexport async function add() { return stock; }`,
    "components/panel.tsx": `"use client";\nimport { sales } from "@/lib/sales";\nimport { Row } from "./row";\nimport { add } from "@/app/actions";\nimport "./panel.css";\nexport function Panel() { return <button onClick={() => add()}><Row n={sales()} /></button>; }`,
    "components/panel.css": "",
    "components/row.tsx": `export function Row({ n }: { n: number }) { return <b>{n}</b>; }`,
    "lib/sales.ts": `import { key } from "./key";\nexport const sales = () => key.length;`,
    "lib/key.ts": `export const key = "secret";`,
    "lib/stock.ts": `export const stock = 3;`,
  });
  expect(sentFiles(app, ["components/panel.tsx"])).toEqual([
    "components/panel.tsx",
    "lib/sales.ts",
    "lib/key.ts",
    "components/row.tsx",
  ]);
  expect(sentFiles(app, [])).toEqual([]);
});
