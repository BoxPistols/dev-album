/** proxy.tsのconfig.matcherを、正規表現に直す */

function toRegExp(source: string): RegExp {
  let out = "";
  let i = 0;
  while (i < source.length) {
    const param = /^\/:(\w+)(\*|\+|\?)?/.exec(source.slice(i));
    if (param) {
      const kind = param[2];
      out +=
        kind === "*"
          ? "(?:/.+)?"
          : kind === "+"
            ? "/.+"
            : kind === "?"
              ? "(?:/[^/]+)?"
              : "/[^/]+";
      i += param[0].length;
      continue;
    }
    if (source[i] === "(") {
      // かっこの中は、正規表現としてそのまま使う
      let depth = 0;
      let end = i;
      do {
        if (source[end] === "(") depth++;
        else if (source[end] === ")") depth--;
        end++;
      } while (depth > 0 && end < source.length);
      out += source.slice(i, end);
      i = end;
      continue;
    }
    out += source[i].replace(/[.*+?^${}|[\]\\)]/g, "\\$&");
    i++;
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
