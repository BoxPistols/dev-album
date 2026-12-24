import type { CompiledModule } from "../core/types";

/** 引用符の中では、改行と#も値になる。Next.jsが使うdotenvと同じ読み方 */
const LINE =
  /^\s*(?:export\s+)?([\w.-]+)(?:\s*=\s*?|:\s+?)(\s*'(?:\\'|[^'])*'|\s*"(?:\\"|[^"])*"|\s*`(?:\\`|[^`])*`|[^#\r\n]+)?\s*(?:#.*)?$/gm;

function parseEnv(text: string): [name: string, value: string][] {
  return [...text.replace(/\r\n?/g, "\n").matchAll(LINE)].map(([, name, raw = ""]) => {
    const value = raw.trim();
    const bare = value.replace(/^(['"`])([\s\S]*)\1$/, "$2");
    return [name, value.startsWith('"') ? bare.replace(/\\n/g, "\n").replace(/\\r/g, "\r") : bare];
  });
}

/** 値の中の`$NAME`と`${NAME:-無いときの値}`を、うしろから順に置き換える */
function expand(value: string, valueOf: (name: string, fallback?: string) => string): string {
  const last = [...value.matchAll(/(?<!\\)\$/g)].at(-1);
  const found = last && /^\$\{?(\w+)(?::-([^}\\]*))?\}?/.exec(value.slice(last.index));
  return found ? expand(value.replace(found[0], () => valueOf(found[1], found[2])), valueOf) : value;
}

/** .env.localなどの中身を読む。先に読んだファイルの値を、あとのファイルは変えない */
export function readEnv(modules: readonly CompiledModule[], mode: "dev" | "production"): Record<string, string> {
  const name = mode === "dev" ? "development" : "production";
  const env: Record<string, string> = { NODE_ENV: name };
  for (const path of [`.env.${name}.local`, ".env.local", `.env.${name}`, ".env"]) {
    const text = modules.find((m) => m.path === path)?.code ?? "";
    const own = Object.fromEntries(parseEnv(text).filter(([key]) => !(key in env)));
    try {
      for (const [key, value] of Object.entries(own))
        own[key] = expand(value, (used, fallback) => env[used] || fallback || own[used] || "").replaceAll("\\$", "$");
    } catch {
      // A=$Aのように終わらない値があると、本物でも、そのファイルを丸ごと読まない
      continue;
    }
    Object.assign(env, own);
  }
  return env;
}

/** ブラウザに届くのは、NEXT_PUBLIC_で始まる物だけ */
export const publicEnv = (env: Record<string, string>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(env).filter(([key]) => key === "NODE_ENV" || key.startsWith("NEXT_PUBLIC_")),
  );
