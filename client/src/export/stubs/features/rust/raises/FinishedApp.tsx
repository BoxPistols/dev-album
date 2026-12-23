// 完成した画面を動かす部品なので、書き出しでは、画面へのリンクを残す
export default function FinishedApp() {
  return (
    <p>
      公開するものと同じ画面を、
      <a href="/apps/meisai/index.html">完成した明細アプリ</a>
      で開けます。自分の明細も選べます。明細は、ブラウザの外へ出ません。
    </p>
  );
}
