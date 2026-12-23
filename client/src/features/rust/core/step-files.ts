// tutorials/rust/step-*のファイルを、「このページまでの全コード」に並べる形にする。

export interface StepFile {
  /** プロジェクトのフォルダからのパス */
  name: string;
  code: string;
  /** 前のページから増えた・変わったファイルに付ける */
  change?: "new" | "edit";
}

/** import.meta.globの結果を、プロジェクトのフォルダからのパスで引けるようにする */
const byName = (files: Record<string, string>) =>
  new Map(
    Object.entries(files).map(([path, code]) => [
      path.replace(/^.*\/tutorials\/rust\/[^/]+\//, ""),
      code,
    ]),
  );

/** 前のページから変わったファイルを先に並べる */
export function stepFiles(
  current: Record<string, string>,
  previous: Record<string, string> = {},
): StepFile[] {
  const before = byName(previous);
  const files = [...byName(current)].map(([name, code]): StepFile => {
    if (!before.has(name)) return { name, code, change: "new" };
    if (before.get(name) !== code) return { name, code, change: "edit" };
    return { name, code };
  });
  return files.sort(
    (a, b) =>
      Number(!a.change) - Number(!b.change) || a.name.localeCompare(b.name),
  );
}
