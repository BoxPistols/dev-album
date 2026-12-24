/** このサイトの中のiframeを作り、やり取りするための部品 */

/**
 * 学習者のコードから親のページへ届かないように、別のオリジンとして動かす（allow-same-originを付けない）。
 * /vendor/のファイルは、枠のCSPに置き場所を書いて、絶対URLで読む。
 */
const LAB_SANDBOX = "allow-scripts allow-forms allow-modals";

export const vendorUrl = (file: string) => `${location.origin}/vendor/${file}`;

export interface FrameMessage<M> {
  nextlab?: string;
  message?: M;
  /** サーバーの枠の準備ができた */
  opened?: true;
  /** Reactのファイルを読み込めなかった */
  failed?: true;
}

export function makeFrame(title: string, html: string): HTMLIFrameElement {
  const frame = document.createElement("iframe");
  frame.title = title;
  frame.setAttribute("sandbox", LAB_SANDBOX);
  frame.srcdoc = html;
  return frame;
}

/** その枠から届いた知らせだけを受け取る。戻り値を呼ぶと、受け取りをやめる */
export function listenTo<M>(frame: HTMLIFrameElement, id: string, receive: (data: FrameMessage<M>) => void): () => void {
  const onMessage = (event: MessageEvent<FrameMessage<M> | null>) => {
    if (event.source === frame.contentWindow && event.data?.nextlab === id) receive(event.data);
  };
  window.addEventListener("message", onMessage);
  return () => window.removeEventListener("message", onMessage);
}
