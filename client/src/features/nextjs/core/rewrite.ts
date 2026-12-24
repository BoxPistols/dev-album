import type { Scope } from "sucrase/dist/esm/parser/index.js";
import { awaitsOutsideAsync, findAwaits } from "./awaits";
import { capturedBy } from "./closure";
import { CLOSE, findDirectives, OPEN, parseSource, type Source } from "./parse";

/**
 * "use server"と"use cache"を書いた関数を、目印の付いた関数に置き換え、awaitの前後に印を挟む。
 * 型とJSXを変換したあとのコードに対して行い、行番号は変えない。
 */

interface Insert {
  at: number;
  text: string;
  order: number;
}

interface FunctionPlace {
  /** 引数と本文を合わせた範囲 */
  scope: Scope;
  /** 関数の書き始め（asyncを含む） */
  start: number;
  /** 閉じる波括弧のあと */
  end: number;
  /** 本文の、開く波括弧のあと */
  bodyStart: number;
  /** 本文の、閉じる波括弧の前 */
  bodyEnd: number;
  arrow: boolean;
  /** 宣言（function name() {…}）か */
  declared: boolean;
  name: string;
  async: boolean;
}

/** 本文のはじめの語の番号から、それを囲む関数の範囲を求める */
function functionAround(source: Source, first: number): FunctionPlace | null {
  const { tokens, scopes } = source;
  // 引数と本文を合わせた範囲。本文だけの範囲も同じ印が付いているので、広いほうを取る
  const body = first - 1;
  const scope = scopes
    .filter(
      (s) =>
        s.isFunctionScope &&
        s.startTokenIndex <= body &&
        s.endTokenIndex > first &&
        s.startTokenIndex > 0,
    )
    .filter((s, _, all) => s.endTokenIndex === Math.min(...all.map((x) => x.endTokenIndex)))
    .sort((a, b) => a.startTokenIndex - b.startTokenIndex)[0];
  if (!scope) return null;
  const arrow = source.text(body - 1) === "=>";
  const last = scope.endTokenIndex - 1;
  let start = scope.startTokenIndex;
  let name = "";
  if (arrow) {
    const isAsync = source.text(start - 1) === "async";
    if (isAsync) start--;
    if (source.text(start - 1) === "=") name = source.text(start - 2);
    return {
      scope,
      start: tokens[start].start,
      end: tokens[last].end,
      bodyStart: tokens[body].end,
      bodyEnd: tokens[last].start,
      arrow,
      declared: false,
      name,
      async: isAsync,
    };
  }
  while (start > 0 && source.text(start) !== "function") start--;
  if (source.text(start + 1) !== "(" && source.text(start + 1) !== "*")
    name = source.text(start + 1);
  const isAsync = source.text(start - 1) === "async";
  if (isAsync) start--;
  return {
    scope,
    start: tokens[start].start,
    end: tokens[last].end,
    bodyStart: tokens[body].end,
    bodyEnd: tokens[last].start,
    arrow,
    // 式の中の関数だけ、名前から始まる範囲がある
    declared: name !== "" && source.text(scope.startTokenIndex) !== name && source.text(start - 1) !== "default",
    name,
    async: isAsync,
  };
}

export interface RewriteResult {
  code: string;
  /** asyncの付いていない関数の行と、書いてあった指示 */
  notAsync: { line: number; value: string }[];
  /** asyncの付いていない関数の中の、awaitの行 */
  awaitOutside: number[];
}

/** 部品の名前として扱う、大文字で始まる関数。サーバーの記録に名前とファイルを出すために使う */
function componentNames(source: Source): string[] {
  const names = new Set<string>();
  let depth = 0;
  for (let i = 0; i < source.tokens.length; i++) {
    const text = source.text(i);
    if (depth === 0 && /^[A-Z][\w$]*$/.test(text)) {
      const before = source.text(i - 1);
      const isFunction =
        before === "function" ||
        (before === "const" && /^(\(|async|function)$/.test(source.text(i + 2)));
      if (isFunction) names.add(text);
    }
    if (OPEN.test(text)) depth++;
    else if (CLOSE.test(text)) depth--;
  }
  return [...names];
}

/**
 * 足す引数の名前。書かれている名前と重なると、中の関数がそちらを読めなくなるので、いちばん長い並びより1つ長くする。
 * $args$args$$のように続く所も見落とさないように、$の並びは先読みで数える
 */
function freeName(code: string): string {
  let longest = -1;
  for (const [, dollars] of code.matchAll(/\$args(?=(\$*))/g)) longest = Math.max(longest, dollars.length);
  return `$args${"$".repeat(longest + 1)}`;
}

export function rewriteDirectives(code: string, path: string): RewriteResult {
  const source = parseSource(code, { jsx: false, ts: false });
  const inserts: Insert[] = [];
  const notAsync: RewriteResult["notAsync"] = [];
  let count = 0;
  const args = freeName(code);
  const add = (at: number, text: string) =>
    inserts.push({ at, text, order: inserts.length });

  for (const { value, index, line, place } of findDirectives(source)) {
    if (place !== "function" || value === "use client") continue;
    const fn = functionAround(source, index);
    if (!fn) continue;
    if (!fn.async) {
      notAsync.push({ line, value });
      continue;
    }
    const id = JSON.stringify(`${path}#${fn.name || "anonymous"}$${count++}`);
    if (value === "use server") {
      // Next.jsも、宣言をvarへの代入に変える。returnのあとに書いた関数は、代入まで進まずundefinedになる
      add(fn.start, `${fn.declared ? `var ${fn.name}=` : ""}$action(${id},`);
      add(fn.end, fn.declared ? ");" : ")");
      continue;
    }
    const captured = capturedBy(source, fn.scope);
    const outer = captured.length > 0 ? `[${captured.join(",")}],` : "";
    if (!fn.arrow) {
      add(fn.bodyStart, `return $cache(${id},[${outer}...arguments],async()=>{`);
      add(fn.bodyEnd, "})");
    } else if (outer) {
      add(fn.start, `((...${args})=>$cache(${id},[${outer}...${args}],()=>(`);
      add(fn.end, `)(...${args})))`);
    } else {
      add(fn.start, `$cacheFn(${id},`);
      add(fn.end, ")");
    }
  }

  for (const { start, operand, end } of findAwaits(source)) {
    add(start, "$resume($save(),");
    add(operand, " $box(");
    add(end, "))");
  }

  const names = componentNames(source);
  let out = "";
  let from = 0;
  for (const { at, text } of [...inserts].sort(
    (a, b) => a.at - b.at || a.order - b.order,
  )) {
    out += code.slice(from, at) + text;
    from = at;
  }
  out += code.slice(from);
  if (names.length > 0)
    out += `\n;$components({${names.map((n) => `${n}:()=>${n}`).join(",")}});`;
  return { code: out, notAsync, awaitOutside: awaitsOutsideAsync(source) };
}
