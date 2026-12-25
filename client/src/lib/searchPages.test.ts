import { describe, it, expect } from "vitest";
import { searchPages, tokenizeQuery } from "./searchPages";
import { searchIndex } from "./searchIndex";
import {
  getManualPages,
  manuals,
  pages as allPages,
  type PageInfo,
} from "./navigation";

const pages: PageInfo[] = [
  {
    step: 1,
    path: "/react/hooks-deep/use-effect",
    title: "useEffect",
    sectionId: "hooks-deep",
    manualId: "react",
  },
  {
    step: 2,
    path: "/react/hooks-deep/use-context",
    title: "useContext",
    sectionId: "hooks-deep",
    manualId: "react",
  },
  {
    step: 3,
    path: "/api/practice/react",
    title: "ReactでのAPI連携",
    sectionId: "practice",
    manualId: "api",
  },
];

const index: Record<string, string[]> = {
  "/react/hooks-deep/use-effect": ["副作用", "クリーンアップ", "依存配列"],
  "/react/hooks-deep/use-context": ["Context", "Provider"],
  "/api/practice/react": ["useEffect", "fetch"],
};

/** 教材の全ページを探す。画面の検索と同じ引数 */
function searchSite(query: string) {
  return searchPages(allPages, searchIndex, query, manuals);
}

function pathsOf(query: string): string[] {
  return searchSite(query).map((h) => h.page.path);
}

describe("tokenizeQuery", () => {
  it("空白（半角・全角）で分け、前後の空白と空の語を落とす", () => {
    expect(tokenizeQuery("  useEffect　クリーンアップ ")).toEqual([
      "useeffect",
      "クリーンアップ",
    ]);
    expect(tokenizeQuery("   ")).toEqual([]);
  });

  it("つなぎの記号だけの語を捨てる", () => {
    expect(tokenizeQuery("Vue / Nuxt")).toEqual(["vue", "nuxt"]);
    expect(tokenizeQuery("Claude Code & 開発環境")).toEqual([
      "claude",
      "code",
      "開発環境",
    ]);
  });

  it("全角の英数字と、半角のカナ・中点をそろえる", () => {
    expect(tokenizeQuery("Ｒｅａｃｔ　ＡＰＩ")).toEqual(["react", "api"]);
    expect(tokenizeQuery("ｾｷｭﾘﾃｨ AI･ML")).toEqual(["セキュリティ", "ai・ml"]);
  });

  it("記号しか無ければ、その記号で探す", () => {
    expect(tokenizeQuery("/")).toEqual(["/"]);
  });

  it.each(["C++", "p5.js", "@layer", "/react/hooks-deep", "CI/CD", ":=", "?"])(
    "記号を含む語「%s」は分けず、ほかの語と並べても残す",
    (word) => {
      expect(tokenizeQuery(word)).toEqual([word.toLowerCase()]);
      expect(tokenizeQuery(["Go", word].join(" "))).toEqual([
        "go",
        word.toLowerCase(),
      ]);
    },
  );
});

