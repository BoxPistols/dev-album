/**
 * 見本の画面に足す、読みやすさのための見た目。本物のNext.jsには無い。
 * いちばん弱い層に置くので、学習者のCSSやTailwindのほうが優先される。
 */
export const baseCss = (isDark: boolean): string => `@layer nextlab {
:root {
  color-scheme: ${isDark ? "dark" : "light"};
  --bg: ${isDark ? "#1e1e2e" : "#ffffff"};
  --bg-muted: ${isDark ? "#313244" : "#f3f4f6"};
  --text: ${isDark ? "#cdd6f4" : "#1f2937"};
  --text-muted: ${isDark ? "#a6adc8" : "#5b6472"};
  --accent: ${isDark ? "#a5b4fc" : "#4f46e5"};
  --danger: ${isDark ? "#f9a8b8" : "#b91c1c"};
  --border: ${isDark ? "#585b70" : "#cbd5e1"};
}
* { box-sizing: border-box; }
body {
  margin: 0;
  padding: 16px;
  font-family: system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif;
  font-size: 15px;
  line-height: 1.6;
  color: var(--text);
  background: var(--bg);
  overflow-wrap: anywhere;
}
h1 { font-size: 1.4em; margin: 0 0 0.5em; }
h2 { font-size: 1.2em; margin: 0 0 0.5em; }
h3 { font-size: 1.05em; margin: 0 0 0.4em; }
p { margin: 0 0 0.75em; }
ul, ol { margin: 0 0 0.75em; padding-left: 1.4em; }
nav { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0 0 12px; }
section, article, aside { margin: 0 0 12px; }
pre { white-space: pre-wrap; margin: 0; }
img { max-width: 100%; height: auto; }
a { color: var(--accent); }
a[aria-current="page"], a[aria-current="true"] { font-weight: 700; text-decoration-thickness: 3px; }
button, input, select, textarea {
  font: inherit;
  color: var(--text);
  background: var(--bg-muted);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 6px 12px;
  margin: 0 6px 8px 0;
  max-width: 100%;
}
input, select, textarea { background: var(--bg); }
input[type="checkbox"], input[type="radio"] { margin: 0 6px 0 0; accent-color: var(--accent); }
button { cursor: pointer; }
button:disabled { opacity: 0.55; cursor: not-allowed; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
}`;
