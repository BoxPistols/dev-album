// 直前の自動再読込の時刻を残すキー。sessionStorageなのでタブを閉じれば消える
export const PRELOAD_RELOAD_KEY = "vite-preload-reload-at";
// この間隔より短い再発は「再読込しても直らない」とみなし、自動再読込をやめる
export const PRELOAD_RELOAD_COOLDOWN_MS = 10_000;

// 再読込を始めてからページが切り替わるまでの間だけtrue。戻す必要はない（再読込で消える）
let reloading = false;

/** 自動再読込の途中か。途中の描画エラーは失敗ではないので、ErrorBoundaryが更新中の画面を出す */
export function isReloadingForUpdate(): boolean {
  return reloading;
}

interface PreloadErrorOptions {
  reload: () => void;
  storage?: Pick<Storage, "getItem" | "setItem">;
  now?: () => number;
  online?: boolean;
}

/**
 * デプロイ後に古いチャンクを参照して読み込みに失敗したとき、1回だけ再読込する。
 * 短時間に再発したらpreventDefaultせずに返し、ErrorBoundaryにエラー画面を出させる
 * （再読込の無限ループを避ける）。時間を置いた再発は再び自動で復旧させる。
 * 戻り値は再読込したかどうか。
 */
export function handleVitePreloadError(
  event: Event,
  { reload, storage, now = Date.now, online = navigator.onLine }: PreloadErrorOptions,
): boolean {
  // オフラインでの失敗は、再読込しても新しいバージョンを取れない
  if (!online) return false;

  const current = now();
  let store: Pick<Storage, "getItem" | "setItem">;
  let last = 0;
  try {
    // サイトのデータを遮断した設定では、window.sessionStorageを読むだけで例外になる。取得もtryの中で行う
    store = storage ?? window.sessionStorage;
    last = Number(store.getItem(PRELOAD_RELOAD_KEY)) || 0;
  } catch {
    // ストレージが使えない環境では回数を数えられないので、再読込せずエラー表示に任せる
    return false;
  }
  if (current - last < PRELOAD_RELOAD_COOLDOWN_MS) return false;

  try {
    store.setItem(PRELOAD_RELOAD_KEY, String(current));
  } catch {
    return false;
  }
  // preventDefaultするとimportはundefinedで解決し、React.lazyが例外を投げる。描画より先に印を付ける
  reloading = true;
  event.preventDefault();
  reload();
  return true;
}
