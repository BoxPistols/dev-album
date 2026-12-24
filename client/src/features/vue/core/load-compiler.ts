import type { SfcCompiler } from "./compile";
import { vendorUrl } from "./preview-html";

declare global {
  interface Window {
    VueCompilerSfc?: SfcCompiler;
  }
}

let loading: Promise<SfcCompiler> | null = null;

/**
 * .vueの変換プログラムを、はじめて要るときに1度だけ読み込む。
 * 大きいので、アプリのJavaScriptには含めない。失敗したときは、次に呼ばれたら読み直す。
 */
export function loadCompiler(): Promise<SfcCompiler> {
  if (window.VueCompilerSfc) return Promise.resolve(window.VueCompilerSfc);
  loading ??= new Promise<SfcCompiler>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      loading = null;
      script.remove();
      reject(new Error("failed to load @vue/compiler-sfc"));
    };
    script.src = vendorUrl("compiler");
    script.async = true;
    script.onload = () =>
      window.VueCompilerSfc ? resolve(window.VueCompilerSfc) : fail();
    script.onerror = fail;
    document.head.append(script);
  });
  return loading;
}
