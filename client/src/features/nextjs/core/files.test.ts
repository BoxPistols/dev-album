import { describe, expect, it } from "vitest";
import { compileProject } from "./compile";
import { applyFiles, checkPath, effectOf, renameFile, templateFor, tidyPath, treeOf } from "./files";

const files = { "app/layout.tsx": "", "app/page.tsx": "", "app/blog/[slug]/page.tsx": "", "lib/posts.ts": "" };

describe("ファイルの木", () => {
  it("フォルダを先に並べ、フォルダだけが続くところはまとめる", () => {
    const [app, lib] = treeOf(Object.keys(files));
    expect(app).toMatchObject({
      kind: "folder",
      name: "app",
      children: [
        { kind: "folder", name: "blog/[slug]", path: "app/blog/[slug]" },
        { kind: "file", name: "layout.tsx" },
        { kind: "file", name: "page.tsx", path: "app/page.tsx" },
      ],
    });
    expect(lib).toMatchObject({ kind: "folder", name: "lib" });
  });
});

describe("ファイルを足す", () => {
  it("書き方の間違いを、直し方で知らせる", () => {
    expect(checkPath("app/about/page.tsx", files)).toBeNull();
    expect(checkPath("app/page.tsx", files)).toContain("もうあります");
    expect(checkPath("app/about/page", files)).toContain(".tsx");
    expect(checkPath("app/a b/page.tsx", files)).toContain("空白");
    expect(checkPath("app/../page.tsx", files)).toContain("フォルダ/ファイル");
    expect(tidyPath(" ./app//about/page.tsx ")).toBe("app/about/page.tsx");
  });

  it("足すと増えるURLを、先に伝える", () => {
    expect(effectOf("app/about/page.tsx", files)).toBe("/aboutが、開けるURLになります");
    expect(effectOf("app/(site)/news/page.tsx", files)).toBe("/newsが、開けるURLになります");
    expect(effectOf("app/shop/[id]/page.tsx", files)).toBe("/shop/idの値のURLを、まとめて受け持ちます");
    expect(effectOf("app/shop/[item-id]/page.tsx", files)).toBe("/shop/item-idの値のURLを、まとめて受け持ちます");
    expect(effectOf("app/api/posts/route.ts", files)).toContain("データを返すURL");
    expect(effectOf("app/blog/layout.tsx", files)).toBe("/blogとその下のページを包む、共通の枠になります");
    expect(effectOf("app/not-found.tsx", files)).toContain("すべてのページ");
    expect(effectOf("app/about/index.tsx", files)).toContain("page.tsxという名前");
    expect(effectOf("components/Card.tsx", files)).toContain("URLは増えません");
  });

  it("名前の決まったファイルには、そのまま動く中身を入れる", () => {
    const paths = [
      "app/about/page.tsx",
      "app/news/[id]/page.tsx",
      "app/docs/[...path]/page.tsx",
      "app/404/page.tsx",
      "app/about/layout.tsx",
      "app/loading.tsx",
      "app/error.tsx",
      "app/not-found.tsx",
      "app/api/posts/route.ts",
      "proxy.ts",
      "components/price-tag.tsx",
    ];
    const layout = `export default function L({ children }: { children: React.ReactNode }) { return <html><body>{children}</body></html>; }`;
    const made = Object.fromEntries(paths.map((path) => [path, templateFor(path)]));
    expect(compileProject({ "app/layout.tsx": layout, ...made }).problems).toEqual([]);
    expect(made["app/about/page.tsx"]).toContain("function AboutPage()");
    expect(made["app/news/[id]/page.tsx"]).toContain("params: Promise<{ id: string }>");
    expect(made["app/docs/[...path]/page.tsx"]).toContain("path: string[]");
  });

  it("変数の名前にできないフォルダやファイルの名前でも、動く中身を入れる", () => {
    const paths = [
      "app/layout.tsx",
      "app/a/[post-id]/page.tsx",
      "app/b/[class]/page.tsx",
      "app/c/[...2nd]/page.tsx",
      "app/d/[[...path]]/page.tsx",
      "app/e/[params]/page.tsx",
      "components/404-card.tsx",
      "components/カード.tsx",
      "components/priceTag.tsx",
    ];
    const made = Object.fromEntries(paths.map((path) => [path, templateFor(path)]));
    expect(compileProject(made).problems).toEqual([]);
    expect(made["app/layout.tsx"]).toContain(`<html lang="ja">`);
    expect(templateFor("app/blog/layout.tsx")).not.toContain("<html");
    expect(made["app/a/[post-id]/page.tsx"]).toContain(`const { "post-id": postId } = await params;`);
    expect(made["app/b/[class]/page.tsx"]).toContain(`const { "class": value } = await params;`);
    expect(made["app/d/[[...path]]/page.tsx"]).toContain("params: Promise<{ path?: string[] }>");
    expect(made["components/404-card.tsx"]).toContain("function Component404Card()");
    expect(made["components/カード.tsx"]).toContain("function Component()");
    expect(made["components/priceTag.tsx"]).toContain("function PriceTag()");
  });
});

describe("重ねる・名前を変える", () => {
  it("nullのファイルを消し、並び順を保って名前を変える", () => {
    expect(Object.keys(applyFiles(files, { "app/page.tsx": null, "app/a.tsx": "" }))).toEqual([
      "app/layout.tsx", "app/blog/[slug]/page.tsx", "lib/posts.ts", "app/a.tsx",
    ]);
    expect(Object.keys(renameFile(files, "app/page.tsx", "app/top/page.tsx"))[1]).toBe("app/top/page.tsx");
  });
});
