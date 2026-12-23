import type { ComponentProps } from "react";
import type Original from "@/features/rust/ui/OwnershipStepper";

// 図は1行ずつ進める部品なので、書き出しではコードと、各行で起きることを残す
export default function OwnershipStepper({
  scene,
}: ComponentProps<typeof Original>) {
  return (
    <section>
      <p>
        <strong>{scene.title}</strong>
      </p>
      <pre data-lang="rust">{scene.source}</pre>
      <ol>
        {scene.steps.map((step, i) => (
          <li key={i}>
            {step.line}行目: {step.note}
          </li>
        ))}
      </ol>
    </section>
  );
}
