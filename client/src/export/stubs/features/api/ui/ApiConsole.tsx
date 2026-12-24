import InteractiveNote from "@/export/InteractiveNote";
import {
  buildRequest,
  renderMessage,
  requestParts,
  responseParts,
} from "@/features/api/engine/http";
import type { BaseState, Lab } from "@/features/api/engine/types";

// 送信画面は押して動かすものなので、書き出しでは、やってみることと、
// 用意した例をはじめの状態のサーバーに送ったときの、生のやり取りを並べる
export default function ApiConsole<S extends BaseState>({
  lab,
}: {
  lab: Lab<S>;
}) {
  return (
    <>
      <InteractiveNote kind="操作できる送信画面" label={lab.title} />
      <p>やってみること:</p>
      <ul>
        {lab.missions.map((mission) => (
          <li key={mission.id}>{mission.title}</li>
        ))}
      </ul>
      {lab.examples.map((example) => {
        const built = buildRequest(example.draft, lab.host);
        if (!built.ok) return null;
        const { response } = lab.handle(built.request, lab.initial);
        return (
          <div key={example.id}>
            <p>「{example.label}」のリクエストとレスポンス:</p>
            <pre data-lang="http">
              {renderMessage(requestParts(built.request))}
            </pre>
            <pre data-lang="http">{renderMessage(responseParts(response))}</pre>
          </div>
        );
      })}
    </>
  );
}
