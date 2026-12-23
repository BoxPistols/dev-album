import { BOARDS } from "@/features/rust/tests/data";

// 図は変え方を選んで見るものなので、書き出しでは、変え方ごとに失敗するテストを一覧で残す
export default function TestBoard() {
  return (
    <section>
      <p>
        <strong>決まりを1つ壊して、テストを動かす</strong>
      </p>
      <ul>
        {BOARDS.map(({ label, change, note, tests }) => (
          <li key={label}>
            {label}:{" "}
            {change && (
              <>
                <code>{change.from}</code>を<code>{change.to}</code>
                に変えると、「{tests.find((test) => !test.ok)?.name}
                」が失敗します。
              </>
            )}
            {note}
          </li>
        ))}
      </ul>
    </section>
  );
}
