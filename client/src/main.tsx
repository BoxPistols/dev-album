// ストレージを遮断したブラウザーでも起動できるよう、ほかのどのモジュールより先に評価する
import "./lib/install-storage-fallback";
import { createRoot } from "react-dom/client";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import "./index.css";
import { runStorageMigration } from "./lib/storage-migration";
import { handleVitePreloadError } from "./lib/vite-preload-error";

// URL 変更に学習記録（完了・ブックマーク・メモ）を追随させる。描画前に 1 回だけ
runStorageMigration();

// デプロイで古くなったチャンクの読み込み失敗を、再読込で新しい版へ切り替えて直す
window.addEventListener("vite:preloadError", (event) => {
  handleVitePreloadError(event, { reload: () => window.location.reload() });
});

// 自動再読込をやめた後のチャンク読込失敗など、描画中のエラーをエラー画面と再読込ボタンで受ける
createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
