import { useState, useEffect, useRef, useCallback } from 'react';
import { transform } from 'sucrase';
import { looksLikeJson, stripJsonComments } from './challenge-check';
import { STORAGE_FALLBACK_SCRIPT } from './storage-fallback';

/** プレビュー iframe に追加読み込みできる外部ライブラリ */
export type PreviewLib = 'mui' | 'tailwind' | 'styled-components' | 'emotion';

// プレビュー用 UMD は client/public/vendor/ にセルフホスト（CDN 障害・社内ネットワークの
// 単一障害点を排除）。srcDoc iframe は親と同一オリジンなので絶対パスで解決される。
// UMD 配布は MUI v5 系が最終のため、ライブプレビューは v5 で実行する
// （Button / Typography / Alert 等の基本 API は v5〜v7 で同一）
const REACT_UMD_URL = '/vendor/react-18.3.1.production.min.js';
const REACT_DOM_UMD_URL = '/vendor/react-dom-18.3.1.production.min.js';
const THREE_UMD_URL = '/vendor/three-0.160.1.min.js';
// three/addonsのうち教材で使う部品だけを、グローバルのTHREE_ADDONSにまとめたもの（scripts/build-three-addons.mjs）
const THREE_ADDONS_URL = '/vendor/three-addons-0.160.1.78ebea19.min.js';
// React Three FiberのうちReact 18に対応した系列と、dreiの部品を、グローバルのReactThreeFiberにまとめたもの（scripts/build-r3f.mjs）
const R3F_URL = '/vendor/react-three-fiber-8.18.0.2041e1bf.min.js';
// p5.jsは2.x系のIIFEビルド（グローバルにp5を置き、setup / drawを見つけて自動で起動する）
const P5_URL = '/vendor/p5-2.4.0.min.js';
const MUI_UMD_URL = '/vendor/mui-material-5.18.0.umd.min.js';
const ROBOTO_FONT_URL = 'https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;700&display=swap';
// Tailwind v4 のブラウザ実行ビルド（クラスを実行時にコンパイルする公式デモ用ビルド）
const TAILWIND_BROWSER_URL = '/vendor/tailwindcss-browser-4.3.2.global.js';
const STYLED_COMPONENTS_UMD_URL = '/vendor/styled-components-6.1.19.min.js';
const EMOTION_REACT_UMD_URL = '/vendor/emotion-react-11.14.0.umd.min.js';
const EMOTION_STYLED_UMD_URL = '/vendor/emotion-styled-11.14.1.umd.min.js';
const EMOTION_CSS_UMD_URL = '/vendor/emotion-css-11.13.5.umd.min.js';

// 教材のデータ取得デモ（useEffect・カスタムHooks・API連携）が使う公開モックAPI。
// 固定データを返すだけで、POSTも保存はされない。ただしURLやbodyに載せた値はこの第三者に届く。
// img-srcのhttps:も同じ経路なので、CSPはプレビューからの外部送信を完全には止めていない。
export const PREVIEW_MOCK_API_ORIGIN = 'https://jsonplaceholder.typicode.com';

// プレビューiframeのContent-Security-Policy。
// script/styleは自己ホスト(/vendor='self')とトランスパイル済みインラインを許可。
// connect-srcは上のモックAPIだけに絞り、それ以外のfetch/XHR/WebSocketを封じる
// （srcDocはallow-same-originで親オリジンを継承するため、同一オリジンの/api/も含めて遮断する）。
// 以前は'none'だったが、それだと教材のデータ取得デモが必ず失敗し、学習者は
// 「読み込み中...」かエラー表示しか見られなかった。
// allow-same-originを外すとlocalStorageがSecurityErrorになり、useLocalStorage等の教材デモが
// 永続化できなくなる。そのためsandboxでの隔離は諦め、外部送信の遮断をCSPに任せている。
const PREVIEW_CSP = `default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; img-src data: https:; connect-src ${PREVIEW_MOCK_API_ORIGIN}; base-uri 'none'; form-action 'none'`;

/**
 * プレビューのiframeに付けるsandbox。
 * - allow-forms: 無いと、ブラウザは送信を止めるだけでなくsubmitイベントも起こさない。onSubmitを書いた
 *   教材のフォームが、押しても何も起きなかった。ページの外への送信は、CSPのform-action 'none'で止める。
 *   枠の中のCSPは別のページへ移ると効かなくなるので、外のページを枠の中に開くことを、
 *   index.htmlのframe-src 'self'で止める
 * - allow-modals: 無いと、alert()とconfirm()が何も出さずに終わる。結果をalert()で見せる教材がある
 */
export const PREVIEW_SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-modals';

/**
 * コード中の import 文からプレビューに必要な外部ライブラリを検出する。
 * Tailwind は import が現れないため、利用側が libs で明示する。
 */
