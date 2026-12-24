// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import { openLab, type Lab } from "./harness";

/** <head>の題とタグ。画面を読み込み直さない移動でも、入れ替わる */

const PAGE = (metadata: string) => `export const metadata = ${metadata};
export default function Page() { return <p>page</p>; }`;

const files = {
  "app/layout.tsx": `import Link from "next/link";
export const metadata = { metadataBase: new URL("https://example.com"), title: { default: "本屋", template: "%s | 本屋" } };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ja"><body><nav><Link href="/">home</Link> <Link href="/a">a</Link> <Link href="/b">b</Link></nav>{children}</body></html>;
}`,
  "app/page.tsx": PAGE(`{ title: "はじめ" }`),
  "app/a/page.tsx": PAGE(`{ title: "あ", description: "説明", openGraph: { images: "/ogp/a.png" } }`),
  "app/b/layout.tsx": `export const metadata = { title: { template: "%s（b）", default: "既定" } };
export default function Layout({ children }: { children: React.ReactNode }) { return children; }`,
  "app/b/page.tsx": PAGE(`{ title: "い" }`),
  "app/b/c/page.tsx": PAGE(`{ title: "う" }`),
  "app/b/d/page.tsx": PAGE(`{}`),
  "app/b/e/page.tsx": PAGE(`{ title: { absolute: "え" } }`),
};

let lab: Lab | null = null;
afterEach(() => lab?.close());

describe("<head>の中身", () => {
  it("title.templateは下の区切りだけに効き、同じフォルダのpage.tsxには効かない", async () => {
    const l = (lab = await openLab({ id: "test", title: "", lead: "", files, missions: [], answer: {} }));
    const titles: string[] = [l.state().title];
    for (const url of ["/a", "/b", "/b/c", "/b/d", "/b/e"]) {
      await l.run({ go: url });
      titles.push(l.state().title);
    }
    expect(titles).toEqual(["はじめ", "あ | 本屋", "い | 本屋", "う（b）", "既定 | 本屋", "え"]);
  });

  it("og:とtwitter:のタグは、題・説明・画像を補い合い、URLを絶対の形にする", async () => {
    const l = (lab = await openLab({ id: "test", title: "", lead: "", files, missions: [], answer: {} }));
    await l.run({ click: "a" });
    const tags = [...l.state().html.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]*)"/g)].map(([, name, value]) => [name, value]);
    expect(tags).toEqual([
      ["description", "説明"],
      ["og:title", "あ | 本屋"],
      ["og:description", "説明"],
      ["og:image", "https://example.com/ogp/a.png"],
      ["twitter:card", "summary_large_image"],
      ["twitter:title", "あ | 本屋"],
      ["twitter:description", "説明"],
      ["twitter:image", "https://example.com/ogp/a.png"],
    ]);
  });
});
