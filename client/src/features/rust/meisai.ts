// Rustで書いた明細アプリ（tutorials/rust/meisai）を読み込んで呼ぶ。
// meisai.wasmは`pnpm build:rust`で作る。
import wasmUrl from "./meisai.wasm?url";

export interface MeisaiTotal {
  name: string;
  yen: number;
}

export interface MeisaiReport {
  ok: true;
  count: number;
  /** 読めずに飛ばした行の番号 */
  skipped: number[];
  months: MeisaiTotal[];
  shops: MeisaiTotal[];
  recurring: { shop: string; yen: number; months: number }[];
}

export type MeisaiResult = MeisaiReport | { ok: false; message: string };

export interface MeisaiExports {
  memory: WebAssembly.Memory;
  meisai_alloc(len: number): number;
  meisai_analyze(ptr: number, len: number): bigint;
  meisai_free(ptr: number, len: number): void;
}

/** 明細の文字列をRustに渡し、集計の結果を受け取る */
export function analyzeWith(rust: MeisaiExports, text: string): MeisaiResult {
  const input = new TextEncoder().encode(text);
  if (input.length === 0) return { ok: false, message: "明細が空です" };
  const inputPtr = rust.meisai_alloc(input.length) >>> 0;
  if (inputPtr === 0) return { ok: false, message: "明細が大きすぎます" };
  new Uint8Array(rust.memory.buffer).set(input, inputPtr);

  const packed = BigInt.asUintN(
    64,
    rust.meisai_analyze(inputPtr, input.length),
  );
  const ptr = Number(packed >> 32n);
  const length = Number(packed & 0xffffffffn);
  // 集計中にメモリが広がるとbufferが作り直されるので、呼んだあとに取り直す
  const json = new TextDecoder().decode(
    new Uint8Array(rust.memory.buffer, ptr, length),
  );
  rust.meisai_free(inputPtr, input.length);
  rust.meisai_free(ptr, length);
  return JSON.parse(json) as MeisaiResult;
}

let loading: Promise<MeisaiExports> | null = null;

export async function analyze(text: string): Promise<MeisaiResult> {
  loading ??= fetch(wasmUrl)
    .then((response) => {
      if (!response.ok) throw new Error(`wasm: ${response.status}`);
      return response.arrayBuffer();
    })
    .then((bytes) => WebAssembly.instantiate(bytes))
    .then(({ instance }) => instance.exports as unknown as MeisaiExports);
  try {
    return analyzeWith(await loading, text);
  } catch (error) {
    // 読み込みの失敗を残すと、通信が戻っても使えないままになる
    loading = null;
    throw error;
  }
}

/** カード会社の明細はShift_JISのことが多い。UTF-8として読めなければShift_JISで読む */
export function decodeCsv(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("shift_jis").decode(bytes);
  }
}

/** 架空の明細 */
export const SAMPLE_CSV = `日付,店名,金額
2026-09-03,動画見放題,990
2026-09-05,スーパーみどり,4280
2026-09-12,ジム駅前,7700
2026-09-18,クラウド保存,250
2026-09-21,書店あおぞら,1980
2026-10-03,動画見放題,990
2026-10-08,スーパーみどり,5120
2026-10-12,ジム駅前,7700
2026-10-18,クラウド保存,250
2026-10-25,家電のひかり,18400
2026-11-03,動画見放題,990
2026-11-09,スーパーみどり,3960
2026-11-12,ジム駅前,7700
2026-11-18,クラウド保存,250
2026-11-22,喫茶こもれび,1450
`;
