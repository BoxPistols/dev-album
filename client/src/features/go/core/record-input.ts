// Goの記録とwasmが、いまのコードで取ったものかを確かめるための値。
import { readFileSync } from "node:fs";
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
      spec.thenPost ?? "",
      spec.stopAfter ?? 0,
      readRunFiles(spec, tutorials),
      spec.practice ? readProject(join(tutorials, "practice")) : [],
    ]),
  );
}

/** 見本のwasmにするファイル。通信・保存・画面のサーバーのほかは、読者が作るアプリと同じもの */
export const DEMO_FILES = [
  ..."go.mod app.go check.go date.go errors.go feed.go history.go site.go"
    .split(" ")
    .map((name) => `koshin/${name}`),
  "practice/sites.go",
  "demo/main.go",
];

/** 見本のwasmの元になるファイルの値 */
export const wasmInput = (tutorials: string): string =>
  digest(
    JSON.stringify(
      DEMO_FILES.map((file) => [
        file,
        readFileSync(join(tutorials, file), "utf8"),
      ]),
    ),
  );
