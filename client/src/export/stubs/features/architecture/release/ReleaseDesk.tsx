import { bumpOf, CHANGES, commitOf, CURRENT, MISSIONS, nextVersion, SOFT_RENAME } from "@/features/architecture/release/model";

const plain = (text: string) => text.replace(/`/g, "");

// 変更を選ぶ欄は、書き出しでは、変更ごとの次のバージョンの一覧にして残す
export default function ReleaseDesk() {
  return (
    <section>
      <p>
        <strong>変更を選んで、次のバージョン番号を決める</strong>
      </p>
      <p>いまのバージョンは{CURRENT}。それぞれの変更だけを出したときの、次のバージョン</p>
      <ul>
        {[...CHANGES, SOFT_RENAME].map((change) => (
          <li key={commitOf(change)}>
            {commitOf(change)} → {bumpOf(change) === "none" ? "番号は変えない" : nextVersion(CURRENT, bumpOf(change))}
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
