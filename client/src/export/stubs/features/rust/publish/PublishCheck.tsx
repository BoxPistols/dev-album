import { CHECKS } from "@/features/rust/publish/checks";

// チェックを付ける部品なので、書き出しでは、確かめることを順に並べる
export default function PublishCheck() {
  return (
    <section>
      <p>公開する前に、次の3つを、自分のPCのターミナルで確かめます。</p>
      <ol>
        {CHECKS.map(({ title, cmd, expect, otherwise }) => (
          <li key={title}>
            <p>{title}</p>
            <pre data-lang="bash">{cmd}</pre>
            <p>こうなれば進めます: {expect}</p>
            <p>{otherwise}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
