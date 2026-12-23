// 記録が、いまのコードで取ったものかを確かめるための値。
// `scripts/check-rust-records.mjs`と`rust.test.ts`が使う。ページからは読み込まない。
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import type { RunSpec } from "./records";

/** ビルドで作られるもの。記録の元になるファイルではない */
const GENERATED = new Set(["target", "pkg"]);

const digest = (text: string) =>
  createHash("sha256").update(text).digest("hex").slice(0, 16);

export const snippetInput = (source: string) => digest(source);

/** フォルダの中のファイルを、相対パスと中身の組で返す */
export function readProject(dir: string): [string, string][] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .map((path) => relative(dir, path))
    .filter((path) => !path.split("/").some((part) => GENERATED.has(part)))
    .sort()
    .map((path) => [path, readFileSync(join(dir, path), "utf8")]);
}

/** stepのファイルを読み、patchを当てて返す */
export function readRunFiles(
  spec: RunSpec,
  tutorials: string,
): [string, string][] {
  const files = new Map(readProject(join(tutorials, spec.step)));
  for (const change of spec.patch ?? []) {
    if ("copyOf" in change) {
      files.set(
        change.file,
        readFileSync(join(tutorials, change.copyOf), "utf8"),
      );
      continue;
    }
    const text = files.get(change.file) ?? "";
    if (text.split(change.from).length !== 2) {
      throw new Error(
        `${spec.step}/${change.file}に「${change.from}」が1か所だけある必要がある`,
      );
    }
    files.set(
      change.file,
      text.replace(change.from, () => change.to),
    );
  }
  return [...files];
}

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
