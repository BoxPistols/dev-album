import { STORAGE_FALLBACK_SCRIPT } from "@/lib/storage-fallback";
import runtime from "./preview-runtime.js?raw";
import type { Check, CompiledApp } from "./types";
import vendor from "./vendor.json";

/**
 * Vueのプレビューの枠が読み込めるもの。考え方はJSXのプレビュー（lib/preview.tsのPREVIEW_CSP）と同じで、
 * /vendor/と、枠に埋め込んだコードだけを許す。通信（connect-src）は、どこへも許さない。
 */
export const VUE_PREVIEW_CSP = [
  "default-src 'none'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'unsafe-inline'",
  "img-src data: blob:",
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join("; ");

/**
 * allow-same-originは、/vendor/を同一オリジンとして読むために付ける（ほかのプレビューと同じ）。
 * allow-formsが無いと、ブラウザはsubmitのイベント自体を起こさず、@submit.preventが動かない。送信先はform-actionで塞ぐ。
 */
export const VUE_PREVIEW_SANDBOX =
  "allow-scripts allow-same-origin allow-forms";

export const VENDOR = vendor;
export const vendorUrl = (key: keyof typeof vendor) =>
  `/vendor/${vendor[key].file}`;

/** <script>の中に置けるJSON。`</script>`や`<!--`で、タグが途中で閉じないようにする */
function inlineJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/** このアプリが読み込むパッケージ。使わないものは枠に入れない */
export function packagesOf(app: CompiledApp): (keyof typeof vendor)[] {
  const code = app.modules.map((module) => module.code).join("\n");
  const uses = (name: string) =>
    code.includes(`require('${name}')`) || code.includes(`require("${name}")`);
  return [
    "vue",
    ...(uses("vue-router") ? (["router"] as const) : []),
    ...(uses("pinia") ? (["pinia"] as const) : []),
  ];
}

const baseCss = (isDark: boolean) => `
:root {
  color-scheme: ${isDark ? "dark" : "light"};
  --bg: ${isDark ? "#1e1e2e" : "#ffffff"};
  --bg-muted: ${isDark ? "#313244" : "#f3f4f6"};
  --text: ${isDark ? "#cdd6f4" : "#1f2937"};
  --text-muted: ${isDark ? "#a6adc8" : "#5b6472"};
  --accent: ${isDark ? "#7ee2b0" : "#047253"};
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
a { color: var(--accent); }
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
:focus-visible, [data-focus-mark] { outline: 2px solid var(--accent); outline-offset: 2px; }
`;

export interface PreviewOptions {
  /** 知らせの送り主を見分ける番号 */
  id: string;
  isDark: boolean;
  /** 渡すと、画面を見せる代わりに答え合わせをする */
  checks?: readonly Check[];
}

/** 枠のHTML。変換済みのファイルを埋め込み、preview-runtime.jsが立ち上げる */
export function buildVuePreviewHtml(
  app: CompiledApp,
  { id, isDark, checks }: PreviewOptions,
): string {
  const scripts = packagesOf(app)
    .map((key) => `<script src="${vendorUrl(key)}"></script>`)
    .join("\n");
  const config = { id, modules: app.modules, checks };
  // cssの中の`</style>`で、タグが途中で閉じないようにする
  const css = app.css.join("\n").replace(/<\/style/gi, "<\\/style");
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${VUE_PREVIEW_CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Vueのプレビュー</title>
${STORAGE_FALLBACK_SCRIPT}
<style>${baseCss(isDark)}</style>
<style>${css}</style>
</head>
<body>
<div id="app"></div>
${scripts}
<script>window.__VUE_PREVIEW__ = ${inlineJson(config)};</script>
<script>${runtime}</script>
<script>window.__vuePreviewStart();</script>
</body>
</html>`;
}
