// Rustマニュアルのコード例とターミナルの実行を手元のRustで動かし、画面に出す記録と一致するかを確かめる。
// pnpm check:rust
//   全ページの記録を確かめる
// pnpm check:rust --write
//   記録（各ページのrecorded.json）を作り直す
// pnpm check:rust --write move split
//   指定したページだけを作り直す
import { spawn, spawnSync } from "node:child_process";
import {
  closeSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { readRunFiles, runInput, snippetInput } from "../client/src/features/rust/core/record-input.ts";

const ROOT = resolve(import.meta.dirname, "..");
const FEATURES = join(ROOT, "client/src/features/rust");
const TUTORIALS = join(ROOT, "tutorials/rust");
// 依存のビルドを使い回すための置き場所。stepごとに分けないと、同じ名前の別のアプリを動かしてしまう
const CACHE = join(ROOT, "node_modules/.cache/rust-records");
const EDITION = "2024";

// wasm-packは、LANGがUTF-8のときだけ絵文字を付ける。読者のターミナルに出る形にそろえる
process.env.LANG = "C.UTF-8";

const args = process.argv.slice(2);
const write = args.includes("--write");
const only = args.filter((arg) => !arg.startsWith("--"));

const has = (command) => spawnSync(command, ["--version"]).status === 0;
if (!has("rustc") || !has("cargo")) {
  console.error("rustcとcargoが見つからない。https://rustup.rs の手順で入れてから実行する");
  process.exit(1);
}
const hasWasmPack = has("wasm-pack");
const version = spawnSync("rustc", ["--version"], { encoding: "utf8" }).stdout.split(" ")[1];
const work = mkdtempSync(join(tmpdir(), "rust-records-"));

let runs = 0;

/** 結果とエラーを1つのファイルに書かせ、ターミナルに出るのと同じ順番で受け取る */
function exec(command, argv, options) {
  const file = join(work, `output-${runs++}.txt`);
  const fd = openSync(file, "w");
  return new Promise((done, fail) => {
    const child = spawn(command, argv, { ...options, stdio: ["ignore", fd, fd] });
    child.on("error", fail);
    child.on("close", (code) => done({ code, output: readFileSync(file, "utf8") }));
  }).finally(() => closeSync(fd));
}

/** 作業用の置き場所のパスを、読者のプロジェクトのパスに置き換える */
const tidy = (output, dir, target) =>
  output.replaceAll(target, "target").replaceAll(dir, "/Users/you/meisai").trimEnd();

/** 時間・スレッドの番号・ファイル名のハッシュは動かすたびに変わるので、比べるときだけ伏せる */
const mask = (output) =>
  output
    .replace(/^(thread '.*') \(\d+\)/gm, "$1")
    .replace(/(deps\/\w+)-[0-9a-f]{16}/g, "$1")
    .replace(/\b(in|Done in) [\d.]+(s|ms)\b/g, "$1");

/** 記録と結果で違う行。CIだけで違うときにも、理由が分かるようにする */
function changedLines(before = "", after = "") {
  const [a, b] = [before, after].map((output) => mask(output).split("\n"));
  const lines = [
    ...a.filter((line) => !b.includes(line)).map((line) => `- ${line}`),
    ...b.filter((line) => !a.includes(line)).map((line) => `+ ${line}`),
  ];
  return lines.length > 0 ? lines : ["出力の行は同じ。入力か、行の順番が違う"];
}

const CARGO_STATUS =
  /^ *(Compiling|Finished|Running|Updating|Locking|Adding|Downloading|Downloaded|Checking) .*\n?/gm;

/** ほかのcargoを待ったときだけ出る行。ここでは2つずつ動かすので、出たり出なかったりする */
const CARGO_WAIT = /^ *Blocking waiting for file lock .*\n?/gm;

/** PATHにあるwasm-optを使ったときだけ出る行。置き場所が入るので残さない */
const WASM_OPT_PATH = /^\[INFO\]: found wasm-opt at .*\n/gm;

async function runSnippet(id, source) {
  const dir = join(work, id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "main.rs"), `${source}\n`);
  const input = snippetInput(source);
  const compile = async (...options) => {
    const argv = ["--edition", EDITION, ...options, "main.rs", "-o", "app"];
    const { code, output } = await exec("rustc", argv, { cwd: dir });
    return { failed: code !== 0, message: output.trim() };
  };
  const built = await compile();
  if (built.failed) {
    // 関係の無い警告が先に出ると、エラーが埋もれる。エラーだけを出させる
    const { message } = await compile("--cap-lints", "allow");
    return { input, kind: "compile", errorCode: /error\[(E\d+)\]/.exec(message)?.[1], output: message };
  }
  if (built.message) throw new Error(`${id}: 警告が出ている\n${built.message}`);
  const ran = await exec(join(dir, "app"), [], { cwd: dir });
  return { input, kind: ran.code === 0 ? "ok" : "panic", output: tidy(ran.output, dir, dir) };
}

