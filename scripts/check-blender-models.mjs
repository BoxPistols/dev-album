// Blenderで作る模型（灯台とクレーン）を作り直し、検査の結果が、ページに出す記録と同じかを確かめる。
//   pnpm check:blender           記録と比べる
//   pnpm check:blender --write   模型（client/public/models/blender/）と記録を作り直す
//   --build <フォルダ>  AIの書いたスクリプトで模型を作るところまで。CIで、検査とは別のジョブにするため
//   --from <フォルダ>   --buildで作った模型を受け取り、検査する。AIの書いたスクリプトは動かさない
//
// bpy（PyPI）の入ったPythonが要る。BLENDER_PYTHONで場所を指す。省くとpython3を使う。
import { execFile, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { parseArgs, promisify } from "node:util";

const ROOT = resolve(import.meta.dirname, "..");
const TUTORIAL = join(ROOT, "tutorials/blender");
const MODELS = join(ROOT, "client/public/models/blender");
const FEATURES = join(ROOT, "client/src/features/threejs/modeling");
const BPY = "5.3.1";   // 記録を取ったバージョン。変えるときは--writeで取り直す
const PYTHON = process.env.BLENDER_PYTHON || "python3";
const { values: options } = parseArgs({ options: { write: { type: "boolean" }, build: { type: "string" }, from: { type: "string" } } });
const write = options.write ?? false;
if (write && (options.build || options.from)) throw new Error("--writeは、--build・--fromと一緒に使えない");
const run = promisify(execFile);

const scriptsIn = (folder) => Object.fromEntries(readdirSync(join(TUTORIAL, folder)).filter((name) => name.endsWith(".py"))
  .map((name) => [basename(name, ".py"), join(TUTORIAL, folder, name)]));

/**
 * 題材ごとの設定。項目の名前は「・」でつなぎ、空は全項目に合格することを表す。
 * - scripts: 作る模型の名前と、AIの書いたスクリプト。mainを壊して、brokenとsubtleを作る
 * - flawed: AIの書いたままで落ちる模型と、落ちる項目。書いていなければ、全項目に合格する
 * - broken: 壊した模型と、落ちるはずの項目。ページの演習で使う
 * - subtle: ページには出さず、検査が小さな壊れ方も見つけるかと、正しい形を不合格にしないかを確かめる
 * - placed: サイトに置く名前と、元の模型の名前（壊した模型のほかに置く物）
 */
const SUBJECTS = [
  {
    main: "lighthouse", check: "lighthouse/check.py", breaker: "broken/make.py",
    models: MODELS, record: join(FEATURES, "recorded.json"),
    scripts: { lighthouse: join(TUTORIAL, "lighthouse/build.py"), ...scriptsIn("trials") },
    flawed: {},
    broken: { flipped: "面の向き", hole: "閉じた形", scale: "回転と拡大率", origin: "原点", heavy: "三角形の数" },
    subtle: { one_face: "面の向き", turned: "回転と拡大率" },
    placed: { lighthouse: "lighthouse", "door-changed": "try-4-second" },
  },
  {
    main: "crane", check: "crane/check.py", breaker: "crane/broken.py",
    models: join(MODELS, "crane"), record: join(FEATURES, "crane/recorded.json"),
    scripts: { crane: join(TUTORIAL, "crane/build.py"), ...scriptsIn("crane/trials") },
    flawed: { "try-4": "浮いた形" },
    broken: {
      pivot: "原点・つながり・めり込み", orphan: "親子・めり込み", visor: "めり込み",
      rope: "原点・つながり・めり込み", stretch: "親子・つながり・めり込み",
    },
    subtle: { spin: "部品の名前", crossed: "" },
    placed: { crane: "crane", floating: "try-4" },
  },
];

const found = spawnSync(PYTHON, ["-c", "import bpy; print('bpy', bpy.app.version_string)"], { encoding: "utf8" });
const version = /^bpy (\S+)/m.exec(found.stdout ?? "")?.[1];
if (version !== BPY) {
  console.error(`bpy ${BPY}の入ったPythonが見つからない（${PYTHON}: ${version ?? "bpyなし"}）。入れ方はtutorials/blender/README.md`);
  process.exit(1);
}

const work = mkdtempSync(join(tmpdir(), "blender-models-"));

/** 重い処理を、CPUの数だけ並べて動かす */
async function each(items, work) {
  const queue = [...items];
  await Promise.all(Array.from({ length: availableParallelism() }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item);
  }));
}

