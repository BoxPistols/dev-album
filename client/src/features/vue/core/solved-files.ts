import type { VueFile } from "./types";

/** 正解したときのファイルを、1つの文字列にまとめる（学習の記録は、問題ごとに1つの文字列を残す） */
export function packFiles(files: readonly VueFile[]): string {
  return JSON.stringify(
    Object.fromEntries(files.map(({ name, code }) => [name, code])),
  );
}

/**
 * まとめた文字列を、問題のファイルへ戻す。
 * 記録が無い・壊れている・問題のファイルの名前が変わった、のどれかならnullを返す
 */
export function unpackFiles(
  packed: string | null,
  files: readonly VueFile[],
): VueFile[] | null {
  if (packed === null) return null;
  let saved: unknown;
  try {
    saved = JSON.parse(packed);
  } catch {
    return null;
  }
  if (typeof saved !== "object" || saved === null) return null;
  const codes = new Map<string, unknown>(Object.entries(saved));
  const restored: VueFile[] = [];
  for (const file of files) {
    const code = codes.get(file.name);
    if (typeof code !== "string") return null;
    restored.push({ ...file, code });
  }
  return restored;
}
