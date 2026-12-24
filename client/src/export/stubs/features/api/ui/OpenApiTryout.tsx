import InteractiveNote from "@/export/InteractiveNote";
import {
  TRYOUT_DOCUMENT,
  TRYOUT_MISSIONS,
  readTryout,
} from "@/features/api/openapi/tryout";

// 画面は操作を開いて実行するものなので、書き出しでは、もとの文書と、画面に並ぶ操作を出す
export default function OpenApiTryout() {
  const reading = readTryout(TRYOUT_DOCUMENT);
  return (
    <>
      <InteractiveNote
        kind="操作できる画面"
        label="仕様書から作られた画面で、APIを呼ぶ"
      />
      <pre data-lang="yaml">{TRYOUT_DOCUMENT.trimEnd()}</pre>
      <p>この文書からは、次の操作が画面に並びます。</p>
      <ul>
        {reading.ok &&
          reading.view.operations.map((operation) => (
            <li key={operation.key}>
              <code>
                {operation.method} {operation.path}
              </code>
              : {operation.summary}
              {operation.secured && "（認証が要る）"}
            </li>
          ))}
      </ul>
      <p>やってみること:</p>
      <ul>
        {TRYOUT_MISSIONS.map((mission) => (
          <li key={mission.id}>{mission.title}</li>
        ))}
      </ul>
    </>
  );
}
