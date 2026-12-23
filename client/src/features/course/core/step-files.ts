// 講座の段階ごとのファイルを、「このページまでの全コード」に並べる形にする。

export interface StepFile {
  /** プロジェクトのフォルダからのパス */
  name: string;
  code: string;
  /** 前のページから増えた・変わったファイルに付ける */
  change?: "new" | "edit";
}

/** sourcesのキーは、tutorials/<講座>/<段階のフォルダ>/<ファイル> */
export function collectSteps(
  sources: Record<string, string>,
  /** 最後の段階。読者が書き終えたアプリ */
  finished: string,
) {
  const steps = new Map<string, Map<string, string>>();
  for (const [path, code] of Object.entries(sources)) {
    const [, step, name] = /\/tutorials\/[^/]+\/([^/]+)\/(.+)$/.exec(path)!;
    steps.set(step, (steps.get(step) ?? new Map()).set(name, code));
  }
  /** 段階の順に並べたフォルダ */
  const folders = [
    ...[...steps.keys()].filter((step) => step !== finished).sort(),
    finished,
  ];

  /** その段階の全ファイル。前の段階から変わったものを先に並べる */
  function filesOf(step: string): StepFile[] {
    const before = steps.get(folders[folders.indexOf(step) - 1]);
    const files = [...steps.get(step)!].map(([name, code]): StepFile => {
      if (!before?.has(name)) return { name, code, change: "new" };
      if (before.get(name) !== code) return { name, code, change: "edit" };
      return { name, code };
    });
    return files.sort(
      (a, b) =>
        Number(!a.change) - Number(!b.change) || a.name.localeCompare(b.name),
    );
  }
  return { folders, filesOf };
}
