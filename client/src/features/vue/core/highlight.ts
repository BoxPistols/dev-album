import { Prism } from "prism-react-renderer";

// 色付けの規則に、.vueを足す。HTMLの規則を土台にして、<script>の中をTypeScript、{{ }}の中を式として読ませる
type Grammar = Record<string, unknown>;
const languages = Prism.languages as unknown as Record<string, Grammar>;

languages.vue ??= {
  "vue-script": {
    pattern: /(<script\b[^>]*>)[\s\S]*?(?=<\/script>)/i,
    lookbehind: true,
    inside: languages.typescript,
  },
  mustache: {
    pattern: /\{\{[\s\S]*?\}\}/,
    inside: {
      punctuation: /^\{\{|\}\}$/,
      expression: { pattern: /[\s\S]+/, inside: languages.typescript },
    },
  },
  ...languages.markup,
};

/** ファイル名に合う、色付けの言語名 */
export const highlightLanguageOf = (file: string) =>
  file.endsWith(".vue")
    ? "vue"
    : file.endsWith(".ts")
      ? "typescript"
      : "markup";

export { Prism };
