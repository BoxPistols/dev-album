// sucraseの構文解析は型の置き場所が違うので、使う分だけを書いておく
declare module "sucrase/dist/esm/parser/index.js" {
  export interface Token {
    type: number;
    start: number;
    end: number;
    scopeDepth: number;
    isType: boolean;
  }
  export interface Scope {
    startTokenIndex: number;
    endTokenIndex: number;
    isFunctionScope: boolean;
  }
  export function parse(
    code: string,
    isJSX: boolean,
    isTypeScript: boolean,
    isFlow: boolean,
  ): { tokens: Token[]; scopes: Scope[] };
}

declare module "sucrase/dist/esm/parser/tokenizer/types.js" {
  /** 名前から種類の番号を引く */
  export const TokenType: Record<string, number>;
}
