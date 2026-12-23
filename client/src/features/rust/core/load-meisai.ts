// テスト用。画面ではuseMeisaiが、同じwasmを配信元から読み込む。
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { initSync } from "@tutorials/rust/meisai/docs/pkg/meisai.js";

const WASM = resolve(
  import.meta.dirname,
  "../../../../../tutorials/rust/meisai/docs/pkg/meisai_bg.wasm",
);

/** 明細アプリのwasmを、ファイルから読み込む */
export function loadMeisai(): void {
  initSync({ module: readFileSync(WASM) });
}
