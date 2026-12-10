/**
 * 書き出したMarkdownの崩れを見つける。書き出しのスクリプトと検査のスクリプトの両方が使う。
 */

/** これより短い本文は、描画に失敗して見出しだけが残ったものとみなす */
export const MIN_BODY_LENGTH = 200;

interface Split {
  /** コードブロックの外の行 */
  prose: string[];
  /** 閉じていないコードブロックの開始行（1始まり）。無ければnull */
  unclosedAt: number | null;
}

/** CommonMarkの決まりで、フェンスの中と外を分ける。閉じるフェンスは開きと同じ記号で、同じ数以上 */
export function splitFences(markdown: string): Split {
  const prose: string[] = [];
  let open: { mark: string; length: number; line: number } | null = null;
  markdown.split("\n").forEach((line, index) => {
    const fence = line.match(/^(?: {0,3}|(?:> ?)+ {0,3}| {2,}(?=`))(`{3,}|~{3,})(.*)$/);
    if (open) {
      if (fence && fence[1][0] === open.mark && fence[1].length >= open.length && fence[2].trim() === "") {
        open = null;
      }
      return;
    }
    if (fence) {
      open = { mark: fence[1][0], length: fence[1].length, line: index + 1 };
      return;
    }
    prose.push(line);
  });
  return { prose, unclosedAt: open ? (open as { line: number }).line : null };
}

/** コードブロックと行内のコード（`...`）を除いた本文 */
function proseOf(lines: string[]): string {
  return lines
    .join("\n")
    .replace(/(`+)[^`\n]*?[^`\n]\1(?!`)/g, "")
    .replace(/(`+)[^\n]*?\1(?!`)/g, "");
}

// 描画や変換が壊れたときに本文へ出る文字列。ページの文章としては現れない
const BROKEN_OUTPUT: ReadonlyArray<[RegExp, string]> = [
  [/(?<!\\)<\/?(div|span|section|svg|path|button|template)\b/, "エスケープされていないHTMLのタグ"],
  [/\[object Object\]/, "[object Object]"],
  [/<!--\/?\$/, "Reactの目印のコメント"],
];

/**
 * 1ページぶんのMarkdownの崩れを返す。崩れが無ければ空の配列。
 * ここに挙げるものは、どのページでも起きてはいけない。
 */
export function findMarkdownProblems(markdown: string): string[] {
  const problems: string[] = [];
  const body = markdown.replace(/^---\n[\s\S]*?\n---\n/, "");
  if (body.trim().length < MIN_BODY_LENGTH) {
    problems.push(`本文が短い（${body.trim().length}文字）`);
  }
  const { prose, unclosedAt } = splitFences(body);
  if (unclosedAt !== null) problems.push(`${unclosedAt}行目のコードブロックが閉じていない`);
  if (!prose.some((line) => /^# \S/.test(line))) problems.push("h1の見出しが無い");
  const text = proseOf(prose);
  for (const [pattern, label] of BROKEN_OUTPUT) {
    const line = text.split("\n").find((l) => pattern.test(l));
    if (line !== undefined) problems.push(`${label}: ${line.trim().slice(0, 80)}`);
  }
  return problems;
}

// JSXの属性の書き方。コードブロックの外にあれば、コードが本文に漏れた疑いがある。
// ただしJSXを説明するページは文章の中にも書くので、検査の側で既知の行を除いて使う
const JSX_TRACES: ReadonlyArray<RegExp> = [/className=/, /style=\{\{/, /\{' '\}|\{" "\}/, /dangerouslySetInnerHTML=/];

/** コードブロックと行内のコードの外で、JSXの属性の書き方を含む行を返す */
export function findJsxTraces(markdown: string): string[] {
  const { prose } = splitFences(markdown);
  return proseOf(prose)
    .split("\n")
    .filter((line) => JSX_TRACES.some((pattern) => pattern.test(line)))
    .map((line) => line.trim());
}
