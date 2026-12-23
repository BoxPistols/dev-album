import { CHECKS, FAILURES } from "@/features/go/errors/layers";

// 図は失敗を選んで見るものなので、書き出しでは、調べる順番と、失敗ごとの文を並べる
export default function ReasonTracer() {
  return (
    <>
      <p>reasonは、上から順に調べます。</p>
      <ol>
        {CHECKS.map(({ code, text }) => (
          <li key={code}>
            <code>{code}</code>: {text}
          </li>
        ))}
      </ol>
      <ul>
        {FAILURES.map(({ label, layers, shown }) => (
          <li key={label}>
            {label}: エラーの型は、外側から順に
            {layers.map(({ type }, i) => (
              <span key={i}>
                {i > 0 && "、"}
                <code>{type}</code>
              </span>
            ))}
            。「{shown}」と出ます。
          </li>
        ))}
      </ul>
    </>
  );
}
