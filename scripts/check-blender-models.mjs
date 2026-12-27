// Blenderで作る灯台の模型を作り直し、検査の結果が、ページに出す記録と同じかを確かめる。
//   pnpm check:blender           記録と比べる
//   pnpm check:blender --write   模型（client/public/models/blender/）と記録を作り直す
//
// bpy（PyPI）の入ったPythonが要る。BLENDER_PYTHONで場所を指す。省くとpython3を使う。
import { execFile, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { promisify } from "node:util";

const ROOT = resolve(import.meta.dirname, "..");
const TUTORIAL = join(ROOT, "tutorials/blender");
const MODELS = join(ROOT, "client/public/models/blender");
const RECORD = join(ROOT, "client/src/features/threejs/modeling/recorded.json");
const BPY = "5.3.1";   // 記録を取ったバージョン。変えるときは--writeで取り直す
const PYTHON = process.env.BLENDER_PYTHON || "python3";
const write = process.argv.includes("--write");
const run = promisify(execFile);

/** 壊した模型と、落ちるはずの検査の項目 */
const BROKEN = { flipped: "面の向き", hole: "閉じた形", scale: "回転と拡大率", origin: "原点", heavy: "三角形の数" };

const found = spawnSync(PYTHON, ["-c", "import bpy; print('bpy', bpy.app.version_string)"], { encoding: "utf8" });
const version = /^bpy (\S+)/m.exec(found.stdout ?? "")?.[1];
if (version !== BPY) {
  console.error(`bpy ${BPY}の入ったPythonが見つからない（${PYTHON}: ${version ?? "bpyなし"}）。入れ方はtutorials/blender/README.md`);
  process.exit(1);
}

const work = mkdtempSync(join(tmpdir(), "blender-models-"));

/** スクリプトを空のフォルダへ写して動かし、できたGLBの場所を返す */
async function build(script, name) {
  const folder = join(work, name);
  mkdirSync(folder);
  copyFileSync(script, join(folder, "build.py"));
  await run(PYTHON, ["build.py"], { cwd: folder });
  return join(folder, "lighthouse.glb");
}

/** 不合格でも終了コードが1になるだけで、結果は出ている */
async function check(file) {
  const { stdout } = await run(PYTHON, [join(TUTORIAL, "lighthouse/check.py"), "--", file, "--json"]).catch((error) => error);
  const line = /^CHECK (.*)$/m.exec(stdout ?? "")?.[1];
  if (!line) throw new Error(`${basename(file)}の検査が、途中で止まった`);
  return JSON.parse(line);
}

const problems = [];
const failures = (rows) => rows.filter((row) => !row.ok).map((row) => row.name).join("・");

try {
  // AIが書いたスクリプトは、どれも手を加えずに合格する
  const trials = readdirSync(join(TUTORIAL, "trials")).filter((name) => name.endsWith(".py"));
  const [good, ...others] = await Promise.all([
    build(join(TUTORIAL, "lighthouse/build.py"), "build"),
    ...trials.map((name) => build(join(TUTORIAL, "trials", name), name)),
  ]);
  await Promise.all(others.map(async (file, index) => {
    const failed = failures(await check(file));
    if (failed) problems.push(`trials/${trials[index]}: 不合格（${failed}）`);
  }));

  const broken = join(work, "broken");
  await run(PYTHON, [join(TUTORIAL, "broken/make.py"), "--", good, broken]);
  const files = {
    lighthouse: good,
    "door-changed": others[trials.indexOf("try-4-second.py")],
    ...Object.fromEntries(Object.keys(BROKEN).map((name) => [name, join(broken, `${name}.glb`)])),
  };
  const record = { bpy: BPY, models: {} };
  await Promise.all(Object.entries(files).map(async ([name, file]) => { files[name] = { file, rows: await check(file) }; }));
  for (const [name, { file, rows }] of Object.entries(files)) {
    record.models[name] = rows;
    const failed = failures(rows);
    if (failed !== (BROKEN[name] ?? "")) problems.push(`${name}: 落ちた項目が「${failed || "なし"}」。「${BROKEN[name] ?? "なし"}」のはず`);
    if (write) {
      mkdirSync(MODELS, { recursive: true });
      copyFileSync(file, join(MODELS, `${name}.glb`));
    }
  }
  if (write && problems.length === 0) writeFileSync(RECORD, `${JSON.stringify(record, null, 2)}\n`);
  const saved = JSON.parse(readFileSync(RECORD, "utf8"));
  // 作り直した模型と、サイトに置いた模型の両方を、記録と比べる
  await Promise.all(Object.keys(files).map(async (name) => {
    const placed = await check(join(MODELS, `${name}.glb`));
    if (JSON.stringify(record.models[name]) !== JSON.stringify(saved.models[name])) problems.push(`${name}: 作り直した模型の検査が、記録と違う`);
    if (JSON.stringify(placed) !== JSON.stringify(saved.models[name])) problems.push(`${name}: サイトに置いた模型の検査が、記録と違う`);
  }));
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(write ? "模型と記録を作り直した" : "作り直した模型もサイトの模型も、記録と同じ結果になった");
