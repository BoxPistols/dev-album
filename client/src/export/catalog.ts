import {
  manuals,
  pages,
  sections,
  type ManualId,
  type ManualInfo,
  type PageInfo,
} from "../lib/navigation";
import { SITE_DESCRIPTION, SITE_NAME, SITE_ORIGIN, SITE_TAGLINE } from "../lib/seo";

/**
 * 書き出したMarkdownの置き場所と、目次（llms.txt）・絞り込み（Skills）を
 * navigation.tsから導く純関数。ファイルには触れない。
 */

/** 1ページぶんのMarkdownを置く場所。出力先からの相対パス（例: react/intro/setup.md） */
export function markdownFileOf(path: string): string {
  return `${path.replace(/^\//, "")}.md`;
}

export function markdownUrlOf(path: string): string {
  return `${SITE_ORIGIN}${path}.md`;
}

/** 分野ごとに全文をまとめたファイルの置き場所 */
export function manualBundleFileOf(manualId: ManualId): string {
  return `llms-full/${manualId}.md`;
}

function sectionTitleOf(sectionId: string): string {
  return sections.find((s) => s.id === sectionId)?.title ?? sectionId;
}

function manualOf(manualId: ManualId): ManualInfo {
  const manual = manuals.find((m) => m.id === manualId);
  if (!manual) throw new Error(`navigation.tsに無い分野: ${manualId}`);
  return manual;
}

/** 各ファイルの先頭に置く、題・元のページのURL・分野 */
export function renderFrontmatter(page: PageInfo, exportedOn: string): string {
  const manual = manualOf(page.manualId);
  // 題には`:`や引用符が入るので、YAMLの文字列として安全なJSONの書き方で出す
  const lines = [
    `title: ${JSON.stringify(page.title)}`,
    `url: ${SITE_ORIGIN}${page.path}`,
    `manual: ${JSON.stringify(manual.title)}`,
    `manualId: ${page.manualId}`,
    `section: ${JSON.stringify(sectionTitleOf(page.sectionId))}`,
    `sectionId: ${page.sectionId}`,
    `exportedOn: ${exportedOn}`,
  ];
  return `---\n${lines.join("\n")}\n---\n`;
}

/** frontmatterを外した本文を返す。まとめのファイルやSkillsで、本文だけを並べるときに使う */
export function stripFrontmatter(markdown: string): string {
  return markdown.replace(/^---\n[\s\S]*?\n---\n+/, "");
}

/** 分野ごとの目次。順番はnavigation.tsの並びに従う */
function renderToc(target: PageInfo[], hrefOf: (page: PageInfo) => string): string {
  const out: string[] = [];
  for (const manual of manuals) {
    const inManual = target.filter((p) => p.manualId === manual.id);
    if (inManual.length === 0) continue;
    out.push(`## ${manual.title}`, "", manual.description, "");
    for (const page of inManual) {
      out.push(`- [${page.title}](${hrefOf(page)}): ${sectionTitleOf(page.sectionId)}`);
    }
    out.push("");
  }
  return out.join("\n");
}

export function renderLlmsTxt(): string {
  const bundles = manuals
    .filter((manual) => pages.some((p) => p.manualId === manual.id))
    .map((manual) => `- [${manual.shortTitle}の全文](${SITE_ORIGIN}/${manualBundleFileOf(manual.id)})`);
  return [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_TAGLINE}。${SITE_DESCRIPTION}`,
    "",
    "各ページの本文をMarkdownで配っています。ページのURLの末尾に`.md`を付けると、そのページのMarkdownを取得できます。",
    "コードブロック、理解度チェックの正解と解説、コーディング演習の解答例を含みます。動くプレビューは含みません。",
    "",
    renderToc(pages, (page) => markdownUrlOf(page.path)),
    "## 分野ごとの全文",
    "",
    ...bundles,
    "",
  ].join("\n");
}

/** 分野の全ページを1つにまとめる。bodiesはパスから本文（frontmatterなし）を引く */
export function renderManualBundle(manualId: ManualId, bodies: ReadonlyMap<string, string>): string {
  const manual = manualOf(manualId);
  const out = [`# ${manual.title}`, "", manual.description, ""];
  for (const page of pages.filter((p) => p.manualId === manualId)) {
    const body = bodies.get(page.path);
    if (body === undefined) throw new Error(`本文が無い: ${page.path}`);
    out.push("---", "", `元のページ: ${SITE_ORIGIN}${page.path}`, "", body.trim(), "");
  }
  return out.join("\n");
}

