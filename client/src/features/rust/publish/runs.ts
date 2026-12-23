import type { RunSpec } from "../core/records";

export const RUNS = {
  // 完成形のフォルダには、読者が公開するときと同じ名前のファイルが入っている
  files: { step: "meisai", cmd: "git ls-files" },
} satisfies Record<string, RunSpec>;