describe("searchPages", () => {
  it("1語ならタイトルかキーワードの部分一致で当たる（大文字小文字は区別しない）", () => {
    const hits = searchPages(pages, index, "useeffect", manuals);
    expect(hits.map((h) => h.page.path)).toEqual([
      "/react/hooks-deep/use-effect",
      "/api/practice/react",
    ]);
  });

  it.each([
    ["Vue3", "Vue 3"],
    ["React19", "React 19"],
    ["Storybook9", "Storybook 9"],
  ])("「%s」で、空白入りの「%s」と書いたページを出す", (joined, spaced) => {
    const written = allPages.filter((page) =>
      [page.title, ...(searchIndex[page.path] ?? [])].some((text) =>
        text.includes(spaced),
      ),
    );
    expect(written.length).toBeGreaterThan(0);
    expect(pathsOf(joined)).toEqual(
      expect.arrayContaining(written.map((page) => page.path)),
    );
  });

  it("空白を入れない「React19」でも、題名が一致するページを上に並べる", () => {
    const inTitle = allPages.filter((page) => page.title.includes("React 19"));
    expect(inTitle.length).toBeGreaterThan(0);
    expect(pathsOf("React19").slice(0, inTitle.length).sort()).toEqual(
      inTitle.map((page) => page.path).sort(),
    );
  });

  it("2語はANDで絞る", () => {
    const hits = searchPages(
      pages,
      index,
      ["useEffect", "クリーンアップ"].join(" "),
      manuals,
    );
    expect(hits.map((h) => h.page.path)).toEqual([
      "/react/hooks-deep/use-effect",
    ]);
    expect(hits[0].matchedKeywords).toEqual(["クリーンアップ"]);
  });

  it("末尾や先頭の空白で結果が変わらない", () => {
    const plain = searchPages(pages, index, "useEffect", manuals);
    const trailing = searchPages(pages, index, "useEffect ", manuals);
    expect(trailing).toEqual(plain);
  });

  it("どれかの語が当たらなければ0件", () => {
    expect(
      searchPages(
        pages,
        index,
        ["useEffect", "存在しない語"].join(" "),
        manuals,
      ),
    ).toEqual([]);
  });

  it("空の入力は0件", () => {
    expect(searchPages(pages, index, "", manuals)).toEqual([]);
  });

  it("題名と検索語の側が全角や半角のカナでも、入力とそろえて比べる", () => {
    const page = { ...pages[0], title: "ＨＴＭＬ（見出し）" };
    const wideIndex = { [page.path]: ["ﾏｰｸｱｯﾌﾟ"] };
    for (const query of ["html(見出し)", "ＨＴＭＬ", "マークアップ"])
      expect(searchPages([page], wideIndex, query, manuals)).toHaveLength(1);
  });

  it("タイトルの一致を、キーワードだけの一致より上に並べる", () => {
    const reversed = [...pages].reverse();
    const hits = searchPages(reversed, index, "useEffect", manuals);
    expect(hits.map((h) => h.page.path)).toEqual([
      "/react/hooks-deep/use-effect",
      "/api/practice/react",
    ]);
  });
});

describe("題名の一致の並び順", () => {
  it.each(["API", "ＡＰＩ"])(
    "「%s」に「連携」を足した入力の全体が題名と同じページを、講座名の一致より先に並べる",
    (api) => {
      const [first] = searchSite(` ${api}　連携 `);
      expect(first.page.path).toBe("/react/practice-app/api");
    },
  );

  it("英単語の途中で当たる題名は、語の頭で当たる題名より下に並べる", () => {
    const titles = searchSite("UX").map(({ page }) => page.title);
    const linux = titles.findIndex((title) => title.includes("Linux"));
    const ux = titles.findIndex((title) => title.startsWith("UX"));
    expect(ux).toBe(0);
    expect(linux).toBeGreaterThan(ux);
  });

  it.each(["テスト", "入門"])(
    "「E2Eテスト」「GraphQL入門」のように、英数字に続く「%s」は題名の一致として扱う",
    (word) => {
      const inTitle = searchSite(word).map(({ page }) =>
        page.title.includes(word),
      );
      expect(inTitle).toEqual([...inTitle].sort((a, b) => +b - +a));
    },
  );

  it("「useEffect」の「Effect」のように、大文字で始まる部分は語の頭とみなす", () => {
    const reversed = [...pages].reverse();
    const hits = searchPages(reversed, index, "Effect", manuals);
    expect(hits.map((h) => h.page.path)).toEqual([
      "/react/hooks-deep/use-effect",
      "/api/practice/react",
    ]);
  });
});

