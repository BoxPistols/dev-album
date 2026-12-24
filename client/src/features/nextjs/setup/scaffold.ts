/** create-next-appの答えから、できるファイルを求める。もとの記録はscripts/build-next-scaffold.mjsが作る */

export type QuestionId = "typescript" | "linter" | "compiler" | "tailwind" | "src" | "cache" | "agents";

export type Answers = Record<QuestionId, string>;

export interface Question {
  id: QuestionId;
  /** 画面での呼び名 */
  label: string;
  /** 本物が出す文 */
  asked: string;
  options: readonly { value: string; label: string; flag: string }[];
}

const yesNo = (yes: string, no: string): Question["options"] => [
  { value: "yes", label: "Yes", flag: yes },
  { value: "no", label: "No", flag: no },
];

/** 対話で聞かれる順 */
export const QUESTIONS: readonly Question[] = [
  {
    id: "typescript",
    label: "TypeScriptで書く",
    asked: "Would you like to use TypeScript?",
    options: yesNo("--ts", "--js"),
  },
  {
    id: "linter",
    label: "書き方を検査する道具",
    asked: "Which linter would you like to use?",
    options: [
      { value: "eslint", label: "ESLint", flag: "--eslint" },
      { value: "biome", label: "Biome", flag: "--biome" },
      { value: "none", label: "None", flag: "--no-linter" },
    ],
  },
  {
    id: "compiler",
    label: "React Compilerを使う",
    asked: "Would you like to use React Compiler?",
    options: yesNo("--react-compiler", "--no-react-compiler"),
  },
  {
    id: "tailwind",
    label: "Tailwind CSSを使う",
    asked: "Would you like to use Tailwind CSS?",
    options: yesNo("--tailwind", "--no-tailwind"),
  },
  {
    id: "src",
    label: "src/の中に入れる",
    asked: "Would you like your code inside a `src/` directory?",
    options: yesNo("--src-dir", "--no-src-dir"),
  },
  {
    id: "cache",
    label: "Cache Componentsを使う",
    asked: "Would you like to use Cache Components?",
    options: yesNo("--cache-components", "--no-cache-components"),
  },
  {
    id: "agents",
    label: "AGENTS.mdを入れる",
    asked: "Would you like to include AGENTS.md to guide coding agents to write up-to-date Next.js code?",
    options: yesNo("--agents-md", "--no-agents-md"),
  },
];

/** 「Yes, use recommended defaults」を選んだときの答え。本物は、ここで聞かないAgent feedbackもYesにする */
export const DEFAULTS: Answers = {
  typescript: "yes",
  linter: "eslint",
  compiler: "no",
  tailwind: "yes",
  src: "no",
  cache: "yes",
  agents: "yes",
};

export interface Scaffold {
  version: string;
  files: { path: string; by: string[]; variants: Record<string, number | undefined> }[];
  contents: string[];
}

/** その答えでできるファイルと中身。絵は、中身を空にしてある */
export function filesFor(answers: Answers, { files, contents }: Scaffold): Record<string, string> {
  const given: Record<string, string> = answers;
  return Object.fromEntries(
    files.flatMap(({ path, by, variants }) => {
      const index = variants[by.map((id) => given[id]).join(" ")];
      return index === undefined ? [] : [[path, contents[index]]];
    }),
  );
}

/** 質問に答える代わりに、同じ答えを1行で渡す書き方 */
export const commandFor = (answers: Answers): string =>
  [
    "npx create-next-app@latest my-app",
    ...QUESTIONS.map(({ id, options }) => options.find(({ value }) => value === answers[id])?.flag ?? ""),
  ].join(" ");

export interface Change {
  added: string[];
  removed: string[];
  rewritten: string[];
}

export function changeBetween(before: Record<string, string>, after: Record<string, string>): Change {
  return {
    added: Object.keys(after).filter((path) => !(path in before)),
    removed: Object.keys(before).filter((path) => !(path in after)),
    rewritten: Object.keys(after).filter((path) => path in before && before[path] !== after[path]),
  };
}

const list = (paths: readonly string[]): string => (paths.length > 1 ? `${paths[0]}など${paths.length}個` : paths.join(""));

/** 答えを変えて起きたことの1文 */
export function describeChange({ added, removed, rewritten }: Change): string {
  const parts = [
    added.length > 0 && `${list(added)}が増えました`,
    removed.length > 0 && `${list(removed)}がなくなりました`,
    rewritten.length > 0 && `${list(rewritten)}の中身が変わりました`,
  ].filter((part) => part !== false);
  return parts.length > 0 ? `${parts.join("。")}。` : "できるファイルは変わりません。";
}

/** 答えを変えて開いていたファイルが消えたとき、代わりに開くファイル。拡張子とsrc/の違いは、同じ役割とみなす */
export function stillOpen(path: string, files: Record<string, string>): string {
  if (path in files) return path;
  const role = (name: string) =>
    name
      .replace(/^src\//, "")
      .replace(/^(next\.config)\.\w+$/, "$1")
      .replace(/\.(tsx|js)$/, "");
  const paths = Object.keys(files);
  return paths.find((name) => role(name) === role(path)) ?? paths.find((name) => role(name) === "app/page") ?? paths[0];
}