async function runStep(id, spec) {
  const [command, ...rest] = spec.cmd.split(" ");
  // 写した場所はGitのリポジトリではないので、ファイルの一覧だけは元の場所で出す
  if (spec.cmd === "git ls-files") {
    const { code, output } = await exec(command, rest, { cwd: join(TUTORIALS, spec.step) });
    return { input: runInput(spec, TUTORIALS), code, output: output.trimEnd() };
  }
  if (command !== "cargo" && command !== "wasm-pack") {
    throw new Error(`${id}: cargoとwasm-packとgit ls-files以外は動かさない（${spec.cmd}）`);
  }
  if (command === "wasm-pack" && !hasWasmPack) return null;
  const dir = join(work, id, "meisai");
  const isNew = rest[0] === "new";
  for (const [file, text] of isNew ? [] : readRunFiles(spec, TUTORIALS)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), text);
  }
  // cargo newは、まだフォルダが無い場所で動かす
  const cwd = isNew ? dirname(dir) : dir;
  mkdirSync(cwd, { recursive: true });
  const target = join(CACHE, spec.step);
  const options = {
    cwd,
    env: {
      ...process.env,
      CARGO_TARGET_DIR: target,
      CARGO_TERM_COLOR: "never",
      // テストの結果が出る順番をそろえる
      RUST_TEST_THREADS: "1",
    },
  };
  // 依存のビルドの表示が記録に混ざらないよう、先に済ませる
  if (command === "cargo" && ["run", "test"].includes(rest[0])) {
    await exec("cargo", ["build", "--quiet", ...(rest[0] === "test" ? ["--tests"] : [])], options);
    if (spec.cargoStatus) {
      // CompilingとFinishedの行を出すため、アプリだけを作り直させる
      writeFileSync(join(dir, "src/main.rs"), readFileSync(join(dir, "src/main.rs")));
    }
  }
  const ran = await exec(command, rest, options);
  const output = ran.output.replace(WASM_OPT_PATH, "").replace(CARGO_WAIT, "");
  const text = spec.cargoStatus ? output : output.replace(CARGO_STATUS, "");
  return { input: runInput(spec, TUTORIALS), code: ran.code, output: tidy(text, dir, target) };
}

/** 同時に動かす数をlimitまでにして、すべて動かす */
async function pool(tasks, limit) {
  const queue = [...tasks];
  await Promise.all(
    Array.from({ length: limit }, async () => {
      for (let task = queue.shift(); task; task = queue.shift()) await task();
    }),
  );
}

const load = async (file, name) => (existsSync(file) ? (await import(file))[name] : {});
const names = readdirSync(FEATURES, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .filter((name) => existsSync(join(FEATURES, name, "snippets.ts")) || existsSync(join(FEATURES, name, "runs.ts")))
  .filter((name) => only.length === 0 || only.includes(name));

const pages = await Promise.all(
  names.map(async (name) => ({
    name,
    sources: await load(join(FEATURES, name, "snippets.ts"), "SOURCES"),
    specs: await load(join(FEATURES, name, "runs.ts"), "RUNS"),
    snippets: {},
    runs: {},
  })),
);

try {
  await pool(
    pages.flatMap((page) =>
      Object.entries(page.sources).map(([id, source]) => async () => {
        page.snippets[id] = await runSnippet(`${page.name}-${id}`, source);
      }),
    ),
    availableParallelism(),
  );
  // 同じstepは同じ置き場所を使うので、順番に動かす
  const bySteps = new Map();
  for (const page of pages) {
    for (const [id, spec] of Object.entries(page.specs)) {
      if (!bySteps.has(spec.step)) bySteps.set(spec.step, []);
      bySteps.get(spec.step).push(async () => {
        page.runs[id] = await runStep(`${page.name}-${id}`, spec);
      });
    }
  }
  await pool(
    [...bySteps.values()].map((tasks) => async () => {
      for (const task of tasks) await task();
    }),
    2,
  );
} finally {
  rmSync(work, { recursive: true, force: true });
}

let count = 0;
let skipped = 0;
const bad = [];
for (const page of pages) {
  const file = join(FEATURES, page.name, "recorded.json");
  const old = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { rustc: "", snippets: {}, runs: {} };
  // エラー文の書き方はrustcのバージョンで変わる。違うときは、結果の種類とエラー番号だけを比べる
  const sameVersion = old.rustc === version;
  const view = (r) =>
    JSON.stringify(r && { ...r, output: sameVersion || r.kind === "ok" ? mask(r.output) : "" });
  const next = { rustc: version, snippets: {}, runs: {} };
  for (const [kind, specs] of [["snippets", page.sources], ["runs", page.specs]]) {
    for (const id of Object.keys(specs)) {
      count++;
      const before = old[kind][id];
      const after = page[kind][id];
      if (!after) skipped++;
      const same = !after || view(after) === view(before);
      // 伏せた値だけが違うなら前の記録を残し、取り直すたびに差分が出ないようにする
      next[kind][id] = same && sameVersion ? before : (after ?? before);
      if (!same) bad.push({ id: `${page.name}/${id}`, lines: changedLines(before?.output, after.output) });
    }
    for (const id of Object.keys(old[kind])) {
      if (!(id in specs)) bad.push({ id: `${page.name}/${id}`, lines: ["- もう無い例の記録"] });
    }
  }
  if (write) writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
}

if (skipped > 0) console.warn(`wasm-packが無いため、${skipped}件は動かしていない`);
if (write) {
  console.log(`${count}件を記録した（rustc ${version}）。変わったもの${bad.length}件`);
} else {
  for (const { id, lines } of bad) {
    console.error(`${id}: 記録と違う。変更が正しければ pnpm check:rust --write で取り直す`);
    for (const line of lines) console.error(`  ${line}`);
  }
  console.log(`${count}件を確認（rustc ${version}）。不一致${bad.length}件`);
  if (bad.length) process.exit(1);
}
