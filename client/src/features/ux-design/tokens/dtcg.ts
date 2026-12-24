import { rgbOf } from "../core/color";
import type { Tokens } from "./graph";

export type Theme = "light" | "dark";

/** Design Tokens Format Module 2025.10の、値を持つトークン */
interface Token {
  $value: string | { colorSpace: "srgb"; components: number[]; hex: string };
}

/** $valueを持たないものはグループ。$typeは、中のトークンに引き継がれる */
export interface Group {
  $type?: "color";
  [name: string]: Token | Group | "color" | undefined;
}

/** 「blue/600」を、参照の書き方の「{blue.600}」に直す */
const reference = (id: string) => `{${id.replace("/", ".")}}`;

function put(root: Group, id: string, token: Token, initial: Group = {}) {
  const [group, name] = id.split("/");
  const target = (root[group] ??= initial) as Group;
  target[name] = token;
}

/**
 * いまのテーマの値を、DTCG形式の形に直す。
 * 参照は値に置き換えず、{ }のまま残す
 */
export function toDtcg(tokens: Tokens, theme: Theme): Group {
  const root: Group = {};
  for (const [id, hex] of Object.entries(tokens.primitives)) {
    const token: Token = {
      $value: {
        colorSpace: "srgb",
        // 4桁あれば、0〜255に戻したときに元の値になる
        components: rgbOf(hex).map((v) => Number((v / 255).toFixed(4))),
        hex: hex.toLowerCase(),
      },
    };
    // 参照だけのトークンは、参照先の種類を引き継ぐので、$typeは原液のグループにだけ書く
    put(root, id, token, { $type: "color" });
  }
  for (const [id, byTheme] of Object.entries(tokens.semantics)) {
    put(root, id, { $value: reference(byTheme[theme]) });
  }
  for (const [id, semantic] of Object.entries(tokens.components)) {
    put(root, id, { $value: reference(semantic) });
  }
  return root;
}

/** 数値の並びと、参照だけのトークンを1行に収めて、読みやすくする */
export function formatDtcg(root: Group): string {
  return JSON.stringify(root, null, 2)
    .replace(
      /\[\s+([\d.,\s]+?)\s+\]/g,
      (_, numbers: string) => `[${numbers.split(/,\s*/).join(", ")}]`,
    )
    .replace(/\{\s+("\$value": "[^"]+")\s+\}/g, "{ $1 }");
}