/** スクリプトを空のフォルダへ写して動かし、できたGLBをoutに集める */
async function build({ main, scripts }, out) {
  mkdirSync(join(out, main), { recursive: true });
  await each(Object.entries(scripts), async ([name, script]) => {
    const folder = join(work, main, name);
    mkdirSync(folder, { recursive: true });
    copyFileSync(script, join(folder, "build.py"));
    await run(PYTHON, ["build.py"], { cwd: folder });
    copyFileSync(join(folder, `${main}.glb`), join(out, main, `${name}.glb`));
  });
}

/** 名前とファイルの組を検査し、名前と結果の組で返す。不合格でも終了コードが1になるだけで、結果は出ている */
async function check(subject, files) {
  const rows = {};
  await each(Object.entries(files), async ([name, file]) => {
    const { stdout } = await run(PYTHON, [join(TUTORIAL, subject.check), "--", file, "--json"]).catch((error) => error);
    const line = /^CHECK (.*)$/m.exec(stdout ?? "")?.[1];
    if (!line) throw new Error(`${name}の検査が、途中で止まった`);
    rows[name] = JSON.parse(line);
  });
  return rows;
}

const failures = (rows) => rows.filter((row) => !row.ok).map((row) => row.name).join("・");
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** builtにある模型を検査する。見つけた問題と、サイトに置く物を返す */
async function inspect(subject, built) {
  const { main, scripts, flawed, broken, subtle } = subject;
  const folder = join(work, `${main}-broken`);
  await run(PYTHON, [join(TUTORIAL, subject.breaker), "--", join(built, main, `${main}.glb`), folder]);

  const expected = { ...flawed, ...broken, ...subtle };
  const files = {
    ...Object.fromEntries(Object.keys(scripts).map((name) => [name, join(built, main, `${name}.glb`)])),
    ...Object.fromEntries(Object.keys({ ...broken, ...subtle }).map((name) => [name, join(folder, `${name}.glb`)])),
  };
  const rows = await check(subject, files);
  const problems = Object.keys(files)
    .filter((name) => failures(rows[name]) !== (expected[name] ?? ""))
    .map((name) => `${main}/${name}: 落ちた項目が「${failures(rows[name]) || "なし"}」。「${expected[name] || "なし"}」のはず`);

  const placed = { ...subject.placed, ...Object.fromEntries(Object.keys(broken).map((name) => [name, name])) };
  const record = { bpy: BPY, models: Object.fromEntries(Object.entries(placed).map(([name, from]) => [name, rows[from]])) };
  return { subject, problems, record, sources: Object.fromEntries(Object.entries(placed).map(([name, from]) => [name, files[from]])) };
}

/** サイトの模型と記録を置き換える */
function replace({ subject, record, sources }) {
  mkdirSync(subject.models, { recursive: true });
  for (const [name, file] of Object.entries(sources)) copyFileSync(file, join(subject.models, `${name}.glb`));
  writeFileSync(subject.record, `${JSON.stringify(record, null, 2)}\n`);
}

/** 作り直した模型と、サイトに置いた模型の両方を、記録と比べる */
async function compare({ subject, record, sources }) {
  const saved = JSON.parse(readFileSync(subject.record, "utf8"));
  const names = Object.keys(sources);
  const placed = await check(subject, Object.fromEntries(names.map((name) => [name, join(subject.models, `${name}.glb`)])));
  return names.flatMap((name) => [
    same(record.models[name], saved.models[name]) ? [] : `${subject.main}/${name}: 作り直した模型の検査が、記録と違う`,
    same(placed[name], saved.models[name]) ? [] : `${subject.main}/${name}: サイトに置いた模型の検査が、記録と違う`,
  ].flat());
}

const problems = [];
try {
  const built = resolve(options.from ?? options.build ?? join(work, "built"));
  if (!options.from) for (const subject of SUBJECTS) await build(subject, built);
  if (!options.build) {
    const results = [];
    for (const subject of SUBJECTS) results.push(await inspect(subject, built));
    problems.push(...results.flatMap((result) => result.problems));
    // 全部の検査が狙いどおりのときだけ、模型と記録を続けて置き換える
    if (write && problems.length === 0) results.forEach(replace);
    if (!write) for (const result of results) problems.push(...await compare(result));
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(options.build ? "模型を作った" : write ? "模型と記録を作り直した" : "作り直した模型もサイトの模型も、記録と同じ結果になった");
