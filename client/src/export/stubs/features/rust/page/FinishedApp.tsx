import InteractiveNote from "../../../../InteractiveNote";

// 書き出しでは画面を触れないので、何が出る画面かを残す
export default function FinishedApp() {
  return (
    <>
      <InteractiveNote kind="操作できる図" label="明細アプリの画面" />
      <p>
        CSVを選ぶと、集計した件数、読めずに飛ばした行、毎月続いている支払いとその1年分の額、月ごと・店ごとの合計が出ます。「値上げ」の欄は、STEP
        16で足します。
      </p>
    </>
  );
}
