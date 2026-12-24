import type { PageConfig } from "../runtime/browser/index";

/** 画面とサーバーの枠のHTML。外への通信は、CSPですべて止める */

/** 読み込んでよいのは、このサイトの/vendor/にあるスクリプトと、枠の中に書いた物だけ */
export const FRAME_CSP = [
  "default-src 'none'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:",
  "style-src 'unsafe-inline'",
  "img-src data: blob:",
  "worker-src blob:",
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join("; ");

/** 文の途中で</script>が現れて、タグが閉じるのを防ぐ */
const inlineScript = (code: string) => `<script>${code.replace(/<\/script/gi, "<\\/script")}</script>`;
const inlineJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

interface PageHtmlOptions {
  id: string;
  config: PageConfig;
  /** Reactのファイル。inlineなら中身、そうでなければ/vendor/のURL */
  react: string;
  runtime: string;
  inline?: boolean;
}

export function pageHtml({ id, config, react, runtime, inline }: PageHtmlOptions): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${FRAME_CSP}"></head><body>${
    inline ? inlineScript(react) : `<script src="${react}" onerror='parent.postMessage(${inlineJson({ nextlab: id, failed: true })},"*")'></script>`
  }${inlineScript(`window.__NEXTLAB_PAGE__=${inlineJson({ id, config })}`)}${inlineScript(runtime)}</body></html>`;
}

interface ServerHtmlOptions {
  id: string;
  reactUrl: string;
  runtime: string;
}

/**
 * サーバーのまねを動かすWorkerの置き場所。見えないiframeの中で作り、枠のCSPをWorkerにも効かせる。
 * 枠は、親とWorkerのあいだの受け渡しだけを行う。親ではない所から届いた物は渡さない。
 */
export function serverHtml({ id, reactUrl, runtime }: ServerHtmlOptions): string {
  const worker = `importScripts(${JSON.stringify(reactUrl)});\n${runtime}`;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${FRAME_CSP}"></head><body>${inlineScript(
    `const id=${inlineJson(id)};
const worker=new Worker(URL.createObjectURL(new Blob([${inlineJson(worker)}],{type:"text/javascript"})));
worker.onerror=()=>parent.postMessage({nextlab:id,failed:true},"*");
worker.onmessage=(event)=>parent.postMessage({nextlab:id,message:event.data},"*");
addEventListener("message",(event)=>{if(event.source===parent&&event.data?.nextlab===id)worker.postMessage(event.data.message)});
parent.postMessage({nextlab:id,opened:true},"*");`,
  )}</body></html>`;
}
