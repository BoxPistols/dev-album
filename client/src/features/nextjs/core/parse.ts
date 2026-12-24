import { parse, type Scope, type Token } from "sucrase/dist/esm/parser/index.js";
import { isTopLevelDeclaration } from "sucrase/dist/esm/parser/tokenizer/index.js";
import { TokenType as tt } from "sucrase/dist/esm/parser/tokenizer/types.js";

/** コードを語に分け、importやexport、"use client"などの指示の場所を調べる */

export interface Source {
  code: string;
  tokens: Token[];
  scopes: Scope[];
  text: (index: number) => string;
  lineAt: (offset: number) => number;
}

export function parseSource(
  code: string,
  { jsx, ts }: { jsx: boolean; ts: boolean },
): Source {
  const { tokens, scopes } = parse(code, jsx, ts, false);
  return {
    code,
    tokens,
    scopes,
    text: (i) => {
      const token = tokens[i];
      if (!token) return "";
      // 画面の文字やテンプレートの中のかっこを、コードのかっこと数えない
      if (token.type === tt.template || token.type === tt.jsxText) return " ";
      return code.slice(token.start, token.end);
    },
    lineAt: (offset) => code.slice(0, offset).split("\n").length,
  };
}

export const OPEN = /^([({[]|\$\{)$/;
export const CLOSE = /^[)}\]]$/;

/** 開くかっこ（またはテンプレートの始まり）に対応する、閉じる語の番号 */
export function closeOf(source: Source, from: number): number {
  const inTemplate = source.text(from) === "`";
  let depth = 0;
  for (let i = from + (inTemplate ? 1 : 0); i < source.tokens.length; i++) {
    const text = source.text(i);
    if (inTemplate && depth === 0 && text === "`") return i;
    if (OPEN.test(text)) depth++;
    else if (CLOSE.test(text) && --depth === 0 && !inTemplate) return i;
  }
  return source.tokens.length - 1;
}

export interface ImportedName {
  /** 元の名前。defaultと*もそのまま入る */
  name: string;
  line: number;
}

export interface ImportInfo {
  spec: string;
  line: number;
  names: ImportedName[];
  /** 型だけの読み込み。動かすときには消える */
  typeOnly: boolean;
}

const unquote = (text: string) => text.slice(1, -1);

const isWord = (source: Source, i: number, word: string) =>
  source.text(i) === word;

/** ファイルのいちばん外側の文が始まる語の番号 */
function* topLevel(source: Source): Generator<number> {
  let depth = 0;
  for (let i = 0; i < source.tokens.length; i++) {
    const text = source.text(i);
    if (depth === 0) yield i;
    if (OPEN.test(text)) depth++;
    else if (CLOSE.test(text)) depth--;
  }
}

function readImport(source: Source, start: number): ImportInfo | null {
  const line = source.lineAt(source.tokens[start].start);
  const names: ImportedName[] = [];
  let i = start + 1;
  if (source.tokens[i]?.type === tt.string)
    return { spec: unquote(source.text(i)), line, names, typeOnly: false };
  // import(…)とimport.metaは、文ではない
  if (/^[(.]$/.test(source.text(i))) return null;
  const typeOnly =
    isWord(source, i, "type") && !/^(from|,)$/.test(source.text(i + 1));
  if (typeOnly) i++;
  let inBraces = false;
  for (; i < source.tokens.length && !isWord(source, i, "from"); i++) {
    const text = source.text(i);
    const at = source.lineAt(source.tokens[i].start);
    if (text === "{") inBraces = true;
    else if (text === "}") inBraces = false;
    else if (text === "as") i++;
    else if (text === "*") names.push({ name: "*", line: at });
    else if (/^[\w$]+$/.test(text) && !source.tokens[i].isType)
      names.push({ name: inBraces ? text : "default", line: at });
  }
  const spec = source.tokens[i + 1];
  return spec?.type === tt.string
    ? { spec: unquote(source.text(i + 1)), line, names, typeOnly }
    : null;
}

export function findImports(source: Source): ImportInfo[] {
  const found: ImportInfo[] = [];
  for (const i of topLevel(source)) {
    const text = source.text(i);
    if (source.tokens[i].type === tt._import) {
      const info = readImport(source, i);
      if (info) found.push(info);
    } else if (text === "export") {
      // `export { a } from "./b"`と`export * from "./b"`
      const from = findReexport(source, i);
      if (from) found.push(from);
    }
  }
  // あとから読み込むimport("./x")は、関数の中にもある
  source.tokens.forEach((token, i) => {
    if (token.type !== tt._import || source.text(i + 1) !== "(") return;
    if (source.tokens[i + 2]?.type !== tt.string) return;
    const line = source.lineAt(token.start);
    found.push({ spec: unquote(source.text(i + 2)), line, names: [], typeOnly: false });
  });
  return found;
}

function findReexport(source: Source, start: number): ImportInfo | null {
  const next = source.text(start + 1);
  if (next !== "{" && next !== "*") return null;
  let i = start + 1;
  while (i < source.tokens.length && !/^[};]$/.test(source.text(i))) {
    if (next === "*" && isWord(source, i, "from")) break;
    i++;
  }
  if (source.text(i) === "}") i++;
  if (!isWord(source, i, "from")) return null;
  return {
    spec: unquote(source.text(i + 1)),
    line: source.lineAt(source.tokens[start].start),
    names: [],
    typeOnly: false,
  };
}

export interface ExportInfo {
  name: string;
  line: number;
  /** その場で作った関数か。別の場所で作った物をexportするときはnull */
  fn: { async: boolean } | null;
}

/** `async function`・`async (…) =>`・`(…) =>`のどれかを見分ける */
function functionAt(source: Source, i: number): { async: boolean } | null {
  const text = source.text(i);
  if (text === "async") return { async: true };
  if (text === "function") return { async: false };
  const scope = source.scopes.find(
    (s) => s.isFunctionScope && s.startTokenIndex === i && i > 0,
  );
  return scope ? { async: false } : null;
}

/** ファイルのいちばん上の`a = 1, { b, c } = d`のような宣言の並びを、`,`ごとに分ける。valueは、右辺のはじめの語の番号 */
function* declarators(
  source: Source,
  from: number,
): Generator<{ names: string[]; value: number | null }> {
  const { tokens, text } = source;
  for (let i = from; ; i++) {
    const isPattern = OPEN.test(text(i));
    const end = isPattern ? closeOf(source, i) : i;
    // 既定の値の中の関数で作った名前は、いちばん上の名前ではない
    const names = tokens
      .slice(i, end + 1)
      .flatMap((token, k) => (isTopLevelDeclaration(token) ? [text(i + k)] : []));
    let next = end + 1;
    while (tokens[next]?.isType) next++;
    const hasValue = text(next) === "=";
    yield { names, value: hasValue && !isPattern ? next + 1 : null };
    if (hasValue) next = tokens[next].rhsEndIndex ?? tokens.length;
    if (text(next) !== ",") return;
    i = next;
  }
}

export function findExports(source: Source): ExportInfo[] {
  const found: ExportInfo[] = [];
  for (const i of topLevel(source)) {
    if (source.text(i) !== "export") continue;
    const line = source.lineAt(source.tokens[i].start);
    const next = source.text(i + 1);
    if (next === "default")
      found.push({ name: "default", line, fn: functionAt(source, i + 2) });
    else if (next === "async")
      found.push({ name: source.text(i + 3), line, fn: { async: true } });
    else if (next === "function")
      found.push({ name: source.text(i + 2), line, fn: { async: false } });
    else if (next === "class")
      found.push({ name: source.text(i + 2), line, fn: null });
    else if (/^(const|let|var)$/.test(next)) {
      for (const { names, value } of declarators(source, i + 2))
        for (const name of names)
          found.push({ name, line, fn: value === null ? null : functionAt(source, value) });
    } else if (next === "{") {
      for (let k = i + 2; source.text(k) !== "}" && source.text(k); k++) {
        if (source.text(k) === ",") continue;
        if (source.text(k + 1) === "as") k += 2;
        found.push({ name: source.text(k), line, fn: null });
      }
    }
  }
  return found;
}

const DIRECTIVE = /^["'](use (?:client|server|cache)(?::[\w ]+)?)["']$/;

export interface DirectiveUse {
  value: string;
  /** 語の番号 */
  index: number;
  line: number;
  /** ファイルの先頭か、関数の先頭か、効かない場所か */
  place: "file" | "function" | "stray";
}

/** 1つだけで文になっている"use client"などを探す */
export function findDirectives(source: Source): DirectiveUse[] {
  const found: DirectiveUse[] = [];
  let atTop = true;
  const top = new Set(topLevel(source));
  source.tokens.forEach((token, i) => {
    const isString = token.type === tt.string;
    const value = isString ? DIRECTIVE.exec(source.text(i))?.[1] : undefined;
    const before = source.text(i - 1);
    const next = source.tokens[i + 1];
    const alone =
      (i === 0 || /^[;{}]$/.test(before) || breaksLine(source, i)) &&
      (!next ||
        /^[;}]?$/.test(source.text(i + 1)) ||
        breaksLine(source, i + 1));
    if (value && alone) {
      const line = source.lineAt(token.start);
      if (top.has(i))
        found.push({ value, index: i, line, place: atTop ? "file" : "stray" });
      else if (before === "{")
        found.push({ value, index: i, line, place: "function" });
    }
    if (!isString && source.text(i) !== ";") atTop = false;
  });
  return found;
}

/** JavaScriptが行の区切りとして扱う文字 */
const LINE_END = /[\n\r\u2028\u2029]/;

export function breaksLine(source: Source, i: number): boolean {
  const [a, b] = [source.tokens[i - 1], source.tokens[i]];
  return a !== undefined && b !== undefined && LINE_END.test(source.code.slice(a.end, b.start));
}

/** 開きと閉じがそろっていないタグを探す。sucraseは、名前の違いまでは調べない */
export function findBrokenTag(
  source: Source,
): { name: string; line: number } | null {
  const open: { name: string; line: number }[] = [];
  const { tokens } = source;
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].type !== tt.jsxTagStart) continue;
    const line = source.lineAt(tokens[i].start);
    const closing = source.text(i + 1) === "/";
    let k = i + (closing ? 2 : 1);
    let name = "";
    while (
      tokens[k]?.type === tt.jsxName ||
      (name && /^[.:]$/.test(source.text(k)))
    ) {
      // 属性の名前は、タグの名前のあとに空白を置いて続く
      if (name && tokens[k].start !== tokens[k - 1].end) break;
      name += source.text(k++);
    }
    if (closing) {
      const last = open.pop();
      if (last && last.name !== name) return last;
      continue;
    }
    if (!isSelfClosing(source, k)) open.push({ name, line });
  }
  return open[0] ?? null;
}

/** タグの終わりが/>か。属性の値の中にあるタグは、深さを数えて飛ばす */
function isSelfClosing(source: Source, from: number): boolean {
  let depth = 0;
  for (let i = from; i < source.tokens.length; i++) {
    const { type } = source.tokens[i];
    const text = source.text(i);
    if (OPEN.test(text)) depth++;
    else if (CLOSE.test(text)) depth--;
    else if (type === tt.jsxTagEnd && depth === 0)
      return source.text(i - 1) === "/";
  }
  return false;
}
