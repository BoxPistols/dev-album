// ビルド後の`dist/public`を読み、書き出したMarkdownが全ページぶん揃っていて崩れていないかを確かめる。
// 使い方: pnpm build && pnpm check:content-export
// 見るもの: ファイルの有無、本文の長さ、コードブロックの閉じ忘れ、HTMLやJSXの断片、出典欄、llms.txtと分野ごとの全文
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { manualBundleFileOf, markdownFileOf, markdownUrlOf } from "../client/src/export/catalog";
import { findJsxTraces, findMarkdownProblems } from "../client/src/export/markdown-lint";
import { PAGE_SOURCES } from "../client/src/data/page-sources";
import { manuals, pages } from "../client/src/lib/navigation";
import { SITE_ORIGIN } from "../client/src/lib/seo";

const root = resolve(import.meta.dirname, "../dist/public");

// 文章の中にJSXの属性を書いているページ。コードが本文に漏れたのではないので検査から外す。
// 足すときは、書き出した.mdの該当行を読んで、ページの文章どおりであることを確かめる
const JSX_IN_PROSE = new Map([
  ["/react/react-basics/jsx", "理解度チェックの選択肢がJSXの書き方そのもの"],
  ["/vue/basics/template-syntax", "Reactとの対応表のセルにJSXの書き方がある"],
]);

if (!existsSync(join(root, "index.html"))) {
  console.error(`${root}にビルドの出力が無い。先に「pnpm build」を実行する`);
  process.exit(1);
}

const problems = [];
const report = (where, message) => problems.push(`${where}: ${message}`);

let checked = 0;
for (const page of pages) {
  const file = join(root, markdownFileOf(page.path));
  if (!existsSync(file)) {
    report(page.path, "Markdownのファイルが無い");
    continue;
  }
  checked++;
  const markdown = readFileSync(file, "utf8");
  if (!markdown.startsWith("---\n") || !markdown.includes(`\nurl: ${SITE_ORIGIN}${page.path}\n`)) {
    report(page.path, "先頭に題・URL・分野のfrontmatterが無い");
  }
  for (const problem of findMarkdownProblems(markdown)) report(page.path, problem);
  if (!JSX_IN_PROSE.has(page.path)) {
    for (const line of findJsxTraces(markdown)) {
      report(page.path, `コードブロックの外にJSXの書き方がある: ${line.slice(0, 80)}`);
    }
  }
  // 出典は、登録しただけでは画面に出ない。出典欄を置き忘れたページと、二重に置いたページを見つける
  for (const { source } of PAGE_SOURCES.curated.filter((entry) => entry.pages.includes(page.path))) {
    // 書き出しは、URLをブラウザと同じ形（日本語は%つき）に直す
    if (source.url && !markdown.includes(new URL(source.url).href)) report(page.path, `登録した出典が出ていない: ${source.id}`);
  }
  if (markdown.split("このページの出典").length > 2) report(page.path, "出典欄が2つある");
}

const llmsFile = join(root, "llms.txt");
if (!existsSync(llmsFile)) {
  report("llms.txt", "ファイルが無い");
} else {
  const llms = readFileSync(llmsFile, "utf8");
  for (const page of pages) {
    if (!llms.includes(`(${markdownUrlOf(page.path)})`)) report("llms.txt", `${page.path}へのリンクが無い`);
  }
}

for (const manual of manuals) {
  const manualPages = pages.filter((p) => p.manualId === manual.id);
  if (manualPages.length === 0) continue;
  const file = join(root, manualBundleFileOf(manual.id));
  if (!existsSync(file)) {
    report(manualBundleFileOf(manual.id), "ファイルが無い");
    continue;
  }
  const bundle = readFileSync(file, "utf8");
  for (const page of manualPages) {
    if (!bundle.includes(`元のページ: ${SITE_ORIGIN}${page.path}\n`)) {
      report(manualBundleFileOf(manual.id), `${page.path}の本文が入っていない`);
    }
  }
}

for (const problem of problems) console.log(`NG ${problem}`);
console.log(`\n${pages.length}ページのうち${checked}ページを検査、問題${problems.length}件`);
process.exit(problems.length ? 1 : 0);
