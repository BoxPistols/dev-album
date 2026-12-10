import { Router } from "wouter";
import { prerenderToNodeStream } from "react-dom/static";
import App from "../App";
import { beginRender, osWasRead, type OsVariant } from "./variant";

// Reactは、大きいSuspenseの中身を<main>の外の隠し要素に出力し、ブラウザのスクリプトが
// <template id="B:n">の位置へ差し込む形にする。スクリプトを動かさずに本文を読むので、
// どの大きさでもその場に出力させる
const INLINE_ALL = Number.MAX_SAFE_INTEGER;
const PENDING_BOUNDARY = '<template id="B:';

async function prerender(path: string): Promise<string> {
  // Suspenseの内側で例外が出ると、Reactは例外を投げずにフォールバック（読み込み中の表示）を出す。
  // そのまま返すと本文の無いHTMLになるので、最初の例外を呼び出し側に伝える
  let firstError: unknown;
  const { prelude } = await prerenderToNodeStream(
    <Router ssrPath={path}>
      <App />
    </Router>,
    {
      progressiveChunkSize: INLINE_ALL,
      onError(error) {
        firstError ??= error;
      },
    },
  );
  if (firstError !== undefined) throw firstError;
  const chunks: Buffer[] = [];
  for await (const chunk of prelude) chunks.push(Buffer.from(chunk));
  const html = Buffer.concat(chunks).toString("utf8");
  if (html.includes(PENDING_BOUNDARY)) throw new Error("本文が<main>の外に出力された");
  return html;
}

export interface RenderedPage {
  /** macOSを選んだ状態のHTML。OSで出し分けないページはこれだけを持つ */
  mac: string;
  /** Windowsを選んだ状態のHTML。ページがOSの選択を読んだときだけ描画する */
  windows?: string;
}

/**
 * 1ページぶんのHTMLを返す。書き出しのスクリプトがViteのSSRで読み込む。
 * ルートの対応はApp.tsxのものをそのまま使う（パスとページの対応表を別に持たない）。
 * ページはlazyで読み込まれるので、Suspenseが解けるまで待つprerenderを使う。
 */
export async function renderPage(path: string): Promise<RenderedPage> {
  const render = (os: OsVariant) => {
    beginRender(os);
    return prerender(path);
  };
  const mac = await render("mac");
  if (!osWasRead()) return { mac };
  return { mac, windows: await render("windows") };
}
