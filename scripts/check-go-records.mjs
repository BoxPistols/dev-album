// Goマニュアルのコード例とターミナルの実行を手元のGoで動かし、画面に出す記録と一致するかを確かめる。
// pnpm check:go
//   全ページの記録を確かめる
// pnpm check:go --write
//   記録（各ページのrecorded.json）を作り直す
// pnpm check:go --write syntax errors
//   指定したページだけを作り直す
// ポート9000（練習用のサイト）と8321（アプリ）が空いている必要がある。
import { spawn, spawnSync } from "node:child_process";
import {
  chmodSync,
  closeSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { readRunFiles, runInput, snippetInput } from "../client/src/features/go/core/record-input.ts";

const ROOT = resolve(import.meta.dirname, "..");
const FEATURES = join(ROOT, "client/src/features/go");
const TUTORIALS = join(ROOT, "tutorials/go");
const PRACTICE = "http://localhost:9000";

const args = process.argv.slice(2);
const write = args.includes("--write");
const only = args.filter((arg) => !arg.startsWith("--"));

const names = readdirSync(FEATURES, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .filter((name) => existsSync(join(FEATURES, name, "snippets.ts")) || existsSync(join(FEATURES, name, "runs.ts")));

// コンパイルエラーの文は、バージョンで変わることがある。いつも同じバージョンで動かす
const recordOf = (name) => {
  const file = join(FEATURES, name, "recorded.json");
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { go: "", snippets: {}, runs: {} };
};
const VERSION = "1.27.5";
const env = { ...process.env, GOTOOLCHAIN: `go${VERSION}`, TZ: "Asia/Tokyo", LANG: "C.UTF-8", NO_COLOR: "1" };
const found = spawnSync("go", ["env", "GOVERSION", "GOROOT"], { env, encoding: "utf8" });
const [version, goroot] = found.stdout?.split("\n") ?? [];
if (found.status !== 0 || version !== `go${VERSION}`) {
  console.error(`Go ${VERSION}を使えない。https://go.dev/dl/ から入れて実行する\n${found.stderr ?? ""}`);
  process.exit(1);
}

const work = realpathSync(mkdtempSync(join(tmpdir(), "go-records-")));
let runs = 0;

/** 動いているプログラム。途中で失敗しても、ポートを使ったまま残らないように止める */
const running = new Map();
process.on("exit", () => {
  for (const stop of running.values()) stop();
});

/** 結果とエラーを1つのファイルに書かせ、ターミナルに出るのと同じ順番で受け取る */
function exec(command, argv, { stopAfter, ...options }) {
  const file = join(work, `output-${runs++}.txt`);
  const fd = openSync(file, "w");
  return new Promise((done, fail) => {
    // detachedで別のグループにし、止めるときにgo runとアプリの両方へ合図を送る（Ctrl+Cと同じ）
    const child = spawn(command, argv, { env, ...options, detached: true, stdio: ["ignore", fd, fd] });
    const kill = () => process.kill(-child.pid, "SIGKILL");
    running.set(child, kill);
    const limit = setTimeout(kill, 60_000);
    if (stopAfter) setTimeout(() => process.kill(-child.pid, "SIGINT"), stopAfter * 1000);
    child.on("error", fail);
    child.on("close", (code) => {
      clearTimeout(limit);
      running.delete(child);
      done({ code: code ?? 1, output: readFileSync(file, "utf8") });
    });
  }).finally(() => closeSync(fd));
}

/** 作業用の置き場所とGoのパスを、読者のPCのパスに置き換える */
const tidy = (output, dir) =>
  output.replaceAll(dir, "/Users/you/koshin").replaceAll(goroot, "/usr/local/go").trimEnd();

/** 時間・時刻・メモリの番地と、OSの名前・一時フォルダは、動かす回やPCで変わるので、比べるときだけ伏せる */
const mask = (output) =>
  output
    .replace(/[\d.]+秒で/g, "秒で")
    .replace(/^\d\d:\d\d /gm, "")
    .replace(/\(\d+\.\d+s\)/g, "(s)")
    .replace(/\t(\d+\.\d+s|\(cached\))$/gm, "")
    .replace(/0x[0-9a-f]+/g, "0x")
    .replace(/\S*\/go-build\d+/g, "go-build")
    .replace(/\b(linux|darwin|windows)\/(amd64|arm64)\b/g, "os/arch")
    .replace(/goroutine \d+/g, "goroutine");

/** 記録と結果で違う行。CIだけで違うときにも、理由が分かるようにする */
function changedLines(before = "", after = "") {
  const [a, b] = [before, after].map((output) => mask(output).split("\n"));
  const lines = [
    ...a.filter((line) => !b.includes(line)).map((line) => `- ${line}`),
    ...b.filter((line) => !a.includes(line)).map((line) => `+ ${line}`),
  ];
  return lines.length > 0 ? lines : ["出力の行は同じ。入力か、行の順番が違う"];
}

async function runSnippet(id, source) {
  const dir = join(work, id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "main.go"), `${source}\n`);
  writeFileSync(join(dir, "go.mod"), "module koshin\n\ngo 1.26.0\n");
  const input = snippetInput(source);
  // 整形ずみであることも確かめる。文法の間違いを見せる例では、gofmt自体が失敗する
  const format = await exec("gofmt", ["-l", "."], { cwd: dir });
  if (format.code === 0 && format.output.trim()) throw new Error(`${id}: gofmtの形になっていない\n${format.output}`);
  const built = await exec("go", ["build", "-o", "app", "main.go"], { cwd: dir });
  if (built.code !== 0) return { input, kind: "compile", output: tidy(built.output, dir) };
  const ran = await exec(join(dir, "app"), [], { cwd: dir });
  return { input, kind: ran.code === 0 ? "ok" : "panic", output: tidy(ran.output, dir) };
}

/** 練習用のサイトを開いてactionを動かし、終わったら閉じる */
async function withPractice(action) {
  const server = spawn(join(work, "practice"), { stdio: "ignore" });
  running.set(server, () => server.kill());
  try {
    for (let i = 0; ; i++) {
      const open = await fetch(PRACTICE).then((r) => r.ok, () => false);
      if (open && server.exitCode === null) break;
      if (i > 50 || server.exitCode !== null) throw new Error("練習用のサイトを開けない。ポート9000が使われていないか確かめる");
      await sleep(100);
    }
    return await action();
  } finally {
    server.kill();
    await new Promise((done) => (server.exitCode === null && !server.signalCode ? server.on("close", done) : done()));
    running.delete(server);
  }
}

async function runStep(id, spec) {
  const [command, ...rest] = spec.cmd.split(" ");
  if (command !== "go") throw new Error(`${id}: go以外は動かさない（${spec.cmd}）`);
  const dir = join(work, id, "koshin");
  mkdirSync(dir, { recursive: true });
  // go mod initは、まだ何も無いフォルダで動かす
  for (const [file, text] of rest[1] === "init" ? [] : readRunFiles(spec, TUTORIALS)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), text);
  }
  const action = async () => {
    // ビルドの時間がstopAfterに入らないよう、先に済ませる
    if (rest[0] === "run") await exec("go", ["build", "-o", join(work, id, "warm"), "."], { cwd: dir });
    const run = () => exec("go", rest, { cwd: dir, stopAfter: spec.stopAfter });
    if (spec.thenPost) {
      await run();
      await fetch(`${PRACTICE}/${spec.thenPost}`, { method: "POST" });
    }
    return run();
  };
  const { code, output } = await (spec.practice ? withPractice(action) : action());
  return { input: runInput(spec, TUTORIALS), code, output: tidy(output, dir) };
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
const pages = await Promise.all(
  names
    .filter((name) => only.length === 0 || only.includes(name))
    .map(async (name) => ({
      name,
      sources: await load(join(FEATURES, name, "snippets.ts"), "SOURCES"),
      specs: await load(join(FEATURES, name, "runs.ts"), "RUNS"),
      snippets: {},
      runs: {},
    })),
);

