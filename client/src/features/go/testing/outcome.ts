/** go testが動かした、テスト1つ分の結果 */
export interface Outcome {
  name: string;
  ok: boolean;
  /** 失敗した理由。通ったテストには無い */
  reason?: string;
}

/** テストのコードから、テストの名前を並べる */
export const testNames = (...sources: string[]) =>
  sources.flatMap((source) =>
    [...source.matchAll(/^func (Test\w+)\(/gm)].map(([, name]) => name),
  );

/** go testの出力から、テストごとの結果を読み取る。出力に出るのは、失敗したテストだけ */
export function readOutcomes(names: string[], output: string): Outcome[] {
  return names.map((name) => {
    const failed = new RegExp(
      `^--- FAIL: ${name} \\(.+\\)\\n((?: {4}.+\\n?)+)`,
      "m",
    ).exec(output);
    return { name, ok: !failed, reason: failed?.[1].replace(/^ {4}/gm, "") };
  });
}
