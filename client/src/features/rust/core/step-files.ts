// tutorials/rustの段階ごとのファイルを、「このページまでの全コード」に並べる形にする。

export interface StepFile {
  /** プロジェクトのフォルダからのパス */
  name: string;
  code: string;
  /** 前のページから増えた・変わったファイルに付ける */
  change?: "new" | "edit";
}

/** 読者が書くファイル。cargoとwasm-packが作るフォルダは除く */
const SOURCES = import.meta.glob<string>(
  ["@tutorials/rust/*/**/*.{rs,toml,csv,html,css,js}", "!**/{target,pkg}/**"],
  { query: "?raw", import: "default", eager: true },
);

/** 段階のフォルダと、その中のファイル */
const steps = new Map<string, Map<string, string>>();
for (const [path, code] of Object.entries(SOURCES)) {
  const [, step, name] = /\/tutorials\/rust\/([^/]+)\/(.+)$/.exec(path)!;
  steps.set(step, (steps.get(step) ?? new Map()).set(name, code));
}

/** 最後の段階。読者が書き終えたアプリ */
const FINISHED = "meisai";
/** 段階の順に並べたフォルダ */
export const STEP_FOLDERS = [
  ...[...steps.keys()].filter((step) => step !== FINISHED).sort(),
  FINISHED,
];

/** その段階の全ファイル。前の段階から変わったものを先に並べる */
export function filesOf(step: string): StepFile[] {
  const before = steps.get(STEP_FOLDERS[STEP_FOLDERS.indexOf(step) - 1]);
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
