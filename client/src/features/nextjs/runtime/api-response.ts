/** この状態コードの返事に本文を付けると、new Responseがエラーになる */
const WITHOUT_BODY = [204, 205, 304];

/** 模擬のAPIの答えを、fetchが返す形にする */
export const apiResponse = ({ status, json }: { status: number; json: unknown }): Response =>
  new Response(WITHOUT_BODY.includes(status) ? null : JSON.stringify(json), {
    status,
    headers: { "content-type": "application/json" },
  });

/** signalで中断されたら、返事を待つのをやめる。頼んだ先の処理は、最後まで動く */
export function untilAborted<T>(work: Promise<T>, signal: AbortSignal | null | undefined): Promise<T> {
  if (!signal) return work;
  return new Promise((resolve, reject) => {
    const stop = () => reject(signal.reason);
    if (signal.aborted) stop();
    signal.addEventListener("abort", stop, { once: true });
    work.then(resolve, reject);
  });
}
