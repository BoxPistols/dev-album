// 生成されるService Workerがimportする。2026年12月より前のバージョンからの乗り換え専用。
// 以前のバージョンは保存済みの古いindex.htmlを先に返していたため、デプロイ後に消えたファイルを参照して
// 画面が真っ黒のまま止まることがあった。そのバージョンのページには自分で復旧する処理が無いので、
// 新しいService Workerに替わるときに、表示中のタブを1回だけ読み直す。
(() => {
  const MARKER_CACHE = "html-from-network";
  let replacesOldWorker = false;

  self.addEventListener("install", () => {
    // 初めての訪問ではactiveが無いので、読み直さない
    replacesOldWorker = Boolean(self.registration.active);
  });

  self.addEventListener("activate", (event) => {
    event.waitUntil(
      (async () => {
        if (await caches.has(MARKER_CACHE)) return;
        await caches.open(MARKER_CACHE);
        if (!replacesOldWorker) return;
        const windows = await self.clients.matchAll({ type: "window" });
        for (const client of windows) {
          // 裏のタブは入力中の内容を失わないよう触らない
          if (client.visibilityState !== "visible") continue;
          // #付きのURLへの移動は読み直しにならないので外す。
          // 移動はactivateの完了を待つため、ここでawaitすると互いに待ち続ける
          client.navigate(client.url.split("#")[0]).catch(() => {});
        }
      })(),
    );
  });
})();
