import { themes, type PrismTheme } from 'prism-react-renderer';

// vsDarkの一部の色は、コードの背景（#1e1e2e）の上でWCAG AA（4.5:1）を満たさない。その色だけ、色相を保った近い色へ替える。
// 実測（対 #1e1e2e）: prolog rgb(0,0,128)=1.02 / constant rgb(100,102,149)=3.03 / punctuation #808080=4.15
const AA_CONTRAST_FIXES: Record<string, string> = {
  'rgb(0, 0, 128)': '#569cd6', // prolog: 1.02 → 5.56
  'rgb(100, 102, 149)': '#8a8ac0', // constant（テンプレートリテラルの補間など）: 3.03 → 5.06
  '#808080': '#a6accd', // punctuation: 4.15 → 7.34
  'rgb(209, 105, 105)': '#d97b7b', // char: 印の付いた行（HighlightedEditor）の上で4.26だった
};

/** コードの色付け。載せたコードと、書き換えられるコードの両方で使う */
export const CODE_THEME: PrismTheme = {
  ...themes.vsDark,
  styles: themes.vsDark.styles.map((entry) => {
    const replacement = entry.style?.color
      ? AA_CONTRAST_FIXES[entry.style.color]
      : undefined;
    return replacement
      ? { ...entry, style: { ...entry.style, color: replacement } }
      : entry;
  }),
};
