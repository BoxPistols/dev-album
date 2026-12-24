// 環境変数がruntimeConfigのどの値を上書きするかを確かめる模擬。
// 本物は、値の種類の変換（数字だけなら数にする、など）もするが、ここでは文字のまま扱う。

export interface ConfigKey {
  /** runtimeConfigの中の場所 */
  path: string;
  value: string;
  isPublic: boolean;
}

/** このページのnuxt.config.tsと同じ項目 */
export const CONFIG_KEYS: readonly ConfigKey[] = [
  { path: "apiSecret", value: "", isPublic: false },
  { path: "public.apiBase", value: "/api", isPublic: true },
];

/** public.apiBase → NUXT_PUBLIC_API_BASE */
export function envNameOf(path: string): string {
  const snake = path
    .split(".")
    .map((part) => part.replace(/([a-z\d])([A-Z])/g, "$1_$2"))
    .join("_");
  return `NUXT_${snake.toUpperCase()}`;
}

export interface EnvLine {
  name: string;
  value: string;
  /** 上書きする項目。無ければundefined */
  target?: string;
  /** 効かないときの理由 */
  reason?: string;
}

/** .envの書き方で並んだ行を読む。空の行と#から始まる行は飛ばす */
export function parseEnv(text: string): EnvLine[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"))
    .map((line) => {
      const at = line.indexOf("=");
      if (at < 1) {
        return { name: line, value: "", reason: "名前=値の形で書きます" };
      }
      const name = line.slice(0, at).trim();
      const value = line
        .slice(at + 1)
        .trim()
        .replace(/^(["'])(.*)\1$/, "$2");
      const target = CONFIG_KEYS.find(({ path }) => envNameOf(path) === name);
      if (target) return { name, value, target: target.path };
      const missingPrefix = CONFIG_KEYS.some(
        ({ path }) => envNameOf(path) === `NUXT_${name}`,
      );
      return {
        name,
        value,
        reason: missingPrefix
          ? `先頭にNUXT_が無いので、runtimeConfigは変わらない（NUXT_${name}なら変わる）`
          : "nuxt.config.tsのruntimeConfigに、対応する項目が無い",
      };
    });
}

export interface ResolvedKey extends ConfigKey {
  env: string;
  fromEnv: boolean;
}

/** 環境変数を当てたあとの値。同じ名前が2回あれば、後の行を使う */
export function resolveConfig(lines: readonly EnvLine[]): ResolvedKey[] {
  return CONFIG_KEYS.map((key) => {
    const line = lines.filter(({ target }) => target === key.path).at(-1);
    return {
      ...key,
      env: envNameOf(key.path),
      value: line ? line.value : key.value,
      fromEnv: line !== undefined,
    };
  });
}
