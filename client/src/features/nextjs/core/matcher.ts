/** proxy.tsのconfig.matcherを、正規表現に直す。読み方は、Next.jsが使うpath-to-regexpに合わせる */

const literal = (text: string) => text.replace(/[.*+?^${}|[\]\\()]/g, "\\$&");

/** 開くかっこに対応する、閉じるかっこの次の位置 */
function afterGroup(source: string, from: number): number {
  let depth = 0;
  for (let i = from; i < source.length; i++) {
    if (source[i] === "\\") i++;
    else if (source[i] === "(") depth++;
    else if (source[i] === ")" && --depth === 0) return i + 1;
  }
  return source.length;
}

function toRegExp(source: string): RegExp {
  let out = "";
  let i = 0;
  while (i < source.length) {
    // `/:id(\\d+)*`の、区切り・名前・中身の決まり・くり返しは、4つで1つの部分になる
    const [head, separator, name] = /^([./]?)(:\w+)?/.exec(source.slice(i)) ?? ["", ""];
    const from = i + head.length;
    const to = source[from] === "(" ? afterGroup(source, from) : from;
    if (!name && to === from) {
      out += literal(source[i++]);
      continue;
    }
    const pattern = to === from ? "[^/]+?" : source.slice(from + 1, to - 1);
    const one = `${literal(separator)}(?:${pattern})`;
    const mark = /[*+?]/.exec(source[to] ?? "")?.[0] ?? "";
    out += `(?:${mark === "*" || mark === "+" ? `(?:${one})+` : one})${mark === "*" || mark === "?" ? "?" : ""}`;
    i = to + mark.length;
  }
  return new RegExp(`^${out}/?$`);
}

type Matcher = string | { source: string };

/** matcherが無ければ、すべてのURLで動く */
export function matchesPath(
  matcher: Matcher | readonly Matcher[] | undefined,
  pathname: string,
): boolean {
  if (matcher === undefined) return true;
  const list = Array.isArray(matcher) ? matcher : [matcher];
  return list.some((item: Matcher) =>
    toRegExp(typeof item === "string" ? item : item.source).test(pathname),
  );
}
