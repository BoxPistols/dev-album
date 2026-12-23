// ストレージを遮断したブラウザーでも起動できるよう、ほかのどのモジュールより先に評価する
import "./lib/install-storage-fallback";
import { createRoot } from "react-dom/client";
import { Router, type AroundNavHandler } from "wouter";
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

// 別のページへ移ったら、一番上から見せる。一度開いたページは待たずに出るので、送らないと、
// 前のページで見ていた高さのまま出る。ブラウザの「戻る・進む」はここを通らず、元の位置に戻る
const openFromTop: AroundNavHandler = (navigate, to, options) => {
  const from = window.location.pathname;
  navigate(to, options);
  // 今いるページの見出しを検索から選んだとき。パスが変わらず、hashchangeも起きないので、
  // 見出しへ送るuseAutoHeadingIdsに知らせる
  if (window.location.pathname === from && window.location.hash) {
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    return;
  }
  window.scrollTo({ top: 0, behavior: "instant" });
};

// 自動再読込をやめた後のチャンク読込失敗など、描画中のエラーをエラー画面と再読込ボタンで受ける
createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <Router aroundNav={openFromTop}>
      <App />
    </Router>
  </ErrorBoundary>,
);
