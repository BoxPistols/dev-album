import type { Theme } from "./dtcg";

/** 原液。色そのものの名前 */
export const PRIMITIVES = [
  { id: "blue/600" },
  { id: "blue/300" },
  { id: "gray/900" },
  { id: "gray/50" },
] as const;
export type PrimitiveId = (typeof PRIMITIVES)[number]["id"];

/** 用途名。テーマごとに、別の原液を指せる */
export const SEMANTICS = [
  { id: "color/action", label: "押せる物の色" },
  { id: "color/on-action", label: "押せる物に載せる文字" },
  { id: "color/surface", label: "面の色" },
  { id: "color/text", label: "本文の色" },
] as const;
export type SemanticId = (typeof SEMANTICS)[number]["id"];

/** 部品専用の名前。用途名を指す */
export const COMPONENTS = [
  { id: "button/background", label: "ボタンの背景" },
  { id: "button/label", label: "ボタンの文字" },
  { id: "link/text", label: "リンクの文字" },
  { id: "tab/indicator", label: "タブの印" },
  { id: "card/background", label: "カードの背景" },
  { id: "card/text", label: "カードの文字" },
] as const;
export type ComponentId = (typeof COMPONENTS)[number]["id"];

export type TokenId = PrimitiveId | SemanticId | ComponentId;

export interface Tokens {
  primitives: Record<PrimitiveId, string>;
  semantics: Record<SemanticId, Record<Theme, PrimitiveId>>;
  components: Record<ComponentId, SemanticId>;
}

export const INITIAL_TOKENS: Tokens = {
  primitives: {
    "blue/600": "#2563EB",
    "blue/300": "#93C5FD",
    "gray/900": "#18181B",
    "gray/50": "#FAFAFA",
  },
  semantics: {
    "color/action": { light: "blue/600", dark: "blue/300" },
    "color/on-action": { light: "gray/50", dark: "gray/900" },
    "color/surface": { light: "gray/50", dark: "gray/900" },
    "color/text": { light: "gray/900", dark: "gray/50" },
  },
  components: {
    "button/background": "color/action",
    "button/label": "color/on-action",
    "link/text": "color/action",
    "tab/indicator": "color/action",
    "card/background": "color/surface",
    "card/text": "color/text",
  },
};

const includes = <T extends string>(
  list: readonly { id: T }[],
  id: string,
): id is T => list.some((item) => item.id === id);

export const isPrimitive = (id: TokenId): id is PrimitiveId =>
  includes(PRIMITIVES, id);
export const isSemantic = (id: TokenId): id is SemanticId =>
  includes(SEMANTICS, id);

/** 参照をたどって、部品の色を1つに決める */
export function colorOf(tokens: Tokens, theme: Theme, id: TokenId): string {
  if (isPrimitive(id)) return tokens.primitives[id];
  if (isSemantic(id))
    return colorOf(tokens, theme, tokens.semantics[id][theme]);
  return colorOf(tokens, theme, tokens.components[id]);
}

/** 参照の線。fromがtoを指す */
export interface Edge {
  from: TokenId;
  to: TokenId;
}

export function edgesOf(tokens: Tokens, theme: Theme): Edge[] {
  return [
    ...SEMANTICS.map(({ id }) => ({
      from: id,
      to: tokens.semantics[id][theme],
    })),
    ...COMPONENTS.map(({ id }) => ({ from: id, to: tokens.components[id] })),
  ];
}

/** 選んだ名前とつながる名前。上は参照先、下は影響の届く先 */
export function relatedTo(tokens: Tokens, theme: Theme, id: TokenId) {
  const edges = edgesOf(tokens, theme);
  const walk = (
    start: TokenId,
    next: (edge: Edge, at: TokenId) => TokenId | null,
  ) => {
    const found = new Set<TokenId>();
    const queue = [start];
    for (let at = queue.pop(); at; at = queue.pop()) {
      for (const edge of edges) {
        const to = next(edge, at);
        if (to && !found.has(to)) {
          found.add(to);
          queue.push(to);
        }
      }
    }
    return found;
  };
  return {
    up: walk(id, ({ from, to }, at) => (from === at ? to : null)),
    down: walk(id, ({ from, to }, at) => (to === at ? from : null)),
  };
}

/** 選んだ名前を変えたときに、色が変わる部品 */
export function affectedComponents(tokens: Tokens, theme: Theme, id: TokenId) {
  const { down } = relatedTo(tokens, theme, id);
  return COMPONENTS.filter((c) => c.id === id || down.has(c.id));
}
