/** 親のページとの連絡。学習者のコードがwindow.parentを書き換えても困らないように、はじめに取っておく */
const { parent } = window;

export const tellParent = (id: string, message: unknown): void => parent.postMessage({ nextlab: id, message }, "*");

/** 同じ番号を付けた知らせでも、親のページから届いた物だけに従う。戻り値を呼ぶと、受け取りを付け直す */
export function followParent<M>(id: string, receive: (message: M) => void): () => void {
  const onMessage = (event: MessageEvent<{ nextlab?: string; message: M } | null>) => {
    if (event.source === parent && event.data?.nextlab === id) receive(event.data.message);
  };
  const listen = () => addEventListener("message", onMessage);
  listen();
  return listen;
}
