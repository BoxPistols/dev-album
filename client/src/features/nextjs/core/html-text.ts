/** 届いたHTMLを、読みやすい形にする */

const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/;

/** 模擬環境やReactが続きをつなぐために入れた、学習者のコードではない部分 */
const NOISE = /<(script|template)\b[^>]*>[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g;

/** 部品の木の荷札（data-…）と、空の属性を外す */
const cleanTag = (tag: string) => tag.replace(/\s(?:data-precedence|data-href|data-nextlab|data-dgst|data-msg|data-stck|data-cstck)(?:="[^"]*")?/g, "");

/**
 * タグごとに改行し、入れ子の分だけ下げる。文字だけを囲むタグは1行にまとめる。
 * 途中までのHTML（届いた1つ目の区切り）も渡せる。
 */
export function readableHtml(html: string): string {
  const tokens = html.replace(NOISE, "").match(/<style\b[\s\S]*?<\/style>|<[^>]+>|[^<]+/g) ?? [];
  const lines: string[] = [];
  let depth = 0;
  const put = (text: string) => lines.push("  ".repeat(Math.max(depth, 0)) + text);
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const name = /^<\/?([a-z][\w-]*)/i.exec(token)?.[1]?.toLowerCase();
    if (!name) {
      const text = token.replace(/\s+/g, " ").trim();
      if (text) put(text);
    } else if (name === "style" && token.endsWith("</style>")) put(`${cleanTag(token.slice(0, token.indexOf(">") + 1))}…</style>`);
    else if (token.startsWith("</")) {
      depth--;
      put(token);
    } else if (VOID.test(name) || token.endsWith("/>")) put(cleanTag(token));
    else {
      const [text, close] = [tokens[i + 1], tokens[i + 2]];
      const closing = `</${name}>`;
      if (text === closing) {
        put(cleanTag(token) + closing);
        i += 1;
      } else if (text && !text.startsWith("<") && close === closing) {
        put(cleanTag(token) + text.replace(/\s+/g, " ") + closing);
        i += 2;
      } else {
        put(cleanTag(token));
        depth++;
      }
    }
  }
  return lines.join("\n");
}

const NAMED = new Map([["amp", "&"], ["lt", "<"], ["gt", ">"], ["quot", '"'], ["apos", "'"], ["nbsp", "\u00a0"]]);

/** `&amp;`や`&#x27;`を、ブラウザに見える文字へ戻す */
const decode = (text: string) =>
  text.replace(/&(?:#(\d{1,6})|#x([\da-f]{1,5})|([a-z]+));/gi, (found, decimal?: string, hex?: string, name?: string) =>
    name ? (NAMED.get(name) ?? found) : String.fromCodePoint(decimal ? Number(decimal) : parseInt(hex ?? "", 16)),
  );

/** 届いたHTMLに書いてある文字。JavaScriptを動かさない相手（検索エンジンの一部など）に見える物 */
export const textInHtml = (html: string): string =>
  // 先に戻すと、本文に書いた&lt;b&gt;まで、タグとして消える
  decode(
    html
      .replace(NOISE, "")
      .replace(/<style\b[\s\S]*?<\/style>|<title>[\s\S]*?<\/title>/g, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
