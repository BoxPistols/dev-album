import type { VueFile } from "./types";

// Nuxtの自動importのまね。書かれた名前を見て、足りないimportを先頭の行に足す。
// 本物はunimportがビルドの途中で同じことをする。対象はこのマニュアルで使う名前だけに絞っている。

const VUE_NAMES = [
  "ref",
  "reactive",
  "computed",
  "watch",
  "watchEffect",
  "onMounted",
  "onUnmounted",
  "nextTick",
  "readonly",
  "toRefs",
  "provide",
  "inject",
  "useId",
];

/** Nuxtのまねをする関数。中身はnuxt-mock.js */
export const NUXT_NAMES = [
  "useFetch",
  "$fetch",
  "defineEventHandler",
  "getQuery",
  "readBody",
  "getRouterParam",
  "createError",
  "setResponseStatus",
];
export const NUXT_MODULE = "#imports";

export interface AutoImport {
  name: string;
  /** どこから来たか（vue・#imports・ファイル名） */
  from: string;
  /** default exportを読み込むか（部品） */
  isDefault: boolean;
}

const withoutComments = (code: string) =>
  code
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:'"`])\/\/[^\n]*/g, "$1");

const uses = (code: string, name: string) =>
  new RegExp(`(^|[^\\w$.])${name.replace(/\$/g, "\\$")}(?![\\w$])`).test(code);

/** そのファイルの中で宣言済みか、importで読み込み済みか */
function isDeclared(code: string, name: string): boolean {
  const escaped = name.replace(/\$/g, "\\$");
  return (
    new RegExp(`(?:const|let|var|function|class)\\s+${escaped}(?![\\w$])`).test(
      code,
    ) ||
    new RegExp(`import[^;'"]*?[{,\\s]${escaped}(?![\\w$])[^;'"]*?from`).test(
      code,
    )
  );
}

/** components/base/Button.vueは、フォルダ名も付けたBaseButtonになる */
export function componentNameOf(path: string): string {
  const parts = path
    .replace(/^components\//, "")
    .replace(/\.vue$/, "")
    .split("/")
    .flatMap((part) => part.split("-"));
  return parts
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

/** このファイルに足すimportの一覧 */
export function findAutoImports(
  file: VueFile,
  files: readonly VueFile[],
): AutoImport[] {
  const code = withoutComments(file.code);
  const found: AutoImport[] = [];
  const add = (name: string, from: string, isDefault = false) => {
    if (uses(code, name) && !isDeclared(code, name)) {
      found.push({ name, from, isDefault });
    }
  };
  for (const name of VUE_NAMES) add(name, "vue");
  for (const name of NUXT_NAMES) add(name, NUXT_MODULE);
  for (const other of files) {
    if (other.name === file.name) continue;
    if (/^(composables|utils)\//.test(other.name)) {
      for (const [, name] of other.code.matchAll(
        /export\s+(?:async\s+)?(?:const|function)\s+([\w$]+)/g,
      )) {
        add(name, other.name);
      }
    }
    if (/^components\/.+\.vue$/.test(other.name)) {
      const name = componentNameOf(other.name);
      if (new RegExp(`<${name}[\\s/>]`).test(code) && !isDeclared(code, name)) {
        found.push({ name, from: other.name, isDefault: true });
      }
    }
  }
  return found;
}

export function importLine({ name, from, isDefault }: AutoImport): string {
  const source =
    from === "vue" || from === NUXT_MODULE
      ? from
      : `./${from.replace(/\.ts$/, "")}`;
  return isDefault
    ? `import ${name} from '${source}'`
    : `import { ${name} } from '${source}'`;
}

/** 足りないimportを、行番号がずれないように最初の行へ足す */
export function addAutoImports(
  file: VueFile,
  files: readonly VueFile[],
): VueFile {
  const lines = findAutoImports(file, files).map(importLine).join(";");
  if (!lines) return file;
  if (!file.name.endsWith(".vue")) {
    return { ...file, code: `${lines};${file.code}` };
  }
  const setup = /<script\b[^>]*\bsetup\b[^>]*>/;
  return {
    ...file,
    code: setup.test(file.code)
      ? file.code.replace(setup, (tag) => `${tag}${lines};`)
      : `${file.code}\n<script setup lang="ts">${lines};</script>`,
  };
}
