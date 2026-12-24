import { frameCsp, inlineJson, inlineScript } from "@/features/nextjs/ui/page-html";
import { STORAGE_FALLBACK_SCRIPT } from "@/lib/storage-fallback";
import type { PageConfig } from "../types";

interface PageHtmlOptions {
  id: string;
  config: PageConfig;
  /** 先に読み込むファイル。srcなら/vendor/のURL、codeなら中身 */
  libs: readonly ({ src: string } | { code: string })[];
  runtime: string;
}

const escapeStyle = (css: string) => css.replace(/<\/style/gi, "<\\/style");

/** 画面のiframeのHTML。Viteのindex.htmlと同じく、<div id="root">に表示する */
export function pageHtml({ id, config, libs, runtime }: PageHtmlOptions): string {
  const failed = `parent.postMessage(${inlineJson({ nextlab: id, failed: true })},"*")`;
  const vendor = libs.flatMap((lib) => ("src" in lib ? [lib.src] : []))[0];
  const scripts = libs
    .map((lib) => ("src" in lib ? `<script src="${lib.src}" onerror='${failed}'></script>` : inlineScript(lib.code)))
    .join("");
  const styles = [
    `<style id="lab-base">${escapeStyle(config.baseCss)}</style>`,
    ...config.modules.flatMap(({ css }) => (css ? `<style>${escapeStyle(css)}</style>` : [])),
    config.tailwindCss && `<style type="text/tailwindcss">${escapeStyle(config.tailwindCss)}</style>`,
  ].join("");
  return `<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${frameCsp(vendor)}"><meta name="viewport" content="width=device-width">${styles}</head><body><div id="root"></div>${STORAGE_FALLBACK_SCRIPT}${scripts}${inlineScript(
    `window.__REACT_LAB__=${inlineJson({ id, config })}`,
  )}${inlineScript(runtime)}</body></html>`;
}
