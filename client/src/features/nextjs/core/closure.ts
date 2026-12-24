import type { Scope } from "sucrase/dist/esm/parser/index.js";
import {
  IdentifierRole,
  isDeclaration,
  isFunctionScopedDeclaration,
} from "sucrase/dist/esm/parser/tokenizer/index.js";
import type { Source } from "./parse";

const sizeOf = (scope: Scope) => scope.endTokenIndex - scope.startTokenIndex;

/** `user.name`のように、読んでいる道の終わりの語まで進む。呼び出す関数の名前（`list.map`のmap）は含めない */
function pathEnd(source: Source, from: number): number {
  let last = from;
  while (/^\??\.$/.test(source.text(last + 1)) && /^[\w$]/.test(source.text(last + 2)) && !/^(\(|`)$/.test(source.text(last + 3)))
    last += 2;
  return last;
}

/**
 * 関数の中で読んでいる値のうち、外側の関数で決まる物を集める。
 * ファイルのいちばん上の値は、どの呼び出しでも同じなので含めない。
 */
export function capturedBy(source: Source, fn: Scope): string[] {
  const { tokens, scopes, text } = source;
  const around = (i: number) =>
    scopes
      .filter((scope) => scope.startTokenIndex <= i && i < scope.endTokenIndex)
      .sort((a, b) => sizeOf(a) - sizeOf(b));

  const homes = new Map<string, Set<Scope>>();
  tokens.forEach((token, i) => {
    if (!isDeclaration(token)) return;
    const [nearest, ...outer] = around(i);
    const home = isFunctionScopedDeclaration(token) ? [nearest, ...outer].find((s) => s.isFunctionScope) : nearest;
    if (home) homes.set(text(i), (homes.get(text(i)) ?? new Set()).add(home));
  });

  const paths = new Set<string>();
  for (let i = fn.startTokenIndex; i < fn.endTokenIndex; i++) {
    const role = tokens[i].identifierRole;
    if (role !== IdentifierRole.Access && role !== IdentifierRole.ObjectShorthand) continue;
    const home = around(i).find((scope) => homes.get(text(i))?.has(scope));
    if (!home || home.startTokenIndex >= fn.startTokenIndex || sizeOf(home) === tokens.length) continue;
    const end = role === IdentifierRole.Access ? pathEnd(source, i) : i;
    paths.add(Array.from({ length: end - i + 1 }, (_, k) => text(i + k)).join(""));
  }
  // userを丸ごと読むなら、user.nameは要らない。userが無いときに読むと、ここで止まってしまう
  return [...paths].filter((path) => ![...paths].some((other) => path.startsWith(`${other}.`) || path.startsWith(`${other}?.`)));
}
