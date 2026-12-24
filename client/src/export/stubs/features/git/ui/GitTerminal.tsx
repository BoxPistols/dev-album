import type { ComponentProps } from "react";
import type Original from "@/features/git/ui/GitTerminal";
import { SCENARIOS } from "@/features/git/scenarios";

// 端末はブラウザの中でしか動かないので、書き出しでは題・始まりの状態・ミッションと使うコマンドを残す
export default function GitTerminal({ id }: ComponentProps<typeof Original>) {
  const { title, hint, missions, finish } = SCENARIOS[id];
  return (
    <section>
      <p>
        <strong>練習用の端末: {title}</strong>
      </p>
      <p>{hint}</p>
      <p>ミッション:</p>
      <ul>
        {missions.map((mission) => (
          <li key={mission.id}>
            {mission.title}（<code>{mission.example}</code>）
          </li>
        ))}
      </ul>
      <p>{finish}</p>
    </section>
  );
}
