const escape = (text: string) => text.replace(/[.+^${}()|[\]\\]/g, "\\$&");

const glob = (pattern: string) =>
  escape(pattern)
    .replace(/\*\*\/?/g, "\0")
    .replace(/\*/g, "[^/]*")
    .replace(/\?/g, "[^/]")
    .replaceAll("\0", ".*");

/** .gitignoreの中身から、無視するファイルかを答える関数を作る。!で始まる行は扱わない */
export function ignored(content = ""): (path: string) => boolean {
  const rules = content
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#") && !line.startsWith("!"))
    .map((line) => {
      const folder = line.endsWith("/");
      const body = line.replace(/\/$/, "").replace(/^\//, "");
      // /を含む書き方は根からの場所、含まない書き方はどの深さにも合う
      const fixed = line.replace(/\/$/, "").includes("/");
      return new RegExp(
        `^${fixed ? "" : "(?:.*/)?"}${glob(body)}${folder ? "/" : "(?:/|$)"}`,
      );
    });
  return (path) => rules.some((rule) => rule.test(path));
}
