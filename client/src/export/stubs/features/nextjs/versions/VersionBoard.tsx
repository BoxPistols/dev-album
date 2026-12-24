import { CHANGES, VERSIONS, type Outcome } from "@/features/nextjs/versions/changes";

const LABELS: Record<Outcome, string> = { ok: "動く", notice: "知らせが出る", changed: "結果が変わる", broken: "動かない" };

// 切り替えて比べる図は、書き出しでは全部の組み合わせを一覧にして残す
export default function VersionBoard() {
  return (
    <section>
      <p>
        <strong>同じコードを、14・15・16で動かしたら</strong>
      </p>
      {CHANGES.map(({ id, place, before, after }) => (
        <div key={id}>
          <p>{place}</p>
          {[before, after].map(({ code, on }, i) => (
            <div key={i}>
              <p>{i === 0 ? "これまでの書き方" : "書き直した形"}</p>
              <pre>
                <code>{code}</code>
              </pre>
              <ul>
                {VERSIONS.map((version) => (
                  <li key={version}>
                    Next.js {version}: {LABELS[on[version].outcome]}。{on[version].text}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}
