// 演習用の仮想ファイルシステム。パスの正規化はPOSIXの規則に合わせる。
// ディレクトリトラバーサルを「../ が本当に上の階層へ解決される」形で体験させるために使う。

export function normalizePath(input: string): string {
  const absolute = input.startsWith("/");
  const parts: string[] = [];
  for (const part of input.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (parts.length > 0 && parts[parts.length - 1] !== "..") parts.pop();
      else if (!absolute) parts.push("..");
      continue;
    }
    parts.push(part);
  }
  const joined = parts.join("/");
  return absolute ? `/${joined}` : joined || ".";
}

export function joinPath(...segments: string[]): string {
  return normalizePath(segments.filter((s) => s !== "").join("/"));
}

/** 最後の絶対パスを起点に、相対パスを順に解決する（Node.jsのpath.resolveと同じ考え方） */
export function resolvePath(cwd: string, ...segments: string[]): string {
  let current = cwd;
  for (const segment of segments) {
    current = segment.startsWith("/") ? segment : `${current}/${segment}`;
  }
  return normalizePath(current);
}

export function basename(path: string): string {
  const trimmed = path.replace(/\/+$/, "");
  return trimmed.slice(trimmed.lastIndexOf("/") + 1);
}

export function dirname(path: string): string {
  const trimmed = path.replace(/\/+$/, "");
  const index = trimmed.lastIndexOf("/");
  if (index === -1) return ".";
  return index === 0 ? "/" : trimmed.slice(0, index);
}

export function extname(path: string): string {
  const name = basename(path);
  const index = name.lastIndexOf(".");
  return index <= 0 ? "" : name.slice(index);
}

export class FsError extends Error {
  constructor(
    public readonly code: "ENOENT" | "EISDIR" | "EACCES",
    path: string,
  ) {
    super(
      code === "ENOENT"
        ? `ENOENT: ファイルがありません: ${path}`
        : code === "EISDIR"
          ? `EISDIR: ディレクトリです: ${path}`
          : `EACCES: 書き込めません: ${path}`,
    );
    this.name = "FsError";
  }
}

export class VirtualFs {
  private readonly files = new Map<string, string>();

  constructor(
    initial: Record<string, string> = {},
    public cwd = "/app",
  ) {
    for (const [path, content] of Object.entries(initial)) {
      this.files.set(this.resolve(path), content);
    }
  }

  resolve(path: string): string {
    return resolvePath(this.cwd, path);
  }

  exists(path: string): boolean {
    const resolved = this.resolve(path);
    return this.files.has(resolved) || this.isDirectory(resolved);
  }

  isDirectory(path: string): boolean {
    const resolved = this.resolve(path);
    if (resolved === "/") return true;
    const prefix = `${resolved}/`;
    let found = false;
    this.files.forEach((_content, file) => {
      if (file.startsWith(prefix)) found = true;
    });
    return found;
  }

  readFile(path: string): string {
    const resolved = this.resolve(path);
    const content = this.files.get(resolved);
    if (content === undefined) {
      throw new FsError(
        this.isDirectory(resolved) ? "EISDIR" : "ENOENT",
        resolved,
      );
    }
    return content;
  }

  writeFile(path: string, content: string): void {
    const resolved = this.resolve(path);
    // OSの設定ファイルはアプリの実行ユーザーでは書けない、という権限を模す
    if (resolved.startsWith("/etc/") || resolved.startsWith("/proc/")) {
      throw new FsError("EACCES", resolved);
    }
    if (this.isDirectory(resolved)) throw new FsError("EISDIR", resolved);
    this.files.set(resolved, content);
  }

  unlink(path: string): void {
    const resolved = this.resolve(path);
    if (!this.files.delete(resolved)) throw new FsError("ENOENT", resolved);
  }

  readdir(path: string): string[] {
    const resolved = this.resolve(path);
    const prefix = resolved === "/" ? "/" : `${resolved}/`;
    const names = new Set<string>();
    this.files.forEach((_content, file) => {
      if (file.startsWith(prefix)) {
        names.add(file.slice(prefix.length).split("/")[0]);
      }
    });
    if (names.size === 0 && !this.isDirectory(resolved)) {
      throw new FsError("ENOENT", resolved);
    }
    return Array.from(names).sort();
  }

  dump(): Record<string, string> {
    const out: Record<string, string> = {};
    Array.from(this.files.keys())
      .sort()
      .forEach((path) => {
        out[path] = this.files.get(path) as string;
      });
    return out;
  }
}
