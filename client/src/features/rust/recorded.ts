import data from "./recorded.json";
import { SNIPPETS, type SnippetId } from "./snippets";

export interface RustResult {
  ok: boolean;
  /** コンパイルエラーの番号（例: E0382） */
  errorCode?: string;
  /** 実行結果、またはコンパイラーが出した文 */
  output: string;
}

const results: Record<string, RustResult> = data.results;

/** 記録に使ったrustcのバージョン */
export const RUSTC_VERSION: string = data.rustc;

export function resultOf(id: SnippetId): RustResult {
  return results[id];
}

/** 公式のRust Playgroundを、コードを入れた状態で開くURL */
export function playgroundUrl(id: SnippetId): string {
  const query = new URLSearchParams({
    version: "stable",
    mode: "debug",
    edition: data.edition,
    code: SNIPPETS[id],
  });
  return `https://play.rust-lang.org/?${query}`;
}
