import { EXAMPLES, INTEGERS, explain } from "@/features/rust/struct/integer";

// 図は書き換えて試すものなので、書き出しでは、例ごとの結果を表で残す
export default function ParseLab() {
  return (
    <section>
      <p>
        <strong>型ごとに、数になるかを試す</strong>
      </p>
      <table>
        <thead>
          <tr>
            <th>文字列</th>
            {INTEGERS.map(({ name, range }) => (
              <th key={name}>
                {name}（{range}）
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {EXAMPLES.map(({ label, value }) => (
            <tr key={value}>
              <td>
                {label}: <code>{JSON.stringify(value)}</code>
              </td>
              {INTEGERS.map((type) => (
                <td key={type.name}>{explain(value, type).message}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
