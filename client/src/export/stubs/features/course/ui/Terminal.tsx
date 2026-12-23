import type { ComponentProps } from "react";
import type Original from "@/features/course/ui/Terminal";

export default function Terminal({
  run: { cmd, output },
}: ComponentProps<typeof Original>) {
  return (
    <figure>
      <p>ターミナルで打つ:</p>
      <pre data-lang="bash">{cmd}</pre>
      {output && (
        <>
          <p>結果:</p>
          <pre data-lang="text">{output}</pre>
        </>
      )}
    </figure>
  );
}
