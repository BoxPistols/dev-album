import { SCENES } from "@/features/rust/wasm/bridge";

// 図は1行ずつ進める部品なので、書き出しではコードと、各行で起きることを残す
export default function WasmBridge() {
  return (
    <section>
      {SCENES.map((scene) => (
        <div key={scene.label}>
          <p>
            <strong>{scene.label}</strong>
          </p>
          <pre data-lang="js">{scene.source}</pre>
          <ol>
            {scene.steps.map((step, i) => (
              <li key={i}>
                {step.line}行目: {step.note}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}
