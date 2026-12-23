import { DAY_NOTE, FIELDS, LINES, readRow } from "@/features/rust/struct/row";

// 図は押して見るものなので、書き出しでは、1件目の行き先と、型の理由を一覧で残す
export default function RowMapper() {
  const [cells] = LINES;
  const links = readRow(cells);
  return (
    <section>
      <p>
        <strong>3つの文字列を、1つのRowにする</strong>
      </p>
      <p>
        分けた列: <code>{JSON.stringify(cells)}</code>
      </p>
      <ul>
        {FIELDS.map(({ place, type, reason }) => (
          <li key={place}>
            <code>{JSON.stringify(links[place].from)}</code>は
            <code>{`${place}: ${type}`}</code>に入り、
            <code>{links[place].to}</code>になる。{reason}
          </li>
        ))}
        <li>{DAY_NOTE}</li>
      </ul>
    </section>
  );
}
