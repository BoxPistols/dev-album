import { GROUPS, STATEMENTS } from "@/features/rust/page/flow";

const STAGES = GROUPS.flatMap(({ by, stages }) =>
  stages.map((stage) => ({ by, ...stage })),
);

const [FIRST, ...OTHERS] = STATEMENTS;

// 図は1段階ずつ進める部品なので、書き出しでは、段階の順番と起きることを残す
export default function PageFlow() {
  return (
    <section>
      <p>
        <strong>{FIRST.label}を選んだとき</strong>
      </p>
      <ol>
        {STAGES.map(({ by, title, code }, i) => (
          <li key={title}>
            {title}（{by}の<code>{code}</code>）: {FIRST.notes[i]}
          </li>
        ))}
      </ol>
      {OTHERS.map(({ label, notes }) => (
        <div key={label}>
          <p>
            <strong>{label}を選んだときに変わるところ</strong>
          </p>
          <ul>
            {STAGES.map(
              ({ title }, i) =>
                notes[i] !== FIRST.notes[i] && (
                  <li key={title}>
                    {title}: {notes[i]}
                  </li>
                ),
            )}
          </ul>
        </div>
      ))}
    </section>
  );
}
