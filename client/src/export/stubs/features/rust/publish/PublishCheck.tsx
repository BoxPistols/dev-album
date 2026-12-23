import { CHECKS } from "@/features/rust/publish/checks";
import Terminal from "@/features/course/ui/Terminal";

// チェックを付ける部品なので、書き出しでは、確かめることを順に並べる
export default function PublishCheck() {
  return (
    <section>
      <p>公開する前に、次の3つを、自分のPCのターミナルで確かめます。</p>
      <ol>
        {CHECKS.map(({ title, what, run, expect, otherwise }) => (
          <li key={title}>
            <p>{title}</p>
            <p>{what}</p>
            <Terminal run={run} />
            <p>こうなれば進めます: {expect}</p>
            {otherwise.map((text, i) => (
              <p key={i}>{text}</p>
            ))}
          </li>
        ))}
      </ol>
    </section>
  );
}
