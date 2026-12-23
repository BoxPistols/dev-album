/** Goのstrings.TrimSpaceと同じく、前後の空白を取る。全角の空白は、先に半角へ変えてある */
const tidy = (line: string) => line.replaceAll("\u3000", " ").trim();

export interface LineResult {
  /** 前後の空白を取ったあとの行 */
  trimmed: string;
  /** 飛ばした理由。サイトの行には無い */
  skipped?: string;
  place: string;
  name: string;
  /** 途中に空白があり、2つに分けられたか */
  found: boolean;
}

/** GoのparseSiteと同じ手順で、sites.txtの1行を読む */
export function traceLine(line: string): LineResult {
  const trimmed = tidy(line);
  const none = { trimmed, place: "", name: "", found: false };
  if (trimmed === "") return { ...none, skipped: "空の行" };
  if (trimmed.startsWith("#")) return { ...none, skipped: "#で始まるメモ" };
  const at = trimmed.indexOf(" ");
  if (at < 0) return { ...none, place: trimmed, name: trimmed };
  return {
    trimmed,
    place: trimmed.slice(0, at),
    name: trimmed.slice(at + 1).trim(),
    found: true,
  };
}
