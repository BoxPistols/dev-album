import { FILES, FIRST_LAYOUT, importsOf, labelOf, MISSIONS, violationsOf } from "@/features/architecture/layers/model";

const plain = (text: string) => text.replace(/`/g, "");

// 図は、書き出しでは、はじめの置き場所・読み込む物・違反の一覧にして残す
export default function LayerMap() {
  const imports = importsOf("none");
  return (
    <section>
      <p>
        <strong>ファイルの置き場所と、importの向き</strong>
      </p>
      <p>はじめの置き場所</p>
      <ul>
        {FILES.map(({ id, text }) => {
          const targets = imports.filter(({ from }) => from === id).map(({ to }) => to);
          return (
            <li key={id}>
              {id}（{labelOf(FIRST_LAYOUT[id])}）: {text}
              {targets.length > 0 && `。読み込む物: ${targets.join("、")}`}
            </li>
          );
        })}
      </ul>
      <p>この置き場所で出る違反</p>
      <ul>
        {violationsOf(FIRST_LAYOUT, imports).map(({ from, to, reason }) => (
          <li key={`${from}-${to}`}>
            {from}が{to}を読み込んでいる: {reason}
          </li>
        ))}
      </ul>
      <p>やってみる</p>
      <ul>
        {MISSIONS.map(({ id, text, note }) => (
          <li key={id}>
            {plain(text)}
            {note && `。${plain(note)}`}
          </li>
        ))}
      </ul>
    </section>
  );
}
