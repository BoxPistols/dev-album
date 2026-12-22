// Rustマニュアルのコードを手元のrustcに通し、画面に出す記録と一致するかを確かめる。
// 使い方: pnpm check:rust            記録との一致を確かめる
//         pnpm check:rust --write    記録（recorded.json）を作り直す
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { SNIPPETS } from "../client/src/features/rust/snippets.ts";

const EDITION = "2024";
const RECORDED = resolve(
  import.meta.dirname,
  "../client/src/features/rust/recorded.json",
);
const write = process.argv.includes("--write");

let version;
try {
  version = execFileSync("rustc", ["--version"], { encoding: "utf8" }).split(" ")[1];
} catch {
  console.error("rustcが見つからない。https://rustup.rs の手順で入れてから実行する");
  process.exit(1);
}

const work = mkdtempSync(join(tmpdir(), "rust-snippets-"));

function run(id, source) {
  const dir = join(work, id);
  mkdirSync(dir);
  writeFileSync(join(dir, "main.rs"), source);
  const built = spawnSync("rustc", ["--edition", EDITION, "main.rs", "-o", "app"], {
    cwd: dir,
    encoding: "utf8",
  });
  const stderr = built.stderr.trim();
  if (built.status !== 0) {
    return { source, ok: false, errorCode: /error\[(E\d+)\]/.exec(stderr)?.[1] ?? "", output: stderr };
  }
  if (stderr) throw new Error(`${id}: 警告が出ている\n${stderr}`);
  return { source, ok: true, output: execFileSync(join(dir, "app"), { encoding: "utf8" }).trim() };
}

let results;
try {
  results = Object.fromEntries(
    Object.entries(SNIPPETS).map(([id, source]) => [id, run(id, source)]),
  );
} finally {
  rmSync(work, { recursive: true, force: true });
}

const count = Object.keys(results).length;
if (write) {
  writeFileSync(
    RECORDED,
    `${JSON.stringify({ rustc: version, edition: EDITION, results }, null, 2)}\n`,
  );
  console.log(`${count}件を記録した（rustc ${version}）`);
} else {
  const recorded = JSON.parse(readFileSync(RECORDED, "utf8"));
  const sameVersion = recorded.rustc === version;
  // エラー文の書き方はrustcのバージョンで変わる。違うときは、エラー番号と実行結果だけを比べる
  const view = (r) =>
    JSON.stringify(r && (sameVersion || r.ok ? r : { ...r, output: "" }));
  const ids = new Set([...Object.keys(results), ...Object.keys(recorded.results)]);
  const bad = [...ids].filter((id) => view(results[id]) !== view(recorded.results[id]));
  for (const id of bad) console.error(`${id}: 記録と違う`);
  console.log(`${count}件を確認（rustc ${version}、記録は${recorded.rustc}）。不一致${bad.length}件`);
  if (bad.length) process.exit(1);
}
