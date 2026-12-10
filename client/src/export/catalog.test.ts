import { existsSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  defaultSkillDescription,
  isValidSkillName,
  markdownFileOf,
  markdownUrlOf,
  renderFrontmatter,
  renderLlmsTxt,
  renderManualBundle,
  renderSkillMd,
  selectPages,
  stripFrontmatter,
} from "./catalog";
import { pages } from "../lib/navigation";
import { mergeOsVariants } from "./variant";

const none = { manuals: [], sections: [], paths: [] };

describe("書き出したMarkdownの置き場所", () => {
  it("パスに.mdを付けた場所に置く。分野の先頭ページも同じ決まりにする", () => {
    expect(markdownFileOf("/react")).toBe("react.md");
    expect(markdownFileOf("/react/intro/setup")).toBe("react/intro/setup.md");
    expect(markdownUrlOf("/react/intro/setup")).toBe("https://dev-album.vercel.app/react/intro/setup.md");
  });
});

describe("renderFrontmatter", () => {
  it("題・元のページのURL・分野を持つ", () => {
    const page = pages.find((p) => p.path === "/react/state-events/use-state")!;
    const frontmatter = renderFrontmatter(page, "2026-12-11");
    expect(frontmatter).toContain(`title: ${JSON.stringify(page.title)}`);
    expect(frontmatter).toContain("url: https://dev-album.vercel.app/react/state-events/use-state");
    expect(frontmatter).toContain("manualId: react");
    expect(stripFrontmatter(`${frontmatter}\n# 題\n`)).toBe("# 題\n");
  });
});

describe("renderLlmsTxt", () => {
  it("全ページのMarkdownへのリンクを持つ", () => {
    const llms = renderLlmsTxt();
    for (const page of pages) expect(llms).toContain(`(${markdownUrlOf(page.path)})`);
    expect(llms.startsWith("# Dev Album\n\n> ")).toBe(true);
  });
});

describe("renderManualBundle", () => {
  it("分野の全ページの本文を、元のページのURLと一緒に並べる", () => {
    const bodies = new Map(pages.map((p) => [p.path, `# ${p.title}\n`]));
    const bundle = renderManualBundle("go", bodies);
    for (const page of pages.filter((p) => p.manualId === "go")) {
      expect(bundle).toContain(`元のページ: https://dev-album.vercel.app${page.path}\n`);
    }
    expect(bundle).not.toContain("元のページ: https://dev-album.vercel.app/react");
  });

  it("本文の無いページがあれば例外にする", () => {
    expect(() => renderManualBundle("go", new Map())).toThrow(/本文が無い/);
  });
});

describe("selectPages", () => {
  it("分野・セクション・パスの前方一致のどれかに合うページを、重複なしで選ぶ", () => {
    const selected = selectPages({
      manuals: ["ux-design"],
      sections: ["design-tokens"],
      paths: ["/react/architecture/design-system", "/ux-design/ui-design"],
    });
    const paths = selected.map((p) => p.path);
    expect(paths).toContain("/react/architecture/design-system");
    expect(paths).toContain("/react/design-tokens/tokens-practice");
    expect(paths).toContain("/ux-design");
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).not.toContain("/react/architecture/overview");
  });

  it("パスは区切りの単位で一致させる（/react/reactは/react/react19に一致しない）", () => {
    expect(() => selectPages({ ...none, paths: ["/react/react"] })).toThrow(/パスに合うページが無い/);
    const selected = selectPages({ ...none, paths: ["/react/react19/"] });
    expect(selected.length).toBeGreaterThan(0);
    expect(selected.every((p) => p.path.startsWith("/react/react19/"))).toBe(true);
  });

  it("存在しない分野・セクションは例外にする", () => {
    expect(() => selectPages({ ...none, manuals: ["reactt"] })).toThrow(/分野が見つからない/);
    expect(() => selectPages({ ...none, sections: ["no-such-section"] })).toThrow(/セクションが見つからない/);
  });
});

describe("renderSkillMd", () => {
  it("nameとdescriptionのfrontmatterを持ち、選んだページをreferencesへのリンクで並べる", () => {
    const target = selectPages({ ...none, manuals: ["ux-design"] });
    const skill = renderSkillMd({ name: "ux", description: defaultSkillDescription(target) }, target);
    expect(skill).toMatch(/^---\nname: ux\ndescription: ".+"\n---\n/);
    for (const page of target) expect(skill).toContain(`(references/${markdownFileOf(page.path)})`);
    expect(skill).not.toContain("references/react");
  });

  it("nameは小文字の英数字とハイフンだけを通す", () => {
    expect(isValidSkillName("dev-album-react-ux")).toBe(true);
    expect(isValidSkillName("Dev_Album")).toBe(false);
    expect(isValidSkillName("a".repeat(65))).toBe(false);
  });
});

describe("mergeOsVariants", () => {
  it("同じブロックは1回だけ出し、違う部分をOSごとに分ける", () => {
    const merged = mergeOsVariants(["# 題", "ターミナルを開く", "共通"], ["# 題", "PowerShellを開く", "共通", "WSLの設定"]);
    expect(merged).toEqual([
      "# 題",
      "**macOSの場合**",
      "ターミナルを開く",
      "**Windowsの場合**",
      "PowerShellを開く",
      "共通",
      "**Windowsの場合**",
      "WSLの設定",
    ]);
  });
});

describe("書き出し用の置き換え（stubs）", () => {
  const srcDir = resolve(import.meta.dirname, "..");
  const stubDir = join(srcDir, "export/stubs");
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path) : [path];
    });

  // 置き換えは「同じ相対パスに元のファイルがある」ことで効く。
  // 元の部品を改名・移動すると置き換えが黙って外れ、正解の無いQuizなどがそのまま書き出される
  it("置き換えのファイルには、同じ相対パスに元の部品がある", () => {
    const orphans = walk(stubDir)
      .map((file) => relative(stubDir, file))
      .filter((file) => !existsSync(join(srcDir, file)));
    expect(orphans).toEqual([]);
  });
});