describe("講座名での検索", () => {
  const toFullWidth = (text: string) =>
    text.replace(/[!-~]/g, (c) =>
      String.fromCharCode(c.charCodeAt(0) + 0xfee0),
    );

  // 件数は書かず、navigation.tsの講座を全部回す。講座を足したときも同じ検査が掛かる
  const names = manuals.flatMap((manual) => {
    const written = [manual.shortTitle, manual.title, manual.id];
    const forms = written.flatMap((name) => [
      name,
      name.replace(/\s/g, ""),
      toFullWidth(name),
    ]);
    return [...new Set(forms)].map((name) => ({ name, manual }));
  });

  it.each(names)(
    "「$name」で、その講座の全ページが出て、最初のページが先頭に来る",
    ({ name, manual }) => {
      const paths = pathsOf(name);
      expect(paths).toEqual(
        expect.arrayContaining(getManualPages(manual.id).map((p) => p.path)),
      );
      expect(paths[0]).toBe(`/${manual.id}`);
    },
  );

  it.each([
    ["Vue/Nuxt", "/vue"],
    ["AI/ML", "/ai-ml"],
    ["API設計", "/api"],
    ["UXデザイン", "/ux-design"],
    ["React入門", "/react"],
    ["学び方 - 初めての領域との向き合い方", "/learning"],
    ["ClaudeCode", "/claude-code"],
    ["LaravelRust入門", "/laravel-rust"],
    ["AI･ML", "/ai-ml"],
    ["ｾｷｭﾘﾃｨ", "/security"],
  ])("区切りの記号や空白の違う「%s」でも、%sが先頭に来る", (query, top) => {
    expect(pathsOf(query)[0]).toBe(top);
  });

  it("講座名だけで当たるページは、タイトルやキーワードで当たるページより下に並ぶ", () => {
    // 先頭に置く講座の最初のページを除いて見る
    const rest = searchSite("React").slice(1);
    const isOwnHit = rest.map(({ page }) =>
      [page.title, ...(searchIndex[page.path] ?? [])].some((text) =>
        text.toLowerCase().includes("react"),
      ),
    );
    const firstNameOnly = isOwnHit.indexOf(false);
    expect(firstNameOnly).toBeGreaterThan(0);
    expect(isOwnHit.slice(firstNameOnly)).not.toContain(true);
  });

  it.each(["Claude Code", "ClaudeCode"])(
    "「%s」に語を足すと、その講座の中を絞る",
    (name) => {
      const hits = searchSite([name, "Hooks"].join(" "));
      expect(hits.length).toBeGreaterThan(0);
      for (const { page, matchedKeywords } of hits) {
        expect(page.manualId).toBe("claude-code");
        // リンク先の#には、講座名ではなく足した語を使う
        if (matchedKeywords.length > 0)
          expect(matchedKeywords[0].toLowerCase()).toContain("hooks");
      }
    },
  );

  it.each([
    ["React", "useEffect", "/react/hooks-deep/use-effect"],
    ["React", "Props", "/react/react-basics/props"],
    ["React", "環境構築", "/react/intro/setup"],
    ["セキュリティ", "SQL", "/security/injection/sql-injection"],
  ])(
    "「%s」に「%s」を足すと、その講座の題名が一致するページが先頭に来る",
    (name, word, top) => {
      const [first] = searchSite([name, word].join(" "));
      expect(first.page.path).toBe(top);
      expect(first.page.title).toContain(word);
    },
  );

  // 2つ目は、講座名を抜いた残りの語だけだと、別の言葉の途中（「スキーマ」の「キー」）やほかの「〜とは」に当たる
  it.each([
    ["API", "キー"],
    ["React", "とは"],
    ["React", "Query"],
  ])(
    "「%s」と「%s」をつないだ言い方を持つページを、先頭に並べる",
    (...words) => {
      const phrase = words.join("").toLowerCase();
      const [first] = searchSite(words.join(" "));
      const texts = [first.page.title, ...searchIndex[first.page.path]];
      expect(
        texts.map((text) => text.replace(/\s/g, "").toLowerCase()),
      ).toContainEqual(expect.stringContaining(phrase));
    },
  );

  it("講座名だけで当たったページは、ページの先頭へつなぐ", () => {
    const hits = searchSite("Claude Code & 開発環境");
    expect(hits[0].matchedKeywords).toEqual([]);
    expect(hits.at(-1)?.matchedKeywords).toEqual([]);
  });

  it.each(["TypeScript", "Python", "入門", "開発"])(
    "講座名の一部の「%s」だけでは、講座の全ページを足さない",
    (query) => {
      const hits = searchSite(query);
      expect(hits.length).toBeGreaterThan(0);
      expect(hits).toEqual(searchPages(allPages, searchIndex, query, []));
    },
  );
});
