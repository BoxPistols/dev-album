/**
 * 描画済みのHTML（DOM）をMarkdownに直す。
 * 入力はReactが描画した結果で、TSXのソースは読まない。
 * コードブロックなど、描画結果から原文を戻しにくい部品は、書き出し用の置き換え
 * （client/src/export/stubs）が`<pre data-lang>`のような素直なHTMLを出す前提で扱う。
 */

export interface MarkdownOptions {
  /** 相対リンクを絶対URLにするときの起点（例: https://dev-album.vercel.app/react/intro/setup） */
  baseUrl: string;
  /** 表のセルの中か。セルにはコードブロックを置けない */
  inCell?: boolean;
}

// 読む内容を持たない要素。buttonは操作のための部品で、押した結果はMarkdownに残せない
const SKIPPED = new Set([
  "script",
  "style",
  "svg",
  "button",
  "input",
  "textarea",
  "select",
  "iframe",
  "canvas",
  "noscript",
  "template",
  "video",
  "audio",
]);

const BLOCK_TAGS = new Set([
  "address",
  "article",
  "aside",
  "blockquote",
  "dd",
  "details",
  "div",
  "dl",
  "dt",
  "fieldset",
  "figcaption",
  "figure",
  "footer",
  "form",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "header",
  "hr",
  "li",
  "main",
  "nav",
  "ol",
  "p",
  "pre",
  "section",
  "summary",
  "table",
  "ul",
]);

// 段落の途中の改行。空白をまとめる処理で消えないよう、いったん制御文字で持つ
const HARD_BREAK = "\u0001";

const ELEMENT_NODE = 1;
const TEXT_NODE = 3;

function isElement(node: Node): node is Element {
  return node.nodeType === ELEMENT_NODE;
}

function tagOf(el: Element): string {
  return el.tagName.toLowerCase();
}

function classTokens(el: Element): string[] {
  const value = el.getAttribute("class");
  return value ? value.split(/\s+/) : [];
}

function isSkipped(el: Element): boolean {
  if (SKIPPED.has(tagOf(el))) return true;
  if (el.getAttribute("aria-hidden") === "true") return true;
  return el.hasAttribute("hidden");
}

function hasBlockDescendant(el: Element): boolean {
  for (const child of Array.from(el.children)) {
    if (isSkipped(child)) continue;
    if (BLOCK_TAGS.has(tagOf(child)) || hasBlockDescendant(child)) return true;
  }
  return false;
}

function isBlock(el: Element): boolean {
  if (BLOCK_TAGS.has(tagOf(el))) return true;
  // Tailwindの`block`でブロックにしたspanは、前後の文とつなげると読めなくなる
  if (classTokens(el).includes("block")) return true;
  return hasBlockDescendant(el);
}

/**
 * flexやgridで横に並べた子は、DOMの上では空白なしで隣り合う。
 * そのままつなぐと「STEP 8」と題がくっつくので、並べ方をクラスから読む。
 */
function layoutOf(el: Element): "stack" | "row" | "flow" {
  const tokens = classTokens(el);
  const has = (re: RegExp) => tokens.some((t) => re.test(t.replace(/^.*:/, "")));
  if (has(/^(grid|flex-col|space-y-.+)$/)) return "stack";
  if (has(/^(flex|inline-flex|gap-.+|space-x-.+)$/)) return "row";
  return "flow";
}

function escapeText(text: string): string {
  // 本文に書かれた`<div>`のような文字列を、MarkdownのHTMLとして解釈させない
  return text.replace(/<(?=[A-Za-z/!?])/g, "\\<");
}

function collapse(text: string): string {
  return text
    .replace(/[ \t\r\n]+/g, " ")
    .replace(new RegExp(` ?${HARD_BREAK} ?`, "g"), HARD_BREAK)
    .trim()
    .replace(new RegExp(`^${HARD_BREAK}+|${HARD_BREAK}+$`, "g"), "");
}

/** 中にあるバッククォートより長い並びで囲む */
function codeSpan(value: string): string {
  const runs = value.match(/`+/g) ?? [];
  const fence = "`".repeat(Math.max(0, ...runs.map((r) => r.length)) + 1);
  const pad = value.startsWith("`") || value.endsWith("`") ? " " : "";
  return `${fence}${pad}${value}${pad}${fence}`;
}

function inlineCode(text: string): string {
  const value = text.replace(/\s+/g, " ");
  return value.trim() ? codeSpan(value) : "";
}

function wrap(mark: string, inner: string): string {
  const text = collapse(inner);
  if (!text) return "";
  return `${mark}${text}${mark}`;
}

function resolveUrl(href: string, baseUrl: string): string | null {
  // ページ内の見出しへのリンクは、Markdownに同じidが無いので張らない
  if (!href || href.startsWith("#") || /^javascript:/i.test(href)) return null;
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return null;
  }
}

