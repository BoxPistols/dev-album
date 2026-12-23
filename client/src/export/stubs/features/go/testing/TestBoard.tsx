import { BOARDS } from "@/features/go/testing/data";

// 図は変え方を選んで見るものなので、書き出しでは、変え方ごとに失敗するテストを一覧で残す
export default function TestBoard() {
  return (
    <>
      <p>決まりを1つ壊したときに、失敗するテストです。</p>
      <ul>
        {BOARDS.flatMap(({ label, change, note, tests }) =>
          change
            ? [
                <li key={label}>
                  {label}（{change.file}）:{" "}
                  <code>{tests.find((test) => !test.ok)?.name}</code>
                  が失敗します。{note}
                </li>,
              ]
            : [],
        )}
      </ul>
    </>
  );
}