export function detectPreviewLibs(code: string): PreviewLib[] {
  const libs: PreviewLib[] = [];
  if (/@mui\/material/.test(code)) libs.push('mui');
  if (/from\s*['"]styled-components['"]/.test(code)) libs.push('styled-components');
  if (/@emotion\//.test(code)) libs.push('emotion');
  return libs;
}

/**
 * import 文と export キーワードを除去し、プレビュー用に整形する
 * （複数行 import にも対応。実行時は UMD グローバルから解決される）
 */
function stripModuleSyntax(code: string): string {
  return code
    .replace(/^import\s[^'"]*?from\s*['"][^'"]*['"];?[^\S\n]*(?:\/\/[^\n]*)?$/gm, '')
    .replace(/^import\s*['"][^'"]*['"];?[^\S\n]*(?:\/\/[^\n]*)?$/gm, '')
    .replace(/^export\s+default\s+/gm, '')
    .replace(/^export\s+/gm, '');
}

/**
 * コードからレンダリング対象のコンポーネント名を検出する。
 * App が定義されていれば優先。なければ最初の PascalCase 関数名。
 */
function detectComponentName(code: string): string {
  if (/function\s+App\b/.test(code) || /const\s+App\s*=/.test(code)) return 'App';
  const match = code.match(/function\s+([A-Z][A-Za-z0-9]*)/);
  return match?.[1] ?? 'App';
}

/**
 * チャレンジの空欄（___）を、埋める前でも実行できるようにする宣言。
 *
 * 値の位置にある空欄（`x < ___`）はそのままだとReferenceErrorで落ち、プレビューが
 * 空になる。本番の/ai-ml/jev/jev-triage-appで実際に起きていた。
 *
 * コードは書き換えない。空欄は文字列の中（`'repeat(___, ...)'`）、JSXの属性名
 * （`<label ___="email">`）、分割代入の左辺（`const [a, ___] = ...`）にも現れ、
 * 文字列に置き換えるとそれぞれ構文が壊れる。識別子として宣言すれば、どの位置でも
 * 元の構文のまま通る。
 */
const BLANK_DECLARATION = "var ___ = '';";

/**
 * 結果枠の中で起きたエラーを、親のページへ知らせる処理。枠の中のスクリプトに埋め込む。
 * コード問題の採点が、動いていないコードを正解にしないために使う（lib/preview-error.ts）
 */
const REPORT_ERROR_SCRIPT =
  "function __reportError(message){try{parent.postMessage({type:'preview-error',message:String(message)},'*');}catch(e){}}";

/**
 * 枠の中のリンクを押したときに、移動する代わりに行き先を出す処理。
 * 移動させると結果の表示が消え、外のページは枠の中に開けない（index.htmlのframe-src）。
 * #のリンクは、書かれたとおりの場所へ移す。srcdocの枠では基準のURLが親のページになるので、
 * ブラウザに任せると枠が親のページに変わる。コードがpreventDefault()を呼んだリンクには手を出さない
 */
const LINK_NOTE_SCRIPT = `<script>
// documentで受ける教材のコードが先に動くように、windowで受ける
window.addEventListener('click', function(event) {
  var link = event.target.closest('a[href]');
  if (!link || event.defaultPrevented) return;
  var href = link.getAttribute('href');
  event.preventDefault();
  if (href.charAt(0) === '#') {
    var name = href.slice(1);
    var target = document.getElementById(name);
    if (!target) {
      // 日本語のidは%E3…の形で書かれることがある。%の書き方が正しくなければ、書かれたとおりの名前だけで探す
      try { target = document.getElementById(decodeURIComponent(name)); } catch (e) {}
    }
    if (target) { target.scrollIntoView(); target.focus({ preventScroll: true }); }
    else if (href === '#') window.scrollTo(0, 0);
    return;
  }
  var note = document.getElementById('__link-note');
  if (!note) {
    note = document.createElement('div');
    note.id = '__link-note';
    note.setAttribute('role', 'status');
    note.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:2147483647;max-width:calc(100% - 16px);padding:6px 10px;border-radius:6px;background:#18181b;color:#fafafa;font:12px/1.5 system-ui,sans-serif;overflow-wrap:anywhere;';
    document.body.appendChild(note);
  }
  note.textContent = 'リンク先: ' + href + '（この枠の中では移動しない）';
});
<\/script>`;

/**
 * JSX/TSX コードを iframe 用 HTML に変換する
 * libs: 明示的に読み込む外部ライブラリ（import 文からの自動検出とマージされる）
 */
export function buildPreviewHtml(
  jsxCode: string,
  cssCode: string,
  isDark = false,
  libs?: readonly PreviewLib[],
): string {
  const cleanedCode = stripModuleSyntax(jsxCode);
  const componentName = detectComponentName(cleanedCode);
  const activeLibs = new Set<PreviewLib>([...detectPreviewLibs(jsxCode), ...(libs ?? [])]);
  const needsMui = activeLibs.has('mui');
  const needsTailwind = activeLibs.has('tailwind');
  const needsStyled = activeLibs.has('styled-components');
  const needsEmotion = activeLibs.has('emotion');

  let transpiledCode = '';
  let errorMessage = '';

  try {
    const result = transform(cleanedCode, {
      transforms: ['jsx', 'typescript'],
      jsxRuntime: 'classic',
      // Emotion 使用時は css prop を有効にするため jsx ファクトリを切り替える
      ...(needsEmotion ? { jsxPragma: 'emotionReact.jsx' } : {}),
      production: false,
    });
    // JSXのタグ名が空欄のとき（<___>）、宣言した空文字がそのままタグ名になり
    // createElement('') で落ちる。トランスパイル後に当てるので、文字列の中の
    // ___ や属性名の ___ は巻き込まない
    const jsxFactory = needsEmotion ? 'emotionReact.jsx' : 'React.createElement';
    transpiledCode = result.code.replaceAll(`${jsxFactory}(___`, `${jsxFactory}('div'`);
  } catch (e: unknown) {
    errorMessage = e instanceof Error ? e.message : String(e);
  }

  if (errorMessage) {
    return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${PREVIEW_CSP}">
<style>body{font-family:system-ui;margin:0;padding:16px;background:#1e1e2e;color:#f38ba8;}
pre{white-space:pre-wrap;font-size:13px;line-height:1.5;}</style></head>
<body><pre>${errorMessage.replace(/</g, '&lt;')}</pre></body></html>`;
  }

  const needsThree = /\bTHREE\b/.test(cleanedCode);
  // チャレンジの空欄が残っているか（残っていれば、実行時エラーを案内文に差し替える）
  const hasBlanks = /\b___\b/.test(jsxCode);

  return `<!DOCTYPE html>
<html${needsTailwind && isDark ? ' class="dark"' : ''}><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${PREVIEW_CSP}">
${STORAGE_FALLBACK_SCRIPT}
${LINK_NOTE_SCRIPT}
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="${REACT_UMD_URL}"><\/script>
<script src="${REACT_DOM_UMD_URL}"><\/script>
${needsThree ? `<script src="${THREE_UMD_URL}"><\\/script>` : ''}
${needsMui ? `<link rel="stylesheet" href="${ROBOTO_FONT_URL}">
<script src="${MUI_UMD_URL}"><\/script>` : ''}
${needsStyled ? `<script src="${STYLED_COMPONENTS_UMD_URL}"><\/script>` : ''}
${needsEmotion ? `<script src="${EMOTION_REACT_UMD_URL}"><\/script>
<script src="${EMOTION_STYLED_UMD_URL}"><\/script>
<script src="${EMOTION_CSS_UMD_URL}"><\/script>` : ''}
${needsTailwind ? `<style>/* 先にレイヤー順を宣言し、preview-base を最下位に固定する（Tailwind 注入シートより前が必須） */
@layer preview-base, properties, theme, base, components, utilities;</style>
<script src="${TAILWIND_BROWSER_URL}"><\/script>
<style type="text/tailwindcss">@custom-variant dark (&:where(.dark, .dark *));</style>` : ''}
<style>
${needsTailwind ? `/* 基底スタイルを最下位レイヤーに置き、Tailwind の @layer utilities が勝てるようにする */
@layer preview-base {` : ''}
:root{
  --bg:${isDark ? '#1e1e2e' : '#fff'};
  --bg-subtle:${isDark ? '#252640' : '#f8fafc'};
  --bg-muted:${isDark ? '#313244' : '#f3f4f6'};
  --bg-accent:${isDark ? '#1e3a5f' : '#dbeafe'};
  --bg-accent-light:${isDark ? '#1a2842' : '#eff6ff'};
  --bg-success:${isDark ? '#1a3a2a' : '#dcfce7'};
  --bg-warning:${isDark ? '#3a2a1a' : '#fef3c7'};
  --bg-card:${isDark ? '#1a2332' : '#fff'};
  --text:${isDark ? '#cdd6f4' : '#1f2937'};
  --text-muted:${isDark ? '#a6adc8' : '#6b7280'};
  --text-accent:${isDark ? '#89b4fa' : '#2563eb'};
  --text-success:${isDark ? '#a6e3a1' : '#16a34a'};
  --text-danger:${isDark ? '#f38ba8' : '#dc2626'};
  --border:${isDark ? '#45475a' : '#e5e7eb'};
  --shadow:${isDark ? '0 1px 3px rgba(0,0,0,0.4)' : '0 1px 3px rgba(0,0,0,0.1)'};
}
*{margin:0;padding:0;box-sizing:border-box;}
body{font-family:'Work Sans',system-ui,sans-serif;padding:20px;background:var(--bg);color:var(--text);line-height:1.6;}
input,textarea,select,button{font:inherit;color:var(--text);background:var(--bg);border:1px solid var(--border);border-radius:6px;padding:6px 10px;}
input:focus,textarea:focus,select:focus{outline:2px solid var(--text-accent);outline-offset:1px;}
button{cursor:pointer;background:var(--bg-muted);border-color:var(--border);}
button:hover{opacity:0.85;}
${needsTailwind ? '}' : ''}
${cssCode}
</style></head><body>
<div id="root"></div>
<script>
// Reactの描画は非同期に進むので、そこで投げられた例外は下のcatchには入らない。
// 拾わないと#rootが空のままになり、プレビューが無言で消える
// 空欄（___）が残っているあいだのエラーは学習者の誤りではないので、赤いエラー文ではなく
// 「埋めると動く」案内を先に出し、元のメッセージは補足として小さく添える
var __hasBlanks=${hasBlanks ? 'true' : 'false'};
${REPORT_ERROR_SCRIPT}
function __showError(message){
  var root=document.getElementById('root');
  if(!root||root.childElementCount>0)return;
  __reportError(message);
  var text=String(message).replace(/^Uncaught /,'').replace(/</g,'&lt;');
  if(__hasBlanks){
    root.innerHTML=
      '<div style="padding:16px;font-size:13px;line-height:1.6;color:var(--text);">'+
      '<p style="margin:0 0 6px;"><strong>空欄（___）を埋めるとプレビューが動きます。</strong></p>'+
      '<p style="margin:0;font-size:12px;color:var(--text-muted);font-family:monospace;">いまのエラー: '+text+'</p></div>';
    return;
  }
  root.innerHTML=
    '<div style="color:var(--text-danger);padding:16px;font-size:13px;font-family:monospace;">'+
    '<strong>Error:</strong> '+text+'</div>';
}
window.addEventListener('error',function(ev){__showError(ev.message);});
window.addEventListener('unhandledrejection',function(ev){
  __showError(ev.reason&&ev.reason.message?ev.reason.message:ev.reason);
});
try{
  ${BLANK_DECLARATION}
  var {useState,useEffect,useRef,useCallback,useMemo,useReducer,useContext,createContext}=React;
${needsMui ? `  if(typeof MaterialUI==='undefined'){
    throw new Error('MUI ライブラリ(/vendor)の読み込みに失敗しました。ページを再読み込みしてください。');
  }
  Object.assign(window, MaterialUI);
` : ''}${needsStyled ? `  if(typeof styled==='undefined'){
    throw new Error('styled-components ライブラリ(/vendor)の読み込みに失敗しました。ページを再読み込みしてください。');
  }
  (function(){
    var sc=window.styled;
    if(sc&&typeof sc!=='function'&&sc.default){Object.assign(window,sc);window.styled=sc.default;}
    var s=window.styled;
    if(typeof s==='function'){['css','keyframes','createGlobalStyle','ThemeProvider','useTheme'].forEach(function(k){if(s[k]&&typeof window[k]==='undefined'){window[k]=s[k];}});}
  })();
` : ''}${needsEmotion ? `  if(typeof emotionReact==='undefined'){
    throw new Error('Emotion ライブラリ(/vendor)の読み込みに失敗しました。ページを再読み込みしてください。');
  }
  var css=emotionReact.css,keyframes=emotionReact.keyframes,Global=emotionReact.Global,ThemeProvider=emotionReact.ThemeProvider,useTheme=emotionReact.useTheme;
  var styled=typeof emotionStyled!=='undefined'?(emotionStyled.default||emotionStyled):undefined;
  var injectGlobal=typeof emotion!=='undefined'?emotion.injectGlobal:undefined;
  var cx=typeof emotion!=='undefined'?emotion.cx:undefined;
` : ''}  ${transpiledCode}
  if(typeof ${componentName}!=='undefined'){
    var __element=React.createElement(${componentName});
${needsMui ? `    var __previewTheme=MaterialUI.createTheme({palette:{mode:'${isDark ? 'dark' : 'light'}',background:{default:'${isDark ? '#1e1e2e' : '#fff'}'}}});
    __element=React.createElement(MaterialUI.ThemeProvider,{theme:__previewTheme},
      React.createElement(MaterialUI.CssBaseline),__element);
` : ''}    ReactDOM.createRoot(document.getElementById('root')).render(__element);
  }
}catch(e){
  __showError(e.message);
}
<\/script></body></html>`;
}

/** 3Dのプレビューで`import`できるパッケージと、その中身を置いたグローバルの名前。`three/addons/…`はTHREE_ADDONS */
const MODULE_GLOBALS: Record<string, string> = {
  three: 'THREE',
  react: 'React',
  '@react-three/fiber': 'ReactThreeFiber',
  '@react-three/drei': 'ReactThreeFiber',
};
// 左から、型だけの指定、既定の名前、名前空間の名前か名前の並び、パッケージ。行末のコメントは、そのまま残す
const THREE_IMPORT = /^[ \t]*import\s+(type\s+)?(?:(\w+)\s*,?\s*)?(?:\*\s+as\s+(\w+)|\{([^}]*)\})?\s*from\s*(['"])(three|three\/addons\/[^'"]+|react|@react-three\/(?:fiber|drei))\5;?(?=[ \t]*(?:\/\/.*|\/\*.*\*\/[ \t]*)?$)/gm;

/**
 * 3Dのコードの`import`文を、読み込み済みのグローバル（THREEとTHREE_ADDONSなど）から取り出す形に置き換える。
 * 教材には自分のプロジェクトでそのまま使える書き方を載せ、同じコードをプレビューの枠でも動かすため。
 */
export function linkThreeImports(code: string): string {
  return code.replace(THREE_IMPORT, (
    line: string, typeOnly: string | undefined, main: string | undefined, all: string | undefined, names: string | undefined, _quote: string, from: string,
  ) => {
    if (typeOnly) return '';
    if (main && from !== 'react') return line;   // 既定のエクスポートがあるのはreactだけ。ほかは、実際のプロジェクトと同じく誤りになる
    const source = MODULE_GLOBALS[from] ?? 'THREE_ADDONS';
    const whole = [main, all].filter((name) => name && name !== source).map((name) => `const ${name} = ${source};`);
    if (names === undefined) return whole.join(' ');
    const values = names.replace(/\btype\s+\w+(?:\s+as\s+\w+)?\s*,?/g, '').replace(/(\w+)\s+as\s+(\w+)/g, '$1: $2');
    return [...whole, `const {${values}} = ${source};`].join(' ');
  });
}

/** React Three Fiberで書いたコードかどうか */
export function isR3fCode(code: string): boolean {
  return /from\s*['"]@react-three\/fiber['"]/.test(code);
}

/** 3Dを描くコードかどうか（素のThree.jsか、React Three Fiber） */
export function isThreeCode(code: string): boolean {
  return /\bTHREE\b/.test(code) || /from\s*['"]three(?:\/addons\/[^'"]+)?['"]/.test(code) || isR3fCode(code);
}

/** 3Dのプレビューで動かせる言語指定。型注釈の入る`ts`や、シェルなどの断片は動かさない */
const THREE_LANGUAGES = new Set(['tsx', 'jsx', 'js', 'javascript']);

/** この言語指定で載せたコードを、3Dのプレビューで動かすかどうか */
export function canRunThree(code: string, language: string): boolean {
  return THREE_LANGUAGES.has(language.toLowerCase()) && isThreeCode(code);
}

/** `<Canvas>`を使うコンポーネントを、ブラウザがそのまま読めるスクリプトに変え、枠いっぱいに描く */
function linkR3f(code: string): string {
  // 描くのは`export default`のコンポーネント。無ければ、JSXのプレビューと同じ決め方で選ぶ
  const root = code.match(/^export\s+default\s+(?:function\s+|class\s+)?([A-Z]\w*)/m)?.[1] ?? detectComponentName(code);
  const linked = linkThreeImports(code).replace(/^export\s+(?:default\s+)?/gm, '');
  const { code: script } = transform(linked, { transforms: ['jsx', 'typescript'], jsxRuntime: 'classic', production: true });
  return `${script}\nReactDOM.createRoot(document.getElementById('root')).render(React.createElement(${root}));`;
}

// 模型のファイルを読むプレビューだけに、模型の置き場所（/models/）と、ファイルから取り出した画像（blob:）を許す。
// 外部のホストと、同じサイトのほかの場所（/api/など）への通信は、引き続き遮断する
const threeModelCsp = () => PREVIEW_CSP
  .replace(`connect-src ${PREVIEW_MOCK_API_ORIGIN}`, `connect-src ${window.location.origin}/models/ blob:`)
  .replace('img-src data: https:', 'img-src data: blob:');

/**
 * 3Dのコードをプレビュー用HTMLに変換する。素のThree.jsと、React Three Fiberのどちらも動かす
 */
export function buildThreePreviewHtml(code: string, isDark = true): string {
  const bgColor = isDark ? '#1a1a2e' : '#e8e8f0';
  const errorColor = isDark ? '#ff6b6b' : '#b91c1c';
  const isR3f = isR3fCode(code);
  let linked: string;
  try {
    linked = isR3f ? linkR3f(code) : linkThreeImports(code);
  } catch (e: unknown) {
    // 書き換えている途中の、閉じていない括弧など。何が起きたかを枠に出す
    linked = `throw new Error(${JSON.stringify(e instanceof Error ? e.message : String(e)).replace(/</g, '\\u003c')});`;
  }
  const scripts = [
    THREE_UMD_URL,
    ...(/\bTHREE_ADDONS\b/.test(linked) ? [THREE_ADDONS_URL] : []),
    ...(isR3f || /\bReact\b/.test(linked) ? [REACT_UMD_URL] : []),
    ...(isR3f ? [REACT_DOM_UMD_URL, R3F_URL] : []),
  ];
  const csp = /\bGLTFLoader\b/.test(linked) ? threeModelCsp() : PREVIEW_CSP;

  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
${STORAGE_FALLBACK_SCRIPT}
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { background: ${bgColor}; overflow: hidden; }
  canvas { display: block; width: 100%; height: 100%; }
  #root { height: 100vh; }
  /* キーボードで選んだときの印。canvasの外側の線は枠で切れるので、内側に2色で出す */
  body:has(canvas:focus-visible)::after {
    content: ''; position: fixed; inset: 0; pointer-events: none;
    border: 3px solid #1f5cdb; outline: 2px solid #fff; outline-offset: -5px;
  }
  #error { color: ${errorColor}; font-family: monospace; font-size: 13px; padding: 12px; white-space: pre-wrap; }
  /* 空のままでも余白の分だけ場所を取り、3Dの下端が枠からはみ出す。文字が入ったときだけ出す */
  #error:empty { display: none; }
</style>
</head>
<body>
<div id="error"></div>${isR3f ? '\n<div id="root"></div>' : ''}
<script>
// 名前の頭に__を付けて、動かすコードの中の関数と重ならないようにする
${REPORT_ERROR_SCRIPT}
function __showError(text) { __reportError(text); document.getElementById('error').textContent = text; }
// 下のtryに入らない例外（構文の誤り、動き始めた後の例外、Reactの描画の中の例外）を拾う。
// ResizeObserverの通知は、大きさを変えた直後に起きる無害なもの
window.addEventListener('error', function(event) {
  if (!/^ResizeObserver loop/.test(event.message)) __showError(event.message.replace(/^Uncaught /, ''));
});
// 模型の読み込みなど、待つ処理の失敗
window.addEventListener('unhandledrejection', function(event) {
  __showError(event.reason && event.reason.message ? event.reason.message : String(event.reason));
});
<\/script>
<script>
(function() {
  function __run() {
    try {
      ${BLANK_DECLARATION}
      ${linked}
    } catch(e) {
      __showError(/WebGL context/.test(e.message)
        ? '3Dの表示には、WebGLを使えるブラウザが必要です。ブラウザの設定で「グラフィック アクセラレーション」を有効にして、開き直してください。（' + e.message + '）'
        : e.message);
    }
  }
  // 本体、追加の部品の順に読み、そろってからコードを動かす
  (function load(rest) {
    if (!rest.length) { __run(); return; }
    var s = document.createElement('script');
    s.src = rest[0];
    s.onload = function() { load(rest.slice(1)); };
    s.onerror = function() { __showError('Three.jsの読み込みに失敗しました'); };
    document.head.appendChild(s);
  })(${JSON.stringify(scripts)});
})();
<\/script>
</body>
</html>`;
}

/**
 * p5.jsのスケッチ（グローバルモード）かどうか。
 * setup()とcreateCanvas()の両方があるコードだけを対象にする。
 */
export function isP5Sketch(code: string): boolean {
  return /\bfunction\s+setup\s*\(/.test(code) && /\bcreateCanvas\s*\(/.test(code);
}

/** p5プレビューのiframeに付ける属性 */
export interface P5IframeAttributes {
  sandbox: string;
  /** Permissions Policy。カメラ・マイクを使わないスケッチでは明示的に禁止する */
  allow: string;
}

/**
 * p5プレビューのiframe属性を、スケッチの内容から決める。
 *
 * - sandbox: スクリプトと同一オリジンの許可に、PNG・GIF保存のためのallow-downloadsを足す
 * - allow: カメラ・マイクは、createCapture()かgetUserMedia()を使うスケッチにだけ許す。
 *   allowを付けないだけでは、同一オリジンの枠は既定で許可されるので、使わない枠には'none'を明示する
 *   （許可そのものはブラウザが利用者に確認する）
 *
 * 画面に近づくまで読み込まない処理は、srcdocのiframeにloading="lazy"が効かないので、
 * 親側（P5Frame）で枠そのものを後からマウントして行う
 */
export function p5IframeAttributes(code: string): P5IframeAttributes {
  const usesMedia = /\bcreateCapture\s*\(|\bgetUserMedia\s*\(/.test(code);
  return {
    sandbox: 'allow-scripts allow-same-origin allow-downloads',
    allow: usesMedia ? 'camera; microphone' : "camera 'none'; microphone 'none'",
  };
}

// p5プレビュー専用のCSP。JSX用との差分:
// - 'unsafe-eval': p5.strands（シェーダーをJavaScriptで書く機能）が関数を組み立て直すために使う。
//   このiframeは学習者が書いたコードをそのままインライン実行する場所なので、許す範囲は実質変わらない
// - connect-src data: blob:: loadImage()は内部でfetchを使う。データURLと、学習者が選んだ
//   ファイル（blob:）だけを通し、外部ホストへの送信は引き続き遮断する
// - img-src: データURLとblob:だけ。JSX用と違いhttps:を許さない。p5の教材は外部の画像を読まないので、
//   画像の要求を使った外部への送信もここで止める
// - media-src: カメラ映像（mediastream:）と録音・生成した音を <video> / <audio> で扱うため
const P5_PREVIEW_CSP = `default-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; font-src data:; img-src data: blob:; media-src data: blob: mediastream:; connect-src data: blob:; base-uri 'none'`;

/**
 * p5.jsのスケッチをプレビュー用HTMLに変換する。
 *
 * -スケッチはグローバルモードのまま実行する（p5 Web Editorに貼っても同じに動く）
 * -キャンバスは枠に収まるよう縮小表示する（拡大はしない）。マウス座標はp5が表示倍率を見て補正する
 * -動き続ける表示には止める手段が要る（WCAG 2.2.2）。一時停止・最初から・PNG保存を下部に置く
 * -画面外に出たら自動で止める。1ページに複数のスケッチを置いてもCPUを使い続けない
 */
export function buildP5PreviewHtml(code: string, isDark = true): string {
  const bg = isDark ? '#16161e' : '#ececf0';
  const fg = isDark ? '#cdd6f4' : '#3f3f46';
  const barBg = isDark ? '#1e1e2e' : '#f4f4f5';
  const border = isDark ? '#45475a' : '#d4d4d8';
  const danger = isDark ? '#f38ba8' : '#b91c1c';
  const hasBlanks = /\b___\b/.test(code);
  // キー入力を使うスケッチだけ、矢印キーとスペースでページが動かないようにする。
  // 使わないスケッチで止めると、キャンバスを押したあとページをキーで動かせなくなる
  const usesKeys = /\b(keyPressed|keyReleased|keyTyped|keyIsDown|keyIsPressed|keyCode|key)\b/.test(code);
  // 指でなぞる操作を使わないスケッチは、キャンバスの上をなぞってもページが動くようにする。
  // p5はキャンバスにtouch-action: noneを付けるので、何もしないとスマホでページが動かなくなる
  const usesDrag = /\b(mouseDragged|mouseIsPressed|touches|touchStarted|touchMoved|touchEnded|orbitControl)\b/.test(code);
  // インラインスクリプトに埋め込むので、HTMLパーサーがスクリプトの終わりと誤認する並びを崩す
  const safeCode = code.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');

  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${P5_PREVIEW_CSP}">
${STORAGE_FALLBACK_SCRIPT}
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; overflow: hidden; }
  body { background: ${bg}; color: ${fg}; font: 12px/1.4 system-ui, sans-serif; display: flex; flex-direction: column; }
  main { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; padding: 4px; }
  canvas { display: block; flex-shrink: 0; }
  main input, main button, main select { font: inherit; max-width: 100%; }
  a { color: inherit; }
  table { font: inherit; color: inherit; }
  #__bar { flex-shrink: 0; display: flex; gap: 4px; justify-content: flex-end; padding: 3px 4px; background: ${barBg}; border-top: 1px solid ${border}; }
  #__bar button { font: inherit; color: ${fg}; background: transparent; border: 1px solid ${border}; border-radius: 4px; padding: 2px 8px; cursor: pointer; }
  #__bar button:hover { background: ${border}; }
  #__bar button:focus-visible { outline: 2px solid ${fg}; outline-offset: 1px; }
  #__bar button[hidden] { display: none; }
  main:focus { outline: none; }${usesDrag ? '' : `
  main canvas { touch-action: pan-x pan-y pinch-zoom !important; }`}
  main:focus-visible { outline: 2px solid ${fg}; outline-offset: -2px; }
  #__error { display: none; flex-shrink: 0; margin: 0; padding: 8px 10px; max-height: 45%; overflow: auto; font: 12px/1.5 ui-monospace, monospace; white-space: pre-wrap; color: ${danger}; background: ${barBg}; border-top: 1px solid ${border}; }
  #__error.hint { color: ${fg}; font-family: system-ui, sans-serif; }
</style>
</head>
<body>
<main tabindex="0" aria-label="スケッチ。キーで操作するスケッチは、ここを選んでからキーを押す"></main>
<pre id="__error" role="status"></pre>
<div id="__bar">
  <button type="button" id="__media" hidden>カメラ・マイクを止める</button>
  <button type="button" id="__toggle">一時停止</button>
  <button type="button" id="__restart">最初から</button>
  <button type="button" id="__save">PNG保存</button>
</div>
<script>
var __hasBlanks = ${hasBlanks ? 'true' : 'false'};
var __failed = false;
${REPORT_ERROR_SCRIPT}
function __showError(message) {
  if (__failed) return;
  __failed = true;
  __reportError(message);
  var el = document.getElementById('__error');
  var text = String(message).replace(/^Uncaught /, '');
  if (__hasBlanks) {
    el.className = 'hint';
    el.textContent = '空欄（___）を埋めるとスケッチが動きます。\\nいまのエラー: ' + text;
  } else {
    el.textContent = 'Error: ' + text;
  }
  el.style.display = 'block';
  // draw()の中のエラーは毎フレーム起きるので、1回出したら止める
  try { if (typeof noLoop === 'function') noLoop(); } catch (e) {}
}
// スケッチが作った音声の処理系（Web Audio）を覚えておく。一時停止と画面外で音も止めるため。
// draw()を止めても音は鳴り続ける（WCAG 1.4.2: 3秒を超えて鳴る音は止められること）
var __audioContexts = [];
['AudioContext', 'webkitAudioContext'].forEach(function (name) {
  var Original = window[name];
  if (typeof Original !== 'function') return;
  window[name] = class extends Original {
    constructor(options) {
      super(options);
      __audioContexts.push(this);
    }
  };
});
// スケッチが取得したカメラ・マイクの入力を覚えておく。操作バーから止められるようにするため。
// 描画を止めても入力は止まらず、ブラウザのカメラ・マイクの表示も点いたままになる
var __mediaStreams = [];
var __onMediaChange = function () {};
// 「止める」を押した回数。押す前に始まった取得が後から届いたら、その入力もすぐ止める
// （許可の確認とcreateCapture()で2回取得するスケッチでは、2回目が押したあとに届くことがある）
var __mediaGeneration = 0;
// 許可を待っている取得の数。待っているあいだも止めるボタンを出し、許可のあとで点かないようにする
var __mediaPending = 0;
if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
  var __getUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = function (constraints) {
    var generation = __mediaGeneration;
    __mediaPending += 1;
    __onMediaChange();
    var settle = function () {
      __mediaPending -= 1;
      __onMediaChange();
    };
    return __getUserMedia(constraints).then(function (stream) {
      settle();
      if (generation !== __mediaGeneration) {
        stream.getTracks().forEach(function (track) { track.stop(); });
        return stream;
      }
      __mediaStreams.push(stream);
      stream.getTracks().forEach(function (track) { track.addEventListener('ended', function () { __onMediaChange(); }); });
      __onMediaChange();
      return stream;
    }, function (error) {
      settle();
      throw error;
    });
  };
}
// p5.jsは読み込まれた時点で、エラー文の翻訳ファイルを相対パスとCDNから取りにいく。
// どちらもこの枠のCSPが遮断するので、コンソールに違反の記録が残るだけになる。
// 翻訳はFriendly Error System用で、この枠では使わないので、取りにいく前に断る
var __fetch = window.fetch;
window.fetch = function (input) {
  var url = typeof input === 'string' ? input : (input && input.url) || '';
  if ((url.indexOf('./') === 0 && url.slice(-5) === '.json' && url.indexOf('/', 2) === -1) || url.indexOf('/translations/') !== -1) {
    return Promise.reject(new Error('translation skipped'));
  }
  return __fetch.apply(this, arguments);
};
window.addEventListener('error', function (ev) { __showError(ev.message); });
window.addEventListener('unhandledrejection', function (ev) {
  __showError(ev.reason && ev.reason.message ? ev.reason.message : ev.reason);
});
<\/script>
<script src="${P5_URL}" onerror="__showError('p5.jsの読み込みに失敗しました。ページを再読み込みしてください。')"><\/script>
<script>
// Friendly Error Systemはコンソールに出すだけで、この枠では読めない。検査の負荷だけ残るので切る
if (typeof p5 !== 'undefined') p5.disableFriendlyErrors = true;
// スケッチ自身がnoLoop()で止めたのか、この枠が一時停止や画面外で止めたのかを区別する。
// 区別しないと、画面に戻ったときにloop()を呼んで、静止画のスケッチまで回し続けてしまう
var __wantLoop = true;
var __internalCall = false;
// 枠（一時停止ボタンか画面外）が止めているあいだは、スケッチがloop()を呼んでも動かさない。
// 動かすと、クリックでloop()するスケッチが、一時停止中でも動き出す
var __framePaused = false;
if (typeof p5 !== 'undefined') {
  var __noLoop = p5.prototype.noLoop;
  var __loop = p5.prototype.loop;
  p5.prototype.noLoop = function () {
    if (!__internalCall) __wantLoop = false;
    return __noLoop.apply(this, arguments);
  };
  p5.prototype.loop = function () {
    if (!__internalCall) {
      __wantLoop = true;
      if (__framePaused) return;
    }
    return __loop.apply(this, arguments);
  };
}
${BLANK_DECLARATION}
<\/script>
<script>
${safeCode}
<\/script>
<script>
(function () {
  var userPaused = false;
  var visible = true;
  var toggle = document.getElementById('__toggle');
  function canvasEl() { return document.querySelector('main canvas') || document.querySelector('canvas'); }
  function applyAudio(stopped) {
    __audioContexts.forEach(function (ctx) {
      try {
        if (ctx.state === 'closed') return;
        if (stopped && ctx.state === 'running') {
          ctx.__pausedByFrame = true;
          ctx.suspend().catch(function () {});
        } else if (!stopped && ctx.__pausedByFrame) {
          ctx.__pausedByFrame = false;
          ctx.resume().catch(function () {});
        }
      } catch (e) {}
    });
  }
  function apply() {
    __framePaused = userPaused || !visible;
    applyAudio(__framePaused);
    if (__failed || typeof loop !== 'function') return;
    __internalCall = true;
    try {
      if (userPaused || !visible) noLoop();
      else if (__wantLoop) loop();
    } catch (e) {}
    __internalCall = false;
  }
  // マウスが枠の外へ出たら、スケッチにも外へ出たと伝える。p5は枠の外の動きを受け取らないので、
  // 何もしないとmouseXとmouseYが最後の位置に残り、「マウスが枠の中にあるあいだは追う、
  // 外なら自動で動く」スケッチが、出た位置で止まったままになる
  // 遠く離れた座標を渡すと、map(mouseX, ...)で刻みを決めるループが固まるので、出た位置のすぐ外にする
  document.documentElement.addEventListener('mouseleave', function (ev) {
    var x = ev.clientX, y = ev.clientY, w = window.innerWidth, h = window.innerHeight;
    if (Math.min(x, w - x) < Math.min(y, h - y)) x = x < w / 2 ? -1 : w + 1;
    else y = y < h / 2 ? -1 : h + 1;
    var away = { clientX: x, clientY: y, bubbles: true };
    window.dispatchEvent(typeof PointerEvent === 'function' ? new PointerEvent('pointermove', away) : new MouseEvent('mousemove', away));
  });
  // 操作バーへの押下やキー入力を、スケッチに渡さない。渡すと、クリックで描き直すスケッチで
  // 「PNG保存」を押した瞬間に描き直しが始まり、空の絵が保存されていた
  ['mousedown', 'mouseup', 'click', 'dblclick', 'wheel', 'pointerdown', 'pointerup', 'touchstart', 'touchend'].forEach(function (type) {
    document.getElementById('__bar').addEventListener(type, function (ev) { ev.stopPropagation(); });
    document.getElementById('__error').addEventListener(type, function (ev) { ev.stopPropagation(); });
  });
  // キーはボタンを押すEnterとスペースだけ止める。矢印キーや文字キーまで止めると、
  // Tabで操作バーに来た人がゲームを操作できなくなる
  ['keydown', 'keyup', 'keypress'].forEach(function (type) {
    document.getElementById('__bar').addEventListener(type, function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') ev.stopPropagation();
    });
  });
  // カメラ・マイクを使っているあいだと、許可を待っているあいだだけ、止めるボタンを出す
  var mediaButton = document.getElementById('__media');
  __onMediaChange = function () {
    var live = __mediaStreams.some(function (stream) {
      return stream.getTracks().some(function (track) { return track.readyState === 'live'; });
    });
    mediaButton.hidden = !live && __mediaPending === 0;
  };
  __onMediaChange();
  mediaButton.addEventListener('click', function () {
    __mediaGeneration += 1;
    __mediaStreams.forEach(function (stream) {
      stream.getTracks().forEach(function (track) { track.stop(); });
    });
    __mediaStreams = [];
    __onMediaChange();
  });
  function setPaused(paused) {
    userPaused = paused;
    toggle.textContent = userPaused ? '再生' : '一時停止';
    apply();
  }
  toggle.addEventListener('click', function () { setPaused(!userPaused); });
  document.getElementById('__restart').addEventListener('click', function () { location.reload(); });
  document.getElementById('__save').addEventListener('click', function () {
    var c = canvasEl();
    if (!c) return;
    if (typeof saveCanvas === 'function') { saveCanvas('sketch', 'png'); return; }
    var a = document.createElement('a');
    a.download = 'sketch.png';
    a.href = c.toDataURL('image/png');
    a.click();
  });
  // 矢印キーとスペースは、キーで操作するスケッチのあいだだけページを動かさない
  if (${usesKeys ? 'true' : 'false'}) window.addEventListener('keydown', function (ev) {
    var tag = ev.target && ev.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].indexOf(ev.key) !== -1) ev.preventDefault();
  });
  // キャンバスを枠に収める。p5がstyleに書いた大きさ（= createCanvasの指定）を基準に縮小だけする
  var baseW = 0, baseH = 0, lastW = '', lastH = '';
  function fit() {
    var c = canvasEl();
    if (!c || typeof width === 'undefined' || !width) return;
    var main = document.querySelector('main');
    if (c.style.width !== lastW || c.style.height !== lastH) { baseW = width; baseH = height; }
    var others = 0;
    for (var i = 0; i < main.children.length; i++) {
      var child = main.children[i];
      if (child !== c && !child.contains(c) && child.offsetParent !== null && getComputedStyle(child).position !== 'absolute') others += child.offsetHeight + 6;
    }
    var availW = main.clientWidth - 8;
    var availH = main.clientHeight - 8 - others;
    var scale = Math.min(1, availW / baseW, availH / baseH);
    if (!(scale > 0)) scale = 1;
    lastW = Math.floor(baseW * scale) + 'px';
    lastH = Math.floor(baseH * scale) + 'px';
    if (c.style.width !== lastW) c.style.width = lastW;
    if (c.style.height !== lastH) c.style.height = lastH;
  }
  // 通知が届く前にスケッチがparent()で別の要素へ入れた部品は動かさない（bodyに残っているものだけ移す）
  // createSlider()などの部品はbodyの末尾に足される。操作バーの下に隠れないよう、キャンバスと同じ枠へ移す
  new MutationObserver(function (records) {
    var main = document.querySelector('main');
    records.forEach(function (r) {
      r.addedNodes.forEach(function (n) {
        if (n.nodeType === 1 && n.parentNode === document.body && n.tagName !== 'SCRIPT' && n.tagName !== 'MAIN' && !n.id.startsWith('__') && n.style.position !== 'absolute') main.appendChild(n);
      });
    });
  }).observe(document.body, { childList: true });
  setInterval(fit, 250);
  window.addEventListener('resize', fit);
  window.addEventListener('load', function () { setTimeout(fit, 0); apply(); });
  // 最初の1フレームが描けたら、親ページに知らせる。親は、書き換えたスケッチが固まらずに動いたことを
  // これで知る（固まる下書きを次に開いたとき自動で実行しないため）。
  // 動きを減らす設定の人には、1フレーム描いたところで止めて「再生」で始めてもらう（WCAG 2.3.3）
  var firstFrame = setInterval(function () {
    if (typeof frameCount !== 'number' || frameCount < 1) return;
    clearInterval(firstFrame);
    try { parent.postMessage({ type: 'p5-preview-alive' }, '*'); } catch (e) {}
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(true);
  }, 50);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
      apply();
    }).observe(document.documentElement);
  }
})();
<\/script>
</body>
</html>`;
}

/**
 * Markdown をプレビュー用HTMLに変換する
 */
export function buildMarkdownPreviewHtml(markdown: string, isDark = false): string {
  const jsonContent = JSON.stringify(markdown).replace(/<\//g, '<\\/');
  const bg = isDark ? '#1e1e2e' : '#fff';
  const fg = isDark ? '#cdd6f4' : '#24292f';
  const borderColor = isDark ? '#45475a' : '#d0d7de';
  const codeBg = isDark ? '#313244' : '#f6f8fa';
  const blockquoteColor = isDark ? '#a6adc8' : '#57606a';
  const linkColor = isDark ? '#89b4fa' : '#0969da';
  const thBg = isDark ? '#313244' : '#f6f8fa';
  const errorColor = isDark ? '#f38ba8' : '#cf222e';
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${PREVIEW_CSP}">
<style>
  * { margin: 0; box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; padding: 16px; color: ${fg}; background: ${bg}; font-size: 14px; line-height: 1.6; }
  h1 { font-size: 1.8em; border-bottom: 1px solid ${borderColor}; padding-bottom: 0.3em; margin-bottom: 16px; }
  h2 { font-size: 1.4em; border-bottom: 1px solid ${borderColor}; padding-bottom: 0.3em; margin: 24px 0 16px; }
  h3 { font-size: 1.15em; margin: 24px 0 16px; }
  p { margin: 0 0 16px; }
  ul, ol { padding-left: 2em; margin: 0 0 16px; }
  li { margin: 4px 0; }
  code { background: ${codeBg}; padding: 0.2em 0.4em; border-radius: 3px; font-size: 0.9em; }
  pre { background: ${codeBg}; padding: 16px; border-radius: 6px; overflow-x: auto; margin: 0 0 16px; }
  pre code { background: none; padding: 0; }
  blockquote { border-left: 4px solid ${borderColor}; padding: 0 16px; color: ${blockquoteColor}; margin: 0 0 16px; }
  a { color: ${linkColor}; text-decoration: none; }
  a:hover { text-decoration: underline; }
  table { border-collapse: collapse; width: 100%; margin: 0 0 16px; }
  th, td { border: 1px solid ${borderColor}; padding: 6px 13px; }
  th { background: ${thBg}; font-weight: 600; }
  hr { border: none; border-top: 1px solid ${borderColor}; margin: 24px 0; }
  strong { font-weight: 600; }
  em { font-style: italic; }
  #error { color: ${errorColor}; font-family: monospace; font-size: 13px; padding: 12px; }
</style>
${LINK_NOTE_SCRIPT}
</head>
<body>
<div id="content"></div>
<script>
function parseMarkdown(md) {
  return md
    .replace(/^### (.*$)/gm, '<h3>$1</h3>')
    .replace(/^## (.*$)/gm, '<h2>$1</h2>')
    .replace(/^# (.*$)/gm, '<h1>$1</h1>')
    .replace(/^---$/gm, '<hr>')
    .replace(/\\*\\*(.+?)\\*\\*/g, '<strong>$1</strong>')
    .replace(/\\*(.+?)\\*/g, '<em>$1</em>')
    .replace(/\`\`\`([\\s\\S]*?)\`\`\`/g, '<pre><code>$1</code></pre>')
    .replace(/\`(.+?)\`/g, '<code>$1</code>')
    .replace(/^> (.*$)/gm, '<blockquote><p>$1</p></blockquote>')
    .replace(/\\[([^\\]]+)\\]\\(([^)]+)\\)/g, '<a href="$2">$1</a>')
    .replace(/^- (.*$)/gm, '<li>$1</li>')
    .replace(/(<li>.*<\\/li>)/s, '<ul>$1</ul>')
    .replace(/^(?!<[hupblo]|<\\/|<li|<hr|$)(.*$)/gm, '<p>$1</p>')
    .replace(/<p><\\/p>/g, '');
}
try {
  document.getElementById('content').innerHTML = parseMarkdown(${jsonContent});
} catch(e) {
  document.getElementById('content').innerHTML = '<div id="error">' + e.message + '</div>';
}
<\/script>
</body>
</html>`;
}

/**
 * ターミナル風のコマンド/設定ファイル表示
 */
export function buildTerminalPreviewHtml(text: string, isDark = true): string {
  const jsonContent = JSON.stringify(text).replace(/<\//g, '<\\/');
  const bg = isDark ? '#1e1e2e' : '#fafafa';
  const textColor = isDark ? '#cdd6f4' : '#333';
  // AA 4.5:1 の実測値。旧 #6c7086 は #1e1e2e 上で 3.36、旧 #999 は #fafafa 上で 2.73 だった
  const commentColor = isDark ? '#8a8fa8' : '#6a737d';
  const commandColor = isDark ? '#89b4fa' : '#0550ae';
  const flagColor = isDark ? '#f9e2af' : '#953800';
  const stringColor = isDark ? '#a6e3a1' : '#0a3069';
  const keyColor = isDark ? '#cba6f7' : '#8250df';
  const bracketColor = isDark ? '#f9e2af' : '#953800';
  const promptColor = isDark ? '#a6e3a1' : '#1a7f37';
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${PREVIEW_CSP}">
<style>
  * { margin: 0; box-sizing: border-box; }
  body { font-family: 'SF Mono', 'Cascadia Code', 'Fira Code', Consolas, monospace; background: ${bg}; color: ${textColor}; padding: 16px; font-size: 13px; line-height: 1.7; }
  .comment { color: ${commentColor}; font-style: italic; }
  .command { color: ${commandColor}; }
  .flag { color: ${flagColor}; }
  .string { color: ${stringColor}; }
  .key { color: ${keyColor}; }
  .value { color: ${stringColor}; }
  .bracket { color: ${bracketColor}; }
  .prompt { color: ${promptColor}; }
  .line { margin: 1px 0; white-space: pre-wrap; }
</style>
</head>
<body>
<div id="terminal"></div>
<script>
function render(text) {
  return text.split('\\n').map(function(line) {
    var t = line.trimStart();
    if (!t) return '<div class="line">&nbsp;</div>';
    if (t.startsWith('#')) return '<div class="line comment">' + line + '</div>';
    if (t.startsWith('//')) return '<div class="line comment">' + line + '</div>';
    if (t.match(/^"[^"]+"\s*:/)) {
      return '<div class="line">' + line.replace(/"([^"]+)"\s*:/, '<span class="key">"$1"</span>:') + '</div>';
    }
    if (t.match(/^(tmux|git|claude|npm|npx|cd|mkdir|touch|echo|cat|curl|brew|apt|sudo|ssh|gh|node|pnpm)\\b/)) {
      var parts = t.split(' ');
      var cmd = t.startsWith('tmux') || t.startsWith('git') ? parts.slice(0,2).join(' ') : parts[0];
      var rest = parts.slice(t.startsWith('tmux') || t.startsWith('git') ? 2 : 1).map(function(p) {
        if (p.startsWith('-')) return '<span class="flag">' + p + '</span>';
        if (p.startsWith('"') || p.startsWith("'")) return '<span class="string">' + p + '</span>';
        return p;
      }).join(' ');
      return '<div class="line"><span class="prompt">$ </span><span class="command">' + cmd + '</span> ' + rest + '</div>';
    }
    if (t.match(/^set(-option)?\\s/)) {
      return '<div class="line"><span class="command">' + t.split(' ')[0] + '</span> ' + t.split(' ').slice(1).join(' ') + '</div>';
    }
    if (t.match(/^[a-zA-Z_-]+:/)) {
      return '<div class="line">' + line.replace(/^(\\s*)([a-zA-Z_-]+):/, '$1<span class="key">$2</span>:') + '</div>';
    }
    if (t.match(/^[{}\\[\\]]/)) return '<div class="line bracket">' + line + '</div>';
    return '<div class="line">' + line + '</div>';
  }).join('');
}
document.getElementById('terminal').innerHTML = render(${jsonContent});
<\/script>
</body>
</html>`;
}

/**
 * JSON設定ファイルのバリデーション付きプレビュー
 */
export function buildConfigPreviewHtml(config: string, isDark = true): string {
  const embed = (text: string) => JSON.stringify(text).replace(/<\//g, '<\\/');
  const jsonContent = embed(config);
  const isJson = looksLikeJson(config);
  const withoutComments = embed(stripJsonComments(config));
  const bg = isDark ? '#1e1e2e' : '#fafafa';
  const textColor = isDark ? '#cdd6f4' : '#333';
  const validBg = isDark ? '#1e3a2f' : '#dafbe1';
  const validColor = isDark ? '#a6e3a1' : '#1a7f37';
  const validBorder = isDark ? '#2d5a3f' : '#aceebb';
  const invalidBg = isDark ? '#3a1e1e' : '#ffebe9';
  const invalidColor = isDark ? '#f38ba8' : '#cf222e';
  const invalidBorder = isDark ? '#5a2d2d' : '#ffcecb';
  const keyColorVal = isDark ? '#cba6f7' : '#8250df';
  const stringColorVal = isDark ? '#a6e3a1' : '#0a3069';
  const numberColor = isDark ? '#fab387' : '#953800';
  const booleanColor = isDark ? '#89b4fa' : '#0550ae';
  // commentColor と同じ理由で AA を満たす値に寄せる
  const nullColor = isDark ? '#8a8fa8' : '#6a737d';
  const bracketColorVal = isDark ? '#f9e2af' : '#953800';
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${PREVIEW_CSP}">
<style>
  * { margin: 0; box-sizing: border-box; }
  body { font-family: 'SF Mono', Consolas, monospace; background: ${bg}; color: ${textColor}; padding: 16px; font-size: 13px; line-height: 1.6; }
  .status { padding: 8px 12px; border-radius: 6px; margin-bottom: 12px; font-size: 12px; }
  .valid { background: ${validBg}; color: ${validColor}; border: 1px solid ${validBorder}; }
  .invalid { background: ${invalidBg}; color: ${invalidColor}; border: 1px solid ${invalidBorder}; }
  .hint { background: ${isDark ? '#313244' : '#f4f4f5'}; color: ${textColor}; border: 1px solid ${isDark ? '#45475a' : '#e4e4e7'}; }
  .key { color: ${keyColorVal}; }
  .string { color: ${stringColorVal}; }
  .number { color: ${numberColor}; }
  .boolean { color: ${booleanColor}; }
  .null { color: ${nullColor}; }
  .bracket { color: ${bracketColorVal}; }
  pre { white-space: pre-wrap; }
</style>
</head>
<body>
<div id="status"></div>
<pre id="output"></pre>
<script>
var raw = ${jsonContent};
var hasBlanks = ${/\b___\b/.test(config)};
function show(kind, text) {
  var el = document.createElement('div');
  el.className = 'status ' + kind;
  el.textContent = text;
  document.getElementById('status').appendChild(el);
}
function escapeHtml(text) { return text.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function wrap(name, text) { return '<span class="' + name + '">' + escapeHtml(text) + '</span>'; }
// 文字列・数値・真偽値・括弧に色を付ける。文字列は丸ごと1つとして読むので、時刻やURLの途中は塗らない
function highlight(text) {
  var out = '', last = 0, m;
  var token = /("(?:\\\\.|[^"\\\\])*")(\\s*:)?|(\\b(?:true|false)\\b)|(\\bnull\\b)|(-?\\b\\d+(?:\\.\\d+)?\\b)|([{}\\[\\]])/g;
  while ((m = token.exec(text))) {
    out += escapeHtml(text.slice(last, m.index));
    if (m[1]) out += wrap(m[2] ? 'key' : 'string', m[1]) + (m[2] || '');
    else out += wrap(m[3] ? 'boolean' : m[4] ? 'null' : m[5] ? 'number' : 'bracket', m[0]);
    last = m.index + m[0].length;
  }
  return out + escapeHtml(text.slice(last));
}
if (${isJson}) {
  try {
    var formatted = JSON.stringify(JSON.parse(${withoutComments}), null, 2);
    show('valid', '\\u2713 JSONとして読めます');
    document.getElementById('output').innerHTML = highlight(formatted);
  } catch(e) {
    if (hasBlanks) show('hint', '空欄（___）を埋めると、JSONとして読めるかを確かめます');
    else show('invalid', '\\u2717 JSONとして読めません: ' + e.message);
    document.getElementById('output').textContent = raw;
  }
} else {
  // TOML・YAML・コードなど。JSONの決まりでは調べず、書いたとおりに出す
  if (hasBlanks) show('hint', '空欄（___）が残っています');
  document.getElementById('output').textContent = raw;
}
<\/script>
</body>
</html>`;
}

/**
 * デバウンス付きプレビュー生成フック
 */
export function useDebouncedPreview(
  code: string,
  css: string,
  canPreview: boolean,
  delay = 300,
  isDark = false,
  libs?: readonly PreviewLib[],
): string {
  const [previewHtml, setPreviewHtml] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  // 配列 identity での再ビルドを避けるため中身で比較する
  const libsKey = libs?.join(',') ?? '';

  const build = useCallback(() => {
    if (!canPreview) {
      setPreviewHtml('');
      return;
    }
    setPreviewHtml(buildPreviewHtml(code, css, isDark, libsKey ? (libsKey.split(',') as PreviewLib[]) : undefined));
  }, [code, css, canPreview, isDark, libsKey]);

  // 初回即時実行
  useEffect(() => {
    build();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 以降はデバウンス
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(build, delay);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [build, delay]);

  return previewHtml;
}