function link(text: string, href: string | null, baseUrl: string): string {
  const label = collapse(text);
  if (!label) return "";
  const url = href === null ? null : resolveUrl(href, baseUrl);
  if (!url) return label;
  return `[${label.replace(/([[\]])/g, "\\$1")}](${url.replace(/[()\s]/g, (c) => encodeURIComponent(c))})`;
}

function renderInline(node: Node, options: MarkdownOptions): string {
  if (node.nodeType === TEXT_NODE) return escapeText(node.textContent ?? "");
  if (!isElement(node) || isSkipped(node)) return "";
  const el = node;
  const inner = () => renderInlineChildren(el, options);
  switch (tagOf(el)) {
    case "br":
      return HARD_BREAK;
    case "strong":
    case "b":
      return wrap("**", inner());
    case "em":
    case "i":
      return wrap("*", inner());
    case "del":
    case "s":
      return wrap("~~", inner());
    case "code":
    case "kbd":
    case "samp":
      return inlineCode(el.textContent ?? "");
    case "a":
      return link(inner(), el.getAttribute("href"), options.baseUrl);
    case "img": {
      const src = el.getAttribute("src");
      const url = src ? resolveUrl(src, options.baseUrl) : null;
      const alt = collapse(el.getAttribute("alt") ?? "");
      if (!url) return alt;
      return `![${alt}](${url})`;
    }
    default:
      return inner();
  }
}

function renderInlineChildren(el: Element, options: MarkdownOptions): string {
  const spaced = layoutOf(el) !== "flow";
  let out = "";
  for (const child of Array.from(el.childNodes)) {
    const part = renderInline(child, options);
    out += spaced && isElement(child) ? ` ${part} ` : part;
  }
  return out;
}

function finishParagraph(text: string): string {
  return collapse(text).replaceAll(HARD_BREAK, "\\\n");
}