export interface PageSelection {
  /** 分野（manualId）。その分野の全ページを選ぶ */
  manuals: string[];
  /** セクション（sectionId）。そのセクションの全ページを選ぶ */
  sections: string[];
  /** パスの前方一致（例: /react/architecture）。`/react`は`/react-native`に一致させない */
  paths: string[];
}

/**
 * 条件のどれかに合うページを、navigation.tsの順で返す。
 * 存在しない分野やセクション、1件も合わないパスは、打ち間違いとして例外にする
 * （黙って空のSkillを作らない）。
 */
export function selectPages(selection: PageSelection): PageInfo[] {
  for (const id of selection.manuals) {
    if (!manuals.some((m) => m.id === id)) {
      throw new Error(`分野が見つからない: ${id}（指定できるのは${manuals.map((m) => m.id).join(", ")}）`);
    }
  }
  for (const id of selection.sections) {
    if (!sections.some((s) => s.id === id)) throw new Error(`セクションが見つからない: ${id}`);
  }
  const prefixes = selection.paths.map((p) => (p.length > 1 ? p.replace(/\/$/, "") : p));
  const matchesPrefix = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);
  for (const prefix of prefixes) {
    if (!pages.some((p) => matchesPrefix(p.path, prefix))) {
      throw new Error(`パスに合うページが無い: ${prefix}`);
    }
  }
  return pages.filter(
    (page) =>
      selection.manuals.includes(page.manualId) ||
      selection.sections.includes(page.sectionId) ||
      prefixes.some((prefix) => matchesPrefix(page.path, prefix)),
  );
}

export interface SkillMeta {
  name: string;
  description: string;
}

/** Agent Skillsのnameの決まり（小文字の英数字とハイフン、64文字まで） */
export function isValidSkillName(name: string): boolean {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) && name.length <= 64;
}

/** 指定が無いときのdescription。何が入っていて、いつ読むものかを書く */
export function defaultSkillDescription(target: PageInfo[]): string {
  const titles = manuals.filter((m) => target.some((p) => p.manualId === m.id)).map((m) => m.shortTitle);
  return `${SITE_NAME}（${SITE_TAGLINE}）から選んだ${titles.join("・")}の解説${target.length}ページ。これらの分野の実装・設計・レビューで、手順やコード例、判断の根拠を確かめるときに使う。`;
}

export function renderSkillMd(meta: SkillMeta, target: PageInfo[]): string {
  return [
    "---",
    `name: ${meta.name}`,
    `description: ${JSON.stringify(meta.description)}`,
    "---",
    "",
    `# ${meta.name}`,
    "",
    `${SITE_NAME}（${SITE_ORIGIN}）の解説ページから、必要な分野だけを選んで書き出した資料です。`,
    "",
    "## 使い方",
    "",
    "- 下の目次から、いまの作業に関係するページを選び、`references/`の該当するファイルだけを読む。全部を一度に読まない",
    "- 各ファイルの先頭に、元のページのURLと書き出した日がある。バージョンや手順は古くなるので、日付が古いときは元のページか公式の資料で確かめる",
    "- 理解度チェックの正解と解説、コーディング演習の解答例を含む。動くプレビューは含まないので、動きを見たいときは元のページを開く",
    "",
    renderToc(target, (page) => `references/${markdownFileOf(page.path)}`),
  ].join("\n");
}
