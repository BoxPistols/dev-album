/**
 * 見た目の書き方ごとに、最初のHTMLと、JavaScriptが動いたあとがどうなるか。
 * 数字と結果は、2026-12-24に、次の組み合わせの本番ビルドを実際のブラウザで動かして記録した物:
 * next 16.5.3（compiler.styledComponents: true）/ react 19.3.1 / styled-components 6.7.0 / @emotion/react 11.14 / tailwindcss 4.3.3
 */

export type MethodId = "modules" | "tailwind" | "styled" | "emotion";
export type PlaceId = "server" | "client";

export interface Choice {
  method: MethodId;
  place: PlaceId;
  /** 作ったスタイルを集めて、最初のHTMLに入れる部品をlayoutに置くか */
  registry: boolean;
}

export const METHODS: readonly { label: string; value: MethodId }[] = [
  { label: "CSS Modules", value: "modules" },
  { label: "Tailwind CSS", value: "tailwind" },
  { label: "styled-components", value: "styled" },
  { label: "Emotion", value: "emotion" },
];

export const PLACES: readonly { label: string; value: PlaceId }[] = [
  { label: "サーバーの部品", value: "server" },
  { label: '"use client"の部品', value: "client" },
];

/** レジストリは、JavaScriptの中でCSSを作る書き方だけに関わる */
export const usesRegistry = (method: MethodId): boolean => method === "styled" || method === "emotion";

export interface Result {
  /** 動かずに止まったときの、英語の文 */
  error: string | null;
  /** JavaScriptが動く前から、色が付いているか */
  first: boolean;
  /** JavaScriptが動いたあと、色が付いているか */
  after: boolean;
  /** ブラウザに届くJavaScriptの増え方（gzipで圧縮したKB） */
  kb: number;
  /** 届いたHTMLの、関わる所 */
  html: string;
  why: string;
}

const CONTEXT_ERROR = 'createContext only works in Client Components. Add the "use client" directive at the top of the file to use it.';

export function resultOf({ method, place, registry }: Choice): Result {
  const isClient = place === "client";
  if (method === "modules" || method === "tailwind") {
    const isModules = method === "modules";
    return {
      error: null,
      first: true,
      after: true,
      kb: isClient ? 0.3 : 0,
      html: `<link rel="stylesheet" href="/_next/static/chunks/${isModules ? "0xw7hycubpu9w" : "142fkjtb9l7ag"}.css">\n…\n<p class="${isModules ? (isClient ? "cKrQxq_title" : "xwCepW_title") : "text-teal-700"}">料金表</p>`,
      why: "CSSはビルドのときにファイルになり、最初のHTMLから`<link>`で読み込まれます。どちらの部品に書いても同じです。",
    };
  }
  if (method === "emotion") {
    if (!isClient)
      return {
        error: CONTEXT_ERROR,
        first: false,
        after: false,
        kb: 0,
        html: "",
        why: "Emotionは、読み込んだだけで`createContext`を使います。サーバーの部品では使えない物なので、`\"use client\"`のファイルに書きます。",
      };
    return {
      error: null,
      first: true,
      after: true,
      kb: registry ? 10.6 : 10.2,
      html: registry
        ? '<style data-emotion="my 64q75o">.my-64q75o{color:teal;}</style>\n…\n<p class="my-64q75o">料金表</p>'
        : '<style data-emotion="css 64q75o">.css-64q75o{color:teal;}</style>\n<p class="css-64q75o">料金表</p>',
      why: registry
        ? "レジストリが、使ったスタイルをまとめて先に送りました。レジストリが無くても色は付きます。まとめると、`<style>`が要素の間に入らなくなります。"
        : "Emotionは、使う要素のすぐ前に`<style>`を出します。そのため、レジストリが無くても最初から色が付きます。",
    };
  }
  if (!isClient)
    return {
      error: null,
      first: true,
      after: true,
      kb: registry ? 13.5 : 0,
      html: '<style data-styled="">.enlQls{color:teal;}</style>\n<p class="card__Title-sc-8fd5ae80-0 enlQls">料金表</p>',
      why: registry
        ? "サーバーの部品では、レジストリが無くても色が付きます。置いたレジストリはブラウザで動く部品なので、その分のJavaScriptが増えました。"
        : "6.3から、サーバーの部品に書けます。要素のすぐ前に`<style>`が出るので、レジストリは要りません。",
    };
  return {
    error: null,
    first: registry,
    after: true,
    kb: registry ? 13.8 : 13.4,
    html: registry
      ? '<style data-styled="" data-styled-version="6.7.0">.calgHO{color:teal;}</style>\n…\n<p class="card__Title-sc-6a2d572-0 calgHO">料金表</p>'
      : '<p class="card__Title-sc-e973ac11-0 gpydkF">料金表</p>',
    why: registry
      ? "レジストリが、サーバーで作ったスタイルを集めて、最初のHTMLに入れました。"
      : "HTMLにクラスの名前はありますが、そのCSSがありません。JavaScriptが動いてから、ブラウザが`<style>`を作ります。",
  };
}

const IMPORTS: Record<MethodId, string> = {
  modules: 'import styles from "./card.module.css";',
  tailwind: "",
  styled: 'import styled from "styled-components";',
  emotion: 'import styled from "@emotion/styled";',
};

/** その選び方で書く、card.tsxの中身 */
export function codeOf({ method, place }: Choice): string {
  const isStyled = usesRegistry(method);
  const head = [place === "client" ? '"use client";' : "", IMPORTS[method]].filter(Boolean).join("\n\n");
  const box = isStyled ? "\n\nconst Title = styled.p`\n  color: teal;\n`;" : "";
  const element = isStyled
    ? "<Title>料金表</Title>"
    : `<p className=${method === "modules" ? "{styles.title}" : '"text-teal-700"'}>料金表</p>`;
  return `${head}${box}${head ? "\n\n" : ""}export function Card() {\n  return ${element};\n}\n`;
}

export interface StyleMission {
  id: string;
  text: string;
  note: string;
  done: (choice: Choice) => boolean;
}

export const STYLE_MISSIONS: readonly StyleMission[] = [
  {
    id: "flash",
    text: "はじめは色が無く、JavaScriptが動いてから色が付く組み合わせを見つける",
    note: "`\"use client\"`の部品に書いたstyled-componentsで、レジストリが無いときです。開いた直後に、色の無い画面が一瞬見えます。",
    done: (choice) => {
      const { error, first, after } = resultOf(choice);
      return error === null && !first && after;
    },
  },
  {
    id: "registry",
    text: "その組み合わせにレジストリを足し、最初から色を付ける",
    note: "`useServerInsertedHTML`を使う部品を`app/layout.tsx`に置くと、集めたスタイルが最初のHTMLに入ります。",
    done: ({ method, place, registry }) => method === "styled" && place === "client" && registry,
  },
  {
    id: "error",
    text: "サーバーの部品に書くと、動かずに止まる書き方を見つける",
    note: "Emotionです。styled-componentsも、6.2.0では同じ文で止まりました。",
    done: (choice) => resultOf(choice).error !== null,
  },
];
