// 書き出したMarkdownから、選んだ分野だけのAgent Skill（SKILL.mdとreferences/*.md）を作る。
// 使い方: `pnpm build:client`のあとに
//   pnpm build:skill --name dev-album-react-ux --manual react,ux-design
//   pnpm build:skill --name design-system --path /react/architecture/design-system --path /ux-design/ui-design
// 仕様: specs/content-export.md
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  defaultSkillDescription,
  isValidSkillName,
  markdownFileOf,
  renderSkillMd,
  selectPages,
} from "../client/src/export/catalog";

const root = resolve(import.meta.dirname, "..");
const sourceDir = join(root, "dist/public");

const USAGE = `使い方: pnpm build:skill --name <名前> [--manual <分野>]... [--section <セクション>]... [--path <パスの先頭>]...
  --name         Skillの名前（小文字の英数字とハイフン、64文字まで）
  --manual       分野（manualId）。カンマ区切りか、繰り返して複数を指定できる
  --section      セクション（sectionId）
  --path         パスの前方一致（例: /react/architecture）
  --description  SKILL.mdのdescription（省略すると、選んだ分野から作る）
  --out          出力先のフォルダ（既定: dist/skills）。この下に<名前>/を作る`;

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

/** `--manual react,ux-design`と`--manual react --manual ux-design`のどちらも受ける */
function listOf(values: string[] | undefined): string[] {
  return (values ?? []).flatMap((value) => value.split(",")).map((value) => value.trim()).filter(Boolean);
}

const { values } = parseArgs({
  options: {
    name: { type: "string" },
    manual: { type: "string", multiple: true },
    section: { type: "string", multiple: true },
    path: { type: "string", multiple: true },
    description: { type: "string" },
    out: { type: "string" },
    help: { type: "boolean", short: "h" },
  },
});

if (values.help) {
  console.log(USAGE);
  process.exit(0);
}
const name = values.name;
if (!name || !isValidSkillName(name)) fail(`--nameは小文字の英数字とハイフンで指定する\n\n${USAGE}`);

const selection = {
  manuals: listOf(values.manual),
  sections: listOf(values.section),
  paths: listOf(values.path),
};
if (selection.manuals.length + selection.sections.length + selection.paths.length === 0) {
  fail(`--manual・--section・--pathのどれかで、入れるページを指定する\n\n${USAGE}`);
}

let target;
try {
  target = selectPages(selection);
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}

const description = values.description ?? defaultSkillDescription(target);
// Agent Skillsのdescriptionは1024文字まで
if (description.length > 1024) fail(`descriptionが長い（${description.length}文字）。1024文字までにする`);

const sources = target.map((page) => {
  const file = join(sourceDir, markdownFileOf(page.path));
  if (!existsSync(file)) fail(`${file}が無い。先に「pnpm build:client」を実行する`);
  return { page, content: readFileSync(file, "utf8") };
});

const skillDir = join(resolve(values.out ?? join(root, "dist/skills")), name);
// 前回より狭い条件で作り直したとき、外れたページが残らないようにフォルダを作り直す。
// 消すのは、このスクリプトが作ったと分かるフォルダ（SKILL.mdがある）だけにする
if (existsSync(skillDir) && readdirSync(skillDir).length > 0) {
  if (!existsSync(join(skillDir, "SKILL.md"))) {
    fail(`${skillDir}にSkill以外のファイルがある。別の--outか--nameを指定する`);
  }
  rmSync(skillDir, { recursive: true });
}

const write = (file: string, content: string) => {
  const path = join(skillDir, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
};
write("SKILL.md", renderSkillMd({ name, description }, target));
for (const { page, content } of sources) write(`references/${markdownFileOf(page.path)}`, content);

console.log(`[build-skill] ${target.length}ページぶんのSkillを作った: ${skillDir}`);
