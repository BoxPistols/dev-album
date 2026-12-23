// 更新チェッカーのGoのコード（見本のwasm）を、ページの図から呼ぶ。
// 置き場所はvite-course-apps-plugin.tsが決める。

const FOLDER = "/apps/koshin/";

export interface FeedItem {
  title: string;
  url: string;
  ago: string;
  key: string;
}

/** フィードを読んだ結果。読めなければ、理由だけが入る */
export type ParsedFeed =
  { title: string; items: FeedItem[]; error?: undefined } | { error: string };

type Parse = (text: string, now: number) => ParsedFeed;

interface GoRuntime {
  importObject: WebAssembly.Imports;
  run(instance: WebAssembly.Instance): Promise<void>;
}

/** wasm_exec.jsと、見本のmain.goが置く値 */
const shared = globalThis as unknown as {
  Go: new () => GoRuntime;
  koshinReady: () => void;
  koshinParse: Parse;
};

/** wasmを動かし、フィードを読む関数を受け取る。先にwasm_exec.jsを読み込んでおく */
export async function startKoshin(
  instantiate: (
    imports: WebAssembly.Imports,
  ) => Promise<WebAssembly.WebAssemblyInstantiatedSource>,
): Promise<Parse> {
  const go = new shared.Go();
  const ready = new Promise<void>((resolve) => {
    shared.koshinReady = resolve;
  });
  const { instance } = await instantiate(go.importObject);
  void go.run(instance);
  await ready;
  return shared.koshinParse;
}

let loading: Promise<Parse> | undefined;

/** 最初に使うときだけ読み込む。失敗したら、次に使うときにやり直す */
export function loadKoshin(): Promise<Parse> {
  loading ??= import(/* @vite-ignore */ `${FOLDER}wasm_exec.js`)
    .then(() =>
      startKoshin((imports) =>
        WebAssembly.instantiateStreaming(
          fetch(`${FOLDER}koshin.wasm`),
          imports,
        ),
      ),
    )
    .catch((error: unknown) => {
      loading = undefined;
      throw error;
    });
  return loading;
}
