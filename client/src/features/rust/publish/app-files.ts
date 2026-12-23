/** 公開する画面が取りに行くファイルと、その役割 */
export const APP_FILES: Record<string, string> = {
  "index.html": "画面",
  "style.css": "見た目",
  "main.js": "画面の動き",
  "pkg/meisai.js": "Rustとの受け渡し",
  "pkg/meisai_bg.wasm": "Rustで書いた集計",
  "sample.csv": "サンプルの明細",
};
