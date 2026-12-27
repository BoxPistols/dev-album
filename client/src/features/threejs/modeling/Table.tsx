const TH = "p-3 text-left font-semibold";

/** 見出しの行と、1列目を行の見出しにした表 */
export default function Table({ label, head, rows }: { label: string; head: readonly string[]; rows: readonly (readonly string[])[] }) {
  return (
    <div className="overflow-x-auto mb-4 border border-border rounded-lg" tabIndex={0} role="region" aria-label={label}>
      <table className="w-full text-sm">
        <thead className="bg-muted">
          <tr>{head.map((name) => <th key={name} scope="col" className={TH}>{name}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([first, ...rest]) => (
            <tr key={first} className="border-t border-border align-top">
              <th scope="row" className="min-w-28 p-3 text-left font-medium">{first}</th>
              {rest.map((cell, at) => <td key={head[at + 1]} className="min-w-28 p-3">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
