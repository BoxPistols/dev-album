// コード例とターミナルの実行の「実際の結果」。各ページのrecorded.jsonは、
// `pnpm check:rust --write`や`pnpm check:go --write`が書く。手で書かない。

export interface SnippetResult {
  /** ok: 最後まで動いた / compile: コンパイルエラー / panic: 動かしている途中で止まった */
  kind: "ok" | "compile" | "panic";
  /** コンパイルエラーの番号（例: E0382） */
  errorCode?: string;
  /** 実行結果、またはコンパイラーが出した文 */
  output: string;
}

/** コード例を、何で動かしたか */
export interface SnippetTool {
  /** CodeBlockに渡す言語 */
  language: string;
  /** 例: Rustのコンパイラー（rustc 1.92.0） */
  name: string;
  /** ブラウザで自由に書き換えられる公式の場所 */
  playground: (source: string) => { href: string; label: string };
}

/** コード例1つと、動かした結果 */
export interface Snippet {
  id: string;
  source: string;
  tool: SnippetTool;
  result: SnippetResult;
}

/** 動かす前に、stepのファイルへ加える変更。途中の状態やエラーになる例を見せるときに使う */
export type Patch =
  /** ファイルの中の1か所を書き換える */
  | { file: string; from: string; to: string }
  /** ファイルの中身を、別のファイル（講座のフォルダからのパス）に入れ替える */
  | { file: string; copyOf: string };

/** 読者のPCでの実行1回分の指定。`tutorials/<講座>/<step>`を写した場所で動かす */
export interface RunSpec {
  step: string;
  /** 読者が打つコマンド */
  cmd: string;
  patch?: Patch[];
}

/** 実行の指定と、記録した結果 */
export interface Run extends RunSpec {
  /** 終了コード。0なら成功 */
  code: number;
  output: string;
}

/** recorded.jsonの形。inputは、記録したときのコードを確かめるための値 */
export interface RecordedFile {
  // JSONを読み込んだときの型に合わせ、kindは文字列で受ける
  snippets: Record<
    string,
    { input: string; kind: string; errorCode?: string; output: string }
  >;
  runs: Record<string, { input: string; code: number; output: string }>;
}

/** コード例に、記録した結果を結びつける */
export function withResults<Id extends string>(
  sources: Record<Id, string>,
  recorded: RecordedFile,
  tool: SnippetTool,
): Record<Id, Snippet> {
  const entries = Object.entries<string>(sources).map(([id, source]) => {
    const { input: _, ...result } = recorded.snippets[id];
    return [id, { id, source, tool, result }];
  });
  return Object.fromEntries(entries) as Record<Id, Snippet>;
}

/** ターミナルの実行に、記録した結果を結びつける */
export function withOutputs<Id extends string>(
  specs: Record<Id, RunSpec>,
  recorded: RecordedFile,
): Record<Id, Run> {
  const entries = Object.entries<RunSpec>(specs).map(([id, spec]) => {
    const { code, output } = recorded.runs[id];
    return [id, { ...spec, code, output }];
  });
  return Object.fromEntries(entries) as Record<Id, Run>;
}
