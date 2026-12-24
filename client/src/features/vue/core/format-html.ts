const VOID = new Set(["br", "hr", "img", "input", "meta", "link", "wbr"]);

/**
 * 描かれたHTMLを、入れ子の深さで字下げして読みやすくする。
 * Vueが目印に置くコメント（<!---->・<!--v-if-->など）は、v-ifの説明に使うので残す。
 */
export function formatHtml(html: string): string {
  const tokens = html.match(/<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|[^<]+/g) ?? [];
  const lines: string[] = [];
  let depth = 0;
  /** 開いたばかりで、まだ中身の無いタグの行 */
  let open = -1;
  for (const token of tokens) {
    if (token.startsWith("</")) {
      depth = Math.max(0, depth - 1);
      // 中身が文字だけの要素は、1行にまとめる
      if (open >= 0 && open === lines.length - 1) lines[open] += token;
      else lines.push("  ".repeat(depth) + token);
      open = -1;
    } else if (token.startsWith("<")) {
      lines.push("  ".repeat(depth) + token);
      const name = token.match(/^<([\w-]+)/)?.[1]?.toLowerCase();
      if (name && !VOID.has(name) && !token.endsWith("/>")) {
        open = lines.length - 1;
        depth++;
      } else {
        open = -1;
      }
    } else {
      const text = token.replace(/\s+/g, " ").trim();
      if (!text) continue;
      if (open >= 0 && open === lines.length - 1) lines[open] += text;
      else {
        lines.push("  ".repeat(depth) + text);
        open = -1;
      }
    }
  }
  return lines.join("\n");
}