/** 段落の先頭が見出しや箇条書きの記号と読める形なら、記号として解釈させない */
function guardLineStart(text: string): string {
  return text
    .replace(/^(\d+)([.)]\s)/, "$1\\$2")
    .replace(/^(#{1,6}\s|[-+*]\s|>|(?:---|\*\*\*|___)\s*$)/, "\\$1");
}

function fenced(code: string, language: string): string {
  const runs = code.match(/`{3,}/g) ?? [];
  const fence = "`".repeat(Math.max(2, ...runs.map((r) => r.length)) + 1);
  const info = language.replace(/[^\w+#.-]/g, "");
  return `${fence}${info}\n${code.replace(/\s+$/, "")}\n${fence}`;
}

function languageOfPre(pre: Element): string {
  const own = pre.getAttribute("data-lang");
  if (own) return own;
  const code = pre.querySelector("code");
  const token = code ? classTokens(code).find((t) => t.startsWith("language-")) : undefined;
  return token ? token.slice("language-".length) : "";
}

function indent(text: string, width: number): string {
  const pad = " ".repeat(width);
  return text
    .split("\n")
    .map((line, i) => (i === 0 || line === "" ? line : pad + line))
    .join("\n");
}

/** 箇条書きの項目や表のセルの中では見出しを書けないので、太字にする */
function headingToBold(block: string): string {
  return block.replace(/^#{1,6} (.+)$/, "**$1**");
}

function renderList(list: Element, options: MarkdownOptions): string {
  const ordered = tagOf(list) === "ol";
  let number = Number(list.getAttribute("start") ?? "1") || 1;
  const items: string[] = [];
  for (const child of Array.from(list.children)) {
    if (isSkipped(child)) continue;
    const blocks = renderBlocks(child, options, false).map(headingToBold);
    if (blocks.length === 0) continue;
    // 手で「- 」と書いてある項目は、そのまま出すと入れ子の箇条書きになる
    blocks[0] = blocks[0].replace(/^\\?[-•]\s+/, "");
    const marker = ordered ? `${number++}. ` : "- ";
    items.push(marker + indent(blocks.join("\n\n"), marker.length));
  }
  // 複数の段落を持つ項目があるときは、項目の境目が分かるように空行で区切る
  const loose = items.some((item) => item.includes("\n\n"));
  return items.join(loose ? "\n\n" : "\n");
}

function renderCell(cell: Element, options: MarkdownOptions): string {
  const blocks = renderBlocks(cell, { ...options, inCell: true }, false).map(headingToBold);
  return blocks
    .join("<br>")
    .replace(/\\\n/g, "<br>")
    .replace(/\n+/g, "<br>")
    .replace(/\|/g, "\\|");
}

function renderTable(table: Element, options: MarkdownOptions): string {
  const rows = Array.from(table.querySelectorAll("tr")).filter((row) => row.closest("table") === table);
  if (rows.length === 0) return "";
  const grid = rows.map((row) =>
    Array.from(row.children)
      .filter((cell) => ["td", "th"].includes(tagOf(cell)))
      .flatMap((cell) => {
        const span = Number(cell.getAttribute("colspan") ?? "1") || 1;
        // GFMの表はセルの結合を持たない。列の数を合わせるため、結合ぶんを空のセルで埋める
        return [renderCell(cell, options), ...Array<string>(span - 1).fill("")];
      }),
  );
  const width = Math.max(...grid.map((row) => row.length));
  const firstIsHeader = rows[0].querySelector("th") !== null && rows[0].querySelector("td") === null;
  // GFMの表は見出し行が必須。見出しの無い表には空の見出し行を足す
  const header = firstIsHeader ? grid[0] : Array<string>(width).fill("");
  const body = firstIsHeader ? grid.slice(1) : grid;
  const line = (cells: string[]) =>
    `| ${Array.from({ length: width }, (_, i) => cells[i] ?? "").join(" | ")} |`;
  return [line(header), line(Array<string>(width).fill("---")), ...body.map(line)].join("\n");
}

function renderBlock(el: Element, options: MarkdownOptions): string[] {
  const tag = tagOf(el);
  switch (tag) {
    case "h1":
    case "h2":
    case "h3":
    case "h4":
    case "h5":
    case "h6": {
      const text = collapse(renderInlineChildren(el, options)).replaceAll(HARD_BREAK, " ");
      return text ? [`${"#".repeat(Number(tag[1]))} ${text}`] : [];
    }
    case "pre": {
      const code = el.textContent ?? "";
      if (!code.trim()) return [];
      if (!options.inCell) return [fenced(code, languageOfPre(el))];
      // 1行ずつインラインコードにする。改行は、renderCellが<br>に直す
      const lines = code.split("\n").filter((line) => line.trim());
      return [lines.map((line) => codeSpan(line.trimEnd())).join("\n")];
    }
    case "ul":
    case "ol": {
      const list = renderList(el, options);
      return list ? [list] : [];
    }
    case "table": {
      const table = renderTable(el, options);
      return table ? [table] : [];
    }
    case "blockquote": {
      const inner = renderBlocks(el, options, true).join("\n\n");
      if (!inner) return [];
      return [
        inner
          .split("\n")
          .map((line) => (line ? `> ${line}` : ">"))
          .join("\n"),
      ];
    }
    case "hr":
      return ["---"];
    case "dt":
    case "summary": {
      const text = finishParagraph(renderInlineChildren(el, options));
      return text ? [`**${text}**`] : [];
    }
    case "a": {
      // カード全体をリンクにした形。先頭の文をリンクにし、残りは続けて書く。
      // 先頭が見出し・引用・表・箇条書き・コードブロックのときは、文でないのでリンクにしない
      const [first, ...rest] = renderBlocks(el, options, false);
      if (!first) return [];
      const head = /^(?:[#>|-]|```)/.test(first) ? first : link(first, el.getAttribute("href"), options.baseUrl);
      return [head, ...rest];
    }
    default:
      return renderBlocks(el, options, true);
  }
}

/**
 * 要素の子を、ブロックの並びに直す。
 * ブロックでない子（文字と行内の要素）は、続いているあいだ1つの段落にまとめる。
 */
function renderBlocks(el: Element, options: MarkdownOptions, guard: boolean): string[] {
  const layout = layoutOf(el);
  const out: string[] = [];
  let run = "";
  const flush = () => {
    const text = finishParagraph(run);
    if (text) out.push(guard ? guardLineStart(text) : text);
    run = "";
  };
  // 段落（p）と見出し以外の入れ物では、隣り合う要素を別々の語として扱う。
  // `<div><span>題</span><span>説明</span></div>`をつなげると「題説明」になる
  const separate = layout !== "flow" || !/^(p|h[1-6]|summary|dt|figcaption)$/.test(tagOf(el));
  let afterElement = false;
  for (const child of Array.from(el.childNodes)) {
    if (child.nodeType === TEXT_NODE) {
      run += escapeText(child.textContent ?? "");
      afterElement = false;
      continue;
    }
    if (!isElement(child) || isSkipped(child)) continue;
    if (isBlock(child)) {
      flush();
      out.push(...renderBlock(child, options));
      afterElement = false;
      continue;
    }
    if (layout === "stack") flush();
    if (separate && afterElement) run += " ";
    run += renderInline(child, options);
    afterElement = true;
    if (layout === "stack") flush();
  }
  flush();
  return out;
}

/** 本文をブロック（段落・見出し・コードブロックなど）の並びで返す */
export function htmlToMarkdownBlocks(root: Element, options: MarkdownOptions): string[] {
  return renderBlocks(root, options, true);
}

export function joinMarkdownBlocks(blocks: string[]): string {
  return `${blocks.join("\n\n").replace(/\n{3,}/g, "\n\n").trim()}\n`;
}

export function htmlToMarkdown(root: Element, options: MarkdownOptions): string {
  return joinMarkdownBlocks(htmlToMarkdownBlocks(root, options));
}
