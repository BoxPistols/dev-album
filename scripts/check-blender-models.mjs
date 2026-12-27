// Blenderで作る灯台の模型を作り直し、検査の結果が、ページに出す記録と同じかを確かめる。
//   pnpm check:blender           記録と比べる
//   pnpm check:blender --write   模型（client/public/models/blender/）と記録を作り直す
//   --build <フォルダ>  AIの書いたスクリプトで模型を作るところまで。CIで、検査とは別のジョブにするため
//   --from <フォルダ>   --buildで作った模型を受け取り、検査する。AIの書いたスクリプトは動かさない
//
// bpy（PyPI）の入ったPythonが要る。BLENDER_PYTHONで場所を指す。省くとpython3を使う。
import { execFile, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { parseArgs, promisify } from "node:util";

const ROOT = resolve(import.meta.dirname, "..");
const TUTORIAL = join(ROOT, "tutorials/blender");
const MODELS = join(ROOT, "client/public/models/blender");
const RECORD = join(ROOT, "client/src/features/threejs/modeling/recorded.json");
const BPY = "5.3.1";   // 記録を取ったバージョン。変えるときは--writeで取り直す
const PYTHON = process.env.BLENDER_PYTHON || "python3";
const { values: options } = parseArgs({ options: { write: { type: "boolean" }, build: { type: "string" }, from: { type: "string" } } });
const write = options.write ?? false;
if (write && (options.build || options.from)) throw new Error("--writeは、--build・--fromと一緒に使えない");
const run = promisify(execFile);

/** 壊した模型と、落ちるはずの検査の項目。ページの演習で使う */
const BROKEN = { flipped: "面の向き", hole: "閉じた形", scale: "回転と拡大率", origin: "原点", heavy: "三角形の数" };
/** ページには出さず、検査が小さな壊れ方も見つけるかだけを確かめる */
const SUBTLE = { one_face: "面の向き", turned: "回転と拡大率" };

const found = spawnSync(PYTHON, ["-c", "import bpy; print('bpy', bpy.app.version_string)"], { encoding: "utf8" });
const version = /^bpy (\S+)/m.exec(found.stdout ?? "")?.[1];
if (version !== BPY) {
  console.error(`bpy ${BPY}の入ったPythonが見つからない（${PYTHON}: ${version ?? "bpyなし"}）。入れ方はtutorials/blender/README.md`);
  process.exit(1);
}

const work = mkdtempSync(join(tmpdir(), "blender-models-"));

/** 作る模型の名前と、AIの書いたスクリプト。どれも手を加えずに合格する */
const SCRIPTS = {
  lighthouse: join(TUTORIAL, "lighthouse/build.py"),
  ...Object.fromEntries(readdirSync(join(TUTORIAL, "trials")).filter((name) => name.endsWith(".py"))
    .map((name) => [basename(name, ".py"), join(TUTORIAL, "trials", name)])),
};
/** サイトに置く名前と、元の模型の名前。残りのサイトの模型は、lighthouseを壊して作る */
const PLACED = { lighthouse: "lighthouse", "door-changed": "try-4-second" };

/** スクリプトを空のフォルダへ写して動かし、できたGLBをoutに集める */
async function build(out) {
  mkdirSync(out, { recursive: true });
  await Promise.all(Object.entries(SCRIPTS).map(async ([name, script]) => {
    const folder = join(work, name);
    mkdirSync(folder);
    copyFileSync(script, join(folder, "build.py"));
    await run(PYTHON, ["build.py"], { cwd: folder });
    copyFileSync(join(folder, "lighthouse.glb"), join(out, `${name}.glb`));
  }));
}

/** 不合格でも終了コードが1になるだけで、結果は出ている */
async function check(file) {
  const { stdout } = await run(PYTHON, [join(TUTORIAL, "lighthouse/check.py"), "--", file, "--json"]).catch((error) => error);
  const line = /^CHECK (.*)$/m.exec(stdout ?? "")?.[1];
  if (!line) throw new Error(`${basename(file)}の検査が、途中で止まった`);
  return JSON.parse(line);
}

const failures = (rows) => rows.filter((row) => !row.ok).map((row) => row.name).join("・");
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** builtにある模型を検査し、記録と比べる。見つけた問題を返す */
async function compare(built) {
  const broken = join(work, "broken");
  await run(PYTHON, [join(TUTORIAL, "broken/make.py"), "--", join(built, "lighthouse.glb"), broken]);

  const expected = { ...BROKEN, ...SUBTLE };
  const sources = Object.fromEntries([
    ...Object.keys(SCRIPTS).map((name) => [name, join(built, `${name}.glb`)]),
    ...Object.keys(expected).map((name) => [name, join(broken, `${name}.glb`)]),
  ]);
  const rows = Object.fromEntries(await Promise.all(Object.entries(sources).map(async ([name, file]) => [name, await check(file)])));
  const problems = Object.entries(rows)
    .filter(([name]) => failures(rows[name]) !== (expected[name] ?? ""))
    .map(([name]) => `${name}: 落ちた項目が「${failures(rows[name]) || "なし"}」。「${expected[name] ?? "なし"}」のはず`);

  const placed = { ...PLACED, ...Object.fromEntries(Object.keys(BROKEN).map((name) => [name, name])) };
  const record = { bpy: BPY, models: Object.fromEntries(Object.entries(placed).map(([name, from]) => [name, rows[from]])) };
  // 全部の検査が狙いどおりのときだけ、模型と記録を続けて置き換える
  if (write && problems.length === 0) {
    mkdirSync(MODELS, { recursive: true });
    for (const [name, from] of Object.entries(placed)) copyFileSync(sources[from], join(MODELS, `${name}.glb`));
    writeFileSync(RECORD, `${JSON.stringify(record, null, 2)}\n`);
  }
  if (write) return problems;

  // 作り直した模型と、サイトに置いた模型の両方を、記録と比べる
  const saved = JSON.parse(readFileSync(RECORD, "utf8"));
  await Promise.all(Object.keys(placed).map(async (name) => {
    if (!same(record.models[name], saved.models[name])) problems.push(`${name}: 作り直した模型の検査が、記録と違う`);
    if (!same(await check(join(MODELS, `${name}.glb`)), saved.models[name])) problems.push(`${name}: サイトに置いた模型の検査が、記録と違う`);
  }));
  return problems;
}

let problems = [];
try {
  const built = resolve(options.from ?? options.build ?? join(work, "built"));
  if (!options.from) await build(built);
  if (!options.build) problems = await compare(built);
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(options.build ? "模型を作った" : write ? "模型と記録を作り直した" : "作り直した模型もサイトの模型も、記録と同じ結果になった");
