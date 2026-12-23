/** cargo testが動かした、テスト1つ分の結果 */
export interface Outcome {
  name: string;
  ok: boolean;
  /** 失敗した理由。通ったテストには無い */
  reason?: string;
}

/** cargo testの出力から、テストごとの結果を読み取る */
export function readOutcomes(output: string): Outcome[] {
  const tests = output.matchAll(/^test \S+::(\S+) \.\.\. (ok|FAILED)$/gm);
  return [...tests].map(([, name, result]) => {
    const [, detail = ""] = output.split(`::${name} stdout ----`);
    return {
      name,
      ok: result === "ok",
      reason: /panicked at .+:\n([\s\S]+?)\nnote:/.exec(detail)?.[1],
    };
  });
}
