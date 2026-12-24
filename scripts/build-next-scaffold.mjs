/**
 * create-next-appで、質問の答えのすべての組み合わせのプロジェクトを作り、
 * どのファイルが、どの答えで変わるかをclient/src/features/nextjs/setup/scaffold.jsonに書き出す。
 *
 * 使い方: node scripts/build-next-scaffold.mjs [バージョン]
 * バージョンを省くと、いまのscaffold.jsonと同じものを使う。配布物はnpmから一時フォルダに取り、終わったら消す。
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

const OUT = new URL("../client/src/features/nextjs/setup/scaffold.json", import.meta.url).pathname;
const version = process.argv[2] ?? JSON.parse(readFileSync(OUT, "utf8")).version;

/** 質問と、答えごとの指定。並びは、対話で聞かれる順 */
const QUESTIONS = {
  typescript: { yes: "--ts", no: "--js" },
  linter: { eslint: "--eslint", biome: "--biome", none: "--no-linter" },
  compiler: { yes: "--react-compiler", no: "--no-react-compiler" },
  tailwind: { yes: "--tailwind", no: "--no-tailwind" },
  src: { yes: "--src-dir", no: "--no-src-dir" },
  cache: { yes: "--cache-components", no: "--no-cache-components" },
  agents: { yes: "--agents-md", no: "--no-agents-md" },
};
/** 画面では聞かない物。インストールとGitの準備は、できるファイルに関わらないので省く */
const FIXED = ["--app", "--import-alias", "@/*", "--no-agent-feedback", "--use-npm", "--skip-install", "--disable-git"];
const PICTURE = /\.(ico|svg)$/;

const ids = Object.keys(QUESTIONS);
const combine = ([id, ...rest]) =>
  id ? Object.keys(QUESTIONS[id]).flatMap((value) => combine(rest).map((others) => ({ [id]: value, ...others }))) : [{}];
const combinations = combine(ids);
const keyOf = (answers, by) => by.map((id) => answers[id]).join(" ");

const work = mkdtempSync(join(tmpdir(), "next-scaffold-"));
try {
  execFileSync("npm", ["pack", `create-next-app@${version}`, "--silent"], { cwd: work });
  execFileSync("tar", ["xzf", readdirSync(work).find((name) => name.endsWith(".tgz"))], { cwd: work });
  const cli = join(work, "package/dist/index.js");

  const made = combinations.map((answers) => {
    const flags = ids.map((id) => QUESTIONS[id][answers[id]]);
    execFileSync("node", [cli, "my-app", ...flags, ...FIXED], {
      cwd: work,
      env: { ...process.env, CI: "1", NEXT_TELEMETRY_DISABLED: "1", XDG_CONFIG_HOME: join(work, "config") },
      stdio: "pipe",
    });
    const root = join(work, "my-app");
    const files = Object.fromEntries(
      readdirSync(root, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => {
          const path = join(entry.parentPath, entry.name);
          // 絵は、置き場所だけを残す
          return [relative(root, path), PICTURE.test(entry.name) ? "" : readFileSync(path, "utf8")];
        }),
    );
    rmSync(root, { recursive: true });
    return { answers, files };
  });

  const contents = [];
  const indexOf = (text) => {
    if (!contents.includes(text)) contents.push(text);
    return contents.indexOf(text);
  };
  const whole = new Map(made.map(({ answers, files }) => [keyOf(answers, ids), files]));
  const paths = [...new Set(made.flatMap(({ files }) => Object.keys(files)))].sort();
  const files = paths.map((path) => {
    // 1つの答えだけを変えたときに、中身か有無が変わる質問を集める
    const by = ids.filter((id) =>
      made.some(({ answers, files }) =>
        Object.keys(QUESTIONS[id]).some((value) => whole.get(keyOf({ ...answers, [id]: value }, ids))[path] !== files[path]),
      ),
    );
    const variants = Object.fromEntries(
      made
        .filter(({ files }) => path in files)
        .map(({ answers, files }) => [keyOf(answers, by), indexOf(files[path])]),
    );
    return { path, by, variants };
  });

  writeFileSync(OUT, `${JSON.stringify({ version, files, contents })}\n`);
  process.stdout.write(
    `create-next-app ${version}: ${combinations.length}通り、ファイル${files.length}種類、中身${contents.length}種類${existsSync(OUT) ? "" : "（書き出し失敗）"}\n`,
  );
} finally {
  rmSync(work, { recursive: true, force: true });
}
