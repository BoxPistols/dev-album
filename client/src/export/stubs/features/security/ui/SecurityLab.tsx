import type { ComponentProps } from "react";
import type Original from "@/features/security/ui/SecurityLab";

// 模擬環境はブラウザの中でしか動かないので、書き出しでは演習の題名・ミッション・直す対象のコードを残す
export default function SecurityLab({
  scenario,
}: ComponentProps<typeof Original>) {
  return (
    <section>
      <p>
        <strong>模擬演習: {scenario.title}</strong>
      </p>
      <p>{scenario.summary}</p>
      <p>ミッション:</p>
      <ul>
        {scenario.missions.map((mission) => (
          <li key={mission.id}>{mission.title}</li>
        ))}
      </ul>
      <p>直す対象のコード:</p>
      <pre data-lang="js">{scenario.vulnerableCode.trim()}</pre>
    </section>
  );
}
