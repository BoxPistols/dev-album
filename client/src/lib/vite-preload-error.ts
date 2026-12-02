// 直前の自動再読込の時刻を残すキー。sessionStorage なのでタブを閉じれば消える
export const PRELOAD_RELOAD_KEY = "vite-preload-reload-at";
// この間隔より短い再発は「再読込しても直らない」とみなし、自動再読込をやめる
export const PRELOAD_RELOAD_COOLDOWN_MS = 10_000;

interface PreloadErrorOptions {
  reload: () => void;
  storage?: Pick<Storage, "getItem" | "setItem">;
  now?: () => number;
}

/**
 * デプロイ後に古いチャンクを参照して読み込みに失敗したとき、1 回だけ再読込する。
 * 短時間に再発したら preventDefault せずに返し、ErrorBoundary にエラー画面を出させる
 * （再読込の無限ループを避ける）。時間を置いた再発は再び自動で復旧させる。
 * 戻り値は再読込したかどうか。
 */
export function handleVitePreloadError(
  event: Event,
  { reload, storage = window.sessionStorage, now = Date.now }: PreloadErrorOptions,
): boolean {
  const current = now();
  let last = 0;
  try {
    last = Number(storage.getItem(PRELOAD_RELOAD_KEY)) || 0;
  } catch {
    // ストレージが使えない環境では回数を数えられないので、再読込せずエラー表示に任せる
    return false;
  }
  if (current - last < PRELOAD_RELOAD_COOLDOWN_MS) return false;

  try {
    storage.setItem(PRELOAD_RELOAD_KEY, String(current));
  } catch {
    return false;
  }
  event.preventDefault();
  reload();
  return true;
}
