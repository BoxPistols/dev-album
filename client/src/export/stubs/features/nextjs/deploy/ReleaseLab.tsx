import { RELEASE_MISSIONS } from "@/features/nextjs/deploy/releases";
import { Tasks, withCode } from "@/export/stub-parts";

// 操作して見る枠は書き出せないので、手順と、そこで分かることを残す
export default function ReleaseLab() {
  return (
    <section>
      <p>
        <strong>プレビューと本番の分かれ方を試す枠</strong>
      </p>
      <Tasks missions={RELEASE_MISSIONS} />
      <p>分かること:</p>
      <ul>
        {RELEASE_MISSIONS.map(({ id, note }) => (
          <li key={id}>{withCode(note)}</li>
        ))}
      </ul>
    </section>
  );
}
