import type { FromPage } from "./protocol";

/** 画面のfetch。外へは出さず、枠の外（学習者が様子を選ぶ所）へ頼んで返事をもらう */

interface Waiting {
  resolve: (response: Response) => void;
  reject: (error: unknown) => void;
}

export function createFetch(post: (message: FromPage) => void) {
  const waiting = new Map<string, Waiting>();
  let count = 0;

  const fetchLike = (input: string | URL | Request, init: RequestInit = {}): Promise<Response> =>
    new Promise((resolve, reject) => {
      const request = typeof input === "object" && "method" in input ? input : null;
      const url = request ? request.url : String(input);
      const signal = init.signal ?? request?.signal;
      const id = `r${++count}`;
      const stop = () => {
        waiting.delete(id);
        reject(signal?.reason ?? new DOMException("The operation was aborted.", "AbortError"));
      };
      if (signal?.aborted) {
        stop();
        return;
      }
      signal?.addEventListener("abort", stop);
      waiting.set(id, { resolve, reject });
      post({
        type: "request",
        id,
        method: (init.method ?? request?.method ?? "GET").toUpperCase(),
        url,
        body: typeof init.body === "string" ? init.body : null,
      });
    });

  return {
    fetch: fetchLike,
    reply(id: string, status: number, json: unknown): void {
      waiting.get(id)?.resolve(
        new Response(status === 204 ? null : JSON.stringify(json), { status, headers: { "content-type": "application/json" } }),
      );
      waiting.delete(id);
    },
    offline(id: string): void {
      waiting.get(id)?.reject(new TypeError("Failed to fetch"));
      waiting.delete(id);
    },
  };
}
