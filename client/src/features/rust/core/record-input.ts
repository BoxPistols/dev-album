// Rustの記録とwasmが、いまのコードで取ったものかを確かめるための値。
import { join } from "node:path";
import {
  digest,
  readProject,
  readRunFiles,
} from "../../course/core/record-input.ts";
import type { RunSpec } from "./records";

export {
  readProject,
  readRunFiles,
  snippetInput,
} from "../../course/core/record-input.ts";

export function runInput(spec: RunSpec, tutorials: string): string {
  return digest(
    JSON.stringify([
      spec.cmd,
      spec.cargoStatus ?? false,
      readRunFiles(spec, tutorials),
    ]),
  );
}

/** 明細アプリのwasmの元になるファイルの値 */
export function wasmInput(tutorials: string): string {
  const files = readProject(join(tutorials, "meisai"));
  return digest(
    JSON.stringify(files.filter(([name]) => /^(src\/|Cargo\.)/.test(name))),
  );
}
