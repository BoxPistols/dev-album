import type { ComponentProps } from "react";
import type Original from "@/components/LiveEditor";
import InteractiveNote from "../../InteractiveNote";

export default function LiveEditor({
  title,
  description,
  files,
  goalDescription,
  steps,
}: ComponentProps<typeof Original>) {
  return (
    <section>
      {title && (
        <p>
          <strong>演習: {title}</strong>
        </p>
      )}
      {description && <p>{description}</p>}
      {goalDescription && <p>完成の目安: {goalDescription}</p>}
      {steps && steps.length > 0 && (
        <ol>
          {steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      )}
      {files.map((file) => (
        <figure key={file.name}>
          <p>
            <strong>{file.name}</strong>
          </p>
          <pre data-lang={file.language}>{file.code.trim()}</pre>
        </figure>
      ))}
      <InteractiveNote kind="編集できるエディタとプレビュー" />
    </section>
  );
}
