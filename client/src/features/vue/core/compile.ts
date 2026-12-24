import { transform } from "sucrase";
import { noteMark } from "@/lib/challenge-check";
import { addAutoImports, NUXT_MODULE } from "./auto-import";
import { explain, lineOfOpenQuote } from "./explain";
import nuxtMock from "./nuxt-mock.js?raw";
import { decodeLineMap, originalLine } from "./source-map";
import type {
  CompiledApp,
  CompileResult,
  LineMap,
  Problem,
  VueFile,
} from "./types";

// @vue/compiler-sfcのうち、使うところだけの型。配布物は/vendor/から読むので、パッケージは入れていない
interface SfcBlock {
  content: string;
  /** 中身の始まり。行は、ファイルの先頭から1で数える */
  loc: { start: { line: number } };
  attrs: Record<string, string | true>;
  lang?: string;
}
interface SfcStyle extends SfcBlock {
  scoped?: boolean;
  module?: string | boolean;
}
interface SfcDescriptor {
  template: SfcBlock | null;
  script: SfcBlock | null;
  scriptSetup: SfcBlock | null;
  styles: SfcStyle[];
}
interface SfcScript {
  content: string;
  map?: { mappings: string };
  bindings?: Record<string, unknown>;
}
export interface SfcCompiler {
  parse(
    source: string,
    options: { filename: string; ignoreEmpty?: boolean },
  ): { descriptor: SfcDescriptor; errors: unknown[] };
  compileScript(
    descriptor: SfcDescriptor,
    options: {
      id: string;
      inlineTemplate: boolean;
      genDefaultAs: string;
    },
  ): SfcScript;
  compileTemplate(options: {
    source: string;
    filename: string;
    id: string;
    scoped: boolean;
    compilerOptions: { bindingMetadata?: Record<string, unknown> };
  }): { code: string; errors: unknown[] };
  compileStyle(options: {
    source: string;
    filename: string;
    id: string;
    scoped: boolean;
  }): { code: string; errors: CssError[] };
}

/** 枠の中で使えるパッケージ */
export const PACKAGES = ["vue", "vue-router", "pinia"] as const;

const COMPONENT = "__sfc__";

/** ファイル名から、scopedの目印に使う短い文字列を作る。同じ名前なら、いつも同じ値になる */
export function scopeIdOf(name: string): string {
  let hash = 5381;
  for (const char of name) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  return hash.toString(16).padStart(8, "0").slice(0, 8);
}

const baseName = (path: string) => path.split("/").pop() ?? path;

/** importの行き先に当てはまるファイル。`./components/UserCard.vue`も、名前の部分だけで探す */
export function findFile(
  files: readonly VueFile[],
  specifier: string,
): VueFile | undefined {
  const target = baseName(specifier).replace(/\.ts$/, "");
  return files.find(
    (file) => baseName(file.name).replace(/\.ts$/, "") === target,
  );
}

