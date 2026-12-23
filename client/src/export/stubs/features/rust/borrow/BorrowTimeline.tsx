import { PLACEMENTS } from "@/features/rust/borrow/data";

// 図は場所を1つずつ選んで見るものなので、書き出しでは3つの場所を全部並べる
export default function BorrowTimeline() {
  return (
    <section>
      <p>
        <strong>足す行を動かして、借用の重なりを見る</strong>
      </p>
      {PLACEMENTS.map(({ label, snippet: { source, result }, note }) => (
        <div key={label}>
          <p>
            <code>rows.push(7700);</code>を{label}に置く:
          </p>
          <pre data-lang="rust">{source}</pre>
          <p>{result.kind === "ok" ? "結果:" : "コンパイラーのメッセージ:"}</p>
          <pre data-lang="text">{result.output}</pre>
          <p>{note}</p>
        </div>
      ))}
    </section>
  );
}
