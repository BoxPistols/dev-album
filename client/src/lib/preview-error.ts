/**
 * 部品の読み込みの失敗や、3Dを使えないブラウザでの失敗は、書いたコードの誤りではない。
 * これらを採点に入れると、正しいコードまで不正解になる
 */
const ENVIRONMENT_FAILURE = /読み込みに失敗|WebGL/;

/** 結果枠（iframe）から届いた「コードが動かなかった」知らせの文。ほかの知らせやほかの枠のものはnull */
export function readPreviewError(event: MessageEvent, frame: Window | null | undefined): string | null {
  if (!frame || event.source !== frame) return null;
  const data = event.data as { type?: unknown; message?: unknown } | null;
  if (data?.type !== 'preview-error' || typeof data.message !== 'string') return null;
  if (ENVIRONMENT_FAILURE.test(data.message)) return null;
  return data.message.replace(/^Uncaught /, '');
}
