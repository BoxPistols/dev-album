// テスト用。画面ではloadKoshinが、同じwasmを配信元から読み込む。
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { startKoshin } from "./koshin";

const FOLDER = resolve(
  import.meta.dirname,
  "../../../../../tutorials/go/demo/web",
);

/** 見本のwasmを、ファイルから読み込む */
export async function readKoshin() {
  await import(/* @vite-ignore */ `${FOLDER}/wasm_exec.js`);
  return startKoshin((imports) =>
    WebAssembly.instantiate(readFileSync(`${FOLDER}/koshin.wasm`), imports),
  );
}
