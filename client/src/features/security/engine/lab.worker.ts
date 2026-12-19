// 模擬の世界をメインスレッドから切り離して動かすWorker。

import { WorldHost } from "./backend";

const host = new WorldHost();

self.onmessage = async (
  event: MessageEvent<{
    id: number;
    method: Parameters<WorldHost["call"]>[0];
    args: unknown[];
  }>,
) => {
  const { id, method, args } = event.data;
  try {
    self.postMessage({ id, value: await host.call(method, args) });
  } catch (error) {
    self.postMessage({
      id,
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
