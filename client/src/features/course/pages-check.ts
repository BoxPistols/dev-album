// テスト用。講座のページに載せた文とコードを確かめる。

/** 部品のWriteCodeに渡された、読者が書くコード */
export interface Written {
  file: string;
  action: string;
  code: string;
}

/** 日本語の文の途中に入った、半角の空白。JSXの中で文を改行すると、空白として表示される */
export function straySpaces(html: string): string[] | null {
  const text = html
    .replace(/<(pre|textarea)[\s\S]*?<\/\1>/g, "\n")
    .replace(/<code[\s\S]*?<\/code>/g, "■")
    .replace(/<[^>]+>/g, "\n");
  return text.match(
    /.{0,8}[■ぁ-んァ-ヶー一-龠、。] +[■ぁ-んァ-ヶ一-龠].{0,8}/g,
  );
}

/** 前のSTEPから増えた行のうち、ページに載っていないもの */
export function missingLines(
  before: ReadonlyMap<string, string>,
  after: Iterable<[file: string, code: string]>,
  written: readonly Written[],
): string[] {
  const missing: string[] = [];
  for (const [file, code] of after) {
    const known = new Set(before.get(file)?.split("\n"));
    const blocks = written.filter((block) => block.file === file);
    const shown = new Set(
      blocks
        .flatMap((block) => block.code.split("\n"))
        .map((line) => line.trim()),
    );
    for (const line of code.split("\n")) {
      const text = line.trim();
      if (!text || known.has(line) || shown.has(text)) continue;
      // importに足す1行は、「importに"io"を足し、…」のように、見出しに書くこともある
      if (
        /^"[\w/]+"$/.test(text) &&
        blocks.some((b) => b.action.includes(text))
      )
        continue;
      missing.push(`${file}: ${line}`);
    }
  }
  return missing;
}
