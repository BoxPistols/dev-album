import type { CompiledModule } from "../core/types";

/** .env.localなどの中身を読む。あとに並ぶファイルを優先する */
export function readEnv(modules: readonly CompiledModule[], mode: "dev" | "production"): Record<string, string> {
  const name = mode === "dev" ? "development" : "production";
  const order = [".env", `.env.${name}`, ".env.local", `.env.${name}.local`];
  const env: Record<string, string> = { NODE_ENV: name };
  for (const path of order) {
    const file = modules.find((m) => m.path === path);
    for (const line of file?.code.split("\n") ?? []) {
      const pair = /^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=\s*(.*?)\s*$/.exec(line);
      if (pair) env[pair[1]] = pair[2].replace(/^(["'])(.*)\1$/, "$2");
    }
  }
  return env;
}

/** ブラウザに届くのは、NEXT_PUBLIC_で始まる物だけ */
export const publicEnv = (env: Record<string, string>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(env).filter(([key]) => key === "NODE_ENV" || key.startsWith("NEXT_PUBLIC_")),
  );
