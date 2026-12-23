// 保存するボタンは書き出しに残らないので、同じファイルを自分で作る手順を文で出す
export default function PracticeFile() {
  return (
    <p>
      前のページの<code>card-b.csv</code>を写して<code>card-sjis.csv</code>
      を作り、Shift_JISで保存し直します。VS
      Codeでは、画面の右下の「UTF-8」を押し、「エンコード付きで保存」（Save with
      Encoding）から「Japanese (Shift JIS)」を選びます。
    </p>
  );
}