try {
  await exec("go", ["build", "-o", join(work, "practice"), "."], { cwd: join(TUTORIALS, "practice") });
  chmodSync(join(work, "practice"), 0o755);
  const steps = pages.flatMap((page) =>
    Object.entries(page.specs).map(([id, spec]) => ({
      spec,
      run: async () => {
        page.runs[id] = await runStep(`${page.name}-${id}`, spec);
      },
    })),
  );
  // ポートを使うものは、1つずつ動かす。practice: falseは、サイトが閉じていることを確かめる実行
  const usesPort = ({ spec }) => spec.practice !== undefined || spec.stopAfter;
  await Promise.all([
    pool(
      [
        ...pages.flatMap((page) =>
          Object.entries(page.sources).map(([id, source]) => async () => {
            page.snippets[id] = await runSnippet(`${page.name}-${id}`, source);
          }),
        ),
        ...steps.filter((step) => !usesPort(step)).map((step) => step.run),
      ],
      Math.max(1, availableParallelism() - 1),
    ),
    pool(steps.filter(usesPort).map((step) => step.run), 1),
  ]);
} finally {
  rmSync(work, { recursive: true, force: true });
}

let count = 0;
const bad = [];
for (const page of pages) {
  const old = recordOf(page.name);
  const view = (r) => JSON.stringify(r && { ...r, output: mask(r.output) });
  const next = { go: VERSION, snippets: {}, runs: {} };
  for (const [kind, specs] of [["snippets", page.sources], ["runs", page.specs]]) {
    for (const id of Object.keys(specs)) {
      count++;
      const before = old[kind][id];
      const after = page[kind][id];
      const same = view(after) === view(before);
      // 伏せた値だけが違うなら前の記録を残し、取り直すたびに差分が出ないようにする
      next[kind][id] = same ? before : after;
      if (!same) bad.push({ id: `${page.name}/${id}`, lines: changedLines(before?.output, after.output) });
    }
    for (const id of Object.keys(old[kind])) {
      if (!(id in specs)) bad.push({ id: `${page.name}/${id}`, lines: ["- もう無い例の記録"] });
    }
  }
  if (write) writeFileSync(join(FEATURES, page.name, "recorded.json"), `${JSON.stringify(next, null, 2)}\n`);
}

if (write) {
  console.log(`${count}件を記録した（go ${VERSION}）。変わったもの${bad.length}件`);
} else {
  for (const { id, lines } of bad) {
    console.error(`${id}: 記録と違う。変更が正しければ pnpm check:go --write で取り直す`);
    for (const line of lines) console.error(`  ${line}`);
  }
  console.log(`${count}件を確認（go ${VERSION}）。不一致${bad.length}件`);
  if (bad.length) process.exit(1);
}