const IMPORT =
  /^[ \t]*(?:import\s+['"]|(?:import|export|\})[^'"\n]*?\sfrom\s+['"])([^'"\n]+)['"]/;

/** 枠の中に無いファイルやパッケージのimportを、動かす前に見つける */
function missingImport(
  file: VueFile,
  files: readonly VueFile[],
): Problem | null {
  const lines = file.code.split("\n");
  for (const [index, line] of lines.entries()) {
    const specifier = line.match(IMPORT)?.[1];
    if (!specifier || (PACKAGES as readonly string[]).includes(specifier)) {
      continue;
    }
    const local = /^(\.{1,2}|@|~)\//.test(specifier);
    if (local && findFile(files, specifier)) continue;
    return {
      ...explain(
        local
          ? `Cannot find module '${specifier}'`
          : `Cannot find package '${specifier}'`,
        "compile",
      ),
      file: file.name,
      line: index + 1,
    };
  }
  return null;
}

/** エラーに付いてくるコードの抜き書き（`3  |  const a = 1`の下に`^`が並ぶ）から、行番号を読む */
export function lineFromCodeFrame(message: string): number | undefined {
  let line: number | undefined;
  let length = 0;
  let marked: number | undefined;
  for (const row of message.split("\n")) {
    const mark = row.match(/^(\s*\|\s*)(\^+)/);
    if (mark) {
      const [, before, carets] = mark;
      if (marked === undefined) {
        if (before.length < length) return line;
        // 印が行の終わりから始まる。次の行まで続いていれば、間違いは次の行にある
        marked = line;
      } else if (carets.length > 1) {
        return line;
      }
    }
    const numbered = row.match(/^(\d+)\s*\|/);
    if (numbered) {
      line = Number(numbered[1]);
      length = row.trimEnd().length;
    }
  }
  return marked;
}

interface LocatedError {
  message?: string;
  loc?: { line?: number; start?: { line?: number } };
}

/** offsetは、ファイルの一部だけを変換したときに足す行数 */
function compileProblem(error: unknown, file: VueFile, offset = 0): Problem {
  const { message = String(error), loc } = (error ?? {}) as LocatedError;
  const found = loc?.start?.line ?? loc?.line;
  const line =
    (/Unexpected EOF in tag/.test(message) && lineOfOpenQuote(file.code)) ||
    (lineFromCodeFrame(message) ?? (found && found + offset));
  // 抜き書きは編集欄で見られるので、最初の1行だけを残す
  const summary = message
    .split("\n")[0]
    .replace(/^\[@?vue\/compiler-sfc\]\s*/, "")
    .replace(/\s*\(\d+:\d+\)$/, "");
  return { ...explain(summary, "compile"), file: file.name, line };
}

/** postcssのエラー。lineは、styleの中身の先頭から数えてある */
interface CssError {
  message: string;
  reason?: string;
  line?: number;
}

function styleProblem(error: CssError, file: VueFile, style: SfcBlock) {
  const { message, reason = message, line } = error;
  const start = style.loc.start.line;
  if (line) {
    const problem = explain(reason, "compile");
    return { ...problem, file: file.name, line: start + line - 1 };
  }
  // セレクタを読み取れないときは、場所が付いてこない。コメントのつもりの//か、名前の無い{を探す
  const index = style.content
    .split("\n")
    .findIndex((row) => /^\s*(?:\/\/|\{)/.test(row));
  return {
    ...explain(`CSS selector: ${reason}`, "compile"),
    file: file.name,
    line: index < 0 ? undefined : start + index,
  };
}

/** 型の注釈を外し、importとexportを`require`と`exports`に直す。行はずれない */
function toCommonJs(code: string): string {
  // import.metaはモジュールの中でしか使えないので、Viteが埋め込む値に置き換える
  const source = code.replace(
    /\bimport\.meta\.env\b/g,
    '({ BASE_URL: "/", DEV: true, PROD: false })',
  );
  return transform(source, {
    transforms: ["typescript", "imports"],
    production: true,
  }).code;
}

/**
 * `<style module>`のクラス名を、ほかと重ならない名前に変える。
 * ブラウザ用のcompiler-sfcはmoduleに対応していないので、クラス名の置き換えだけを自分で行う。
 */
export function renameModuleClasses(
  css: string,
  id: string,
): { css: string; names: Record<string, string> } {
  const names: Record<string, string> = {};
  // 宣言（{}の中）の0.5emなどを、クラス名と取り違えない
  const renamed = css.replace(/([^{}]+)(?=\{)/g, (selector) =>
    selector.replace(/\.(-?[A-Za-z_][\w-]*)/g, (_, name: string) => {
      names[name] = `_${name}_${id.slice(0, 5)}`;
      return `.${names[name]}`;
    }),
  );
  return { css: renamed, names };
}

interface CompiledFile {
  code: string;
  css: string[];
  lineMap: LineMap;
}

class CompileFailure extends Error {
  constructor(readonly problem: Problem) {
    super(problem.message);
  }
}

function compileSfc(compiler: SfcCompiler, file: VueFile): CompiledFile {
  const fail = (error: unknown, offset?: number): never => {
    throw new CompileFailure(compileProblem(error, file, offset));
  };
  const { descriptor, errors } = compiler.parse(file.code, {
    filename: file.name,
    ignoreEmpty: false,
  });
  if (errors.length > 0) fail(errors[0]);

  const id = scopeIdOf(file.name);
  const scoped = descriptor.styles.some((style) => style.scoped);
  const parts: string[] = [];
  let lineMap: LineMap = [];
  let bindings: Record<string, unknown> | undefined;

  if (descriptor.script || descriptor.scriptSetup) {
    try {
      const script = compiler.compileScript(descriptor, {
        id,
        inlineTemplate: true,
        genDefaultAs: COMPONENT,
      });
      parts.push(script.content);
      bindings = script.bindings;
      if (script.map) lineMap = decodeLineMap(script.map.mappings);
    } catch (error) {
      fail(error);
    }
  } else {
    parts.push(`const ${COMPONENT} = {};`);
  }

  // <script setup>が無いとき（Options APIや、templateだけのファイル）は、templateを別に変換する
  if (descriptor.template && !descriptor.scriptSetup) {
    const template = compiler.compileTemplate({
      source: descriptor.template.content,
      filename: file.name,
      id,
      scoped,
      compilerOptions: { bindingMetadata: bindings },
    });
    if (template.errors.length > 0) {
      fail(template.errors[0], descriptor.template.loc.start.line - 1);
    }
    parts.push(
      template.code.replace("export function render", "function render"),
      `${COMPONENT}.render = render;`,
    );
  }

  const css: string[] = [];
  const modules: Record<string, Record<string, string>> = {};
  for (const style of descriptor.styles) {
    const result = compiler.compileStyle({
      source: style.content,
      filename: file.name,
      id: `data-v-${id}`,
      scoped: Boolean(style.scoped),
    });
    if (result.errors.length > 0) {
      throw new CompileFailure(styleProblem(result.errors[0], file, style));
    }
    if (!style.module) {
      css.push(result.code);
      continue;
    }
    const renamed = renameModuleClasses(result.code, id);
    modules[style.module === true ? "$style" : style.module] = renamed.names;
    css.push(renamed.css);
  }
  if (Object.keys(modules).length > 0) {
    parts.push(`${COMPONENT}.__cssModules = ${JSON.stringify(modules)};`);
  }
  if (scoped) parts.push(`${COMPONENT}.__scopeId = "data-v-${id}";`);
  parts.push(
    `${COMPONENT}.__file = ${JSON.stringify(file.name)};`,
    `export default ${COMPONENT};`,
  );

  return { code: toCommonJs(parts.join("\n")), css, lineMap };
}

function compileTs(file: VueFile): CompiledFile {
  try {
    return {
      code: toCommonJs(file.code),
      css: [],
      lineMap: file.code.split("\n").map((_, index) => index + 1),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // Sucraseは「Unexpected token (3:5)」の形で場所を知らせる
    const line = message.match(/\((\d+):\d+\)/)?.[1];
    throw new CompileFailure({
      ...explain(message.replace(/\s*\(\d+:\d+\)$/, ""), "compile"),
      file: file.name,
      line: line ? Number(line) : undefined,
    });
  }
}

/** 書かれたファイルをまとめて、枠の中で動かせる形に変換する。nuxtを付けると、自動importとNuxtの関数のまねを足す */
export function compileApp(
  files: readonly VueFile[],
  compiler: SfcCompiler,
  { nuxt = false }: { nuxt?: boolean } = {},
): CompileResult {
  const app: CompiledApp = { modules: [], css: [], lineMaps: {} };
  if (nuxt) app.modules.push({ name: NUXT_MODULE, code: nuxtMock });
  try {
    for (const file of files) {
      const missing = missingImport(file, files);
      if (missing) return { ok: false, problem: missing };
      const source = nuxt ? addAutoImports(file, files) : file;
      const compiled = file.name.endsWith(".vue")
        ? compileSfc(compiler, source)
        : compileTs(source);
      app.modules.push({ name: file.name, code: compiled.code });
      app.css.push(...compiled.css);
      app.lineMaps[file.name] = compiled.lineMap;
    }
  } catch (error) {
    if (error instanceof CompileFailure) {
      return { ok: false, problem: error.problem };
    }
    // 変換後のコードがJavaScriptとして読めないなど、上で扱っていない失敗
    return {
      ok: false,
      problem: compileProblem(error, files[0] ?? { name: "App.vue", code: "" }),
    };
  }
  return { ok: true, app };
}

/** 枠から届いた間違いの場所を、書いたファイルの行に直す */
export function locate(
  app: CompiledApp,
  file: string | undefined,
  generatedLine: number | undefined,
): { file?: string; line?: number } {
  if (!file || !(file in app.lineMaps)) return {};
  return { file, line: originalLine(app.lineMaps[file], generatedLine) };
}

/** 空欄（___）が残っているか。元の行を説明にして控えに残した物は数えない */
export function hasBlank(files: readonly VueFile[]): boolean {
  return files.some((file) =>
    file.code
      .split("\n")
      .some((row) => /(^|\W)___(\W|$)/.test(row) && !noteMark(row)),
  );
}

/** ルーターを作っているコードか */
export function usesRouter(files: readonly VueFile[]): boolean {
  return files.some((file) => file.code.includes("createRouter("));
}
