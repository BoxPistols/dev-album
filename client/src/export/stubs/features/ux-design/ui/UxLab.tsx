import type { ComponentProps } from "react";
import type Original from "@/features/ux-design/ui/UxLab";
import InteractiveNote from "../../../../InteractiveNote";

// 見本はブラウザの中でしか動かないので、書き出しでは題・使い方・試すこと・本物との違いを残す
export default function UxLab({
  title,
  hint,
  missions,
  note,
}: ComponentProps<typeof Original>) {
  return (
    <section>
      <InteractiveNote kind="操作できる見本" label={title} />
      <p>{hint}</p>
      <p>試すこと:</p>
      <ul>
        {missions.map(({ text }) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
      {note && <p>{note}</p>}
    </section>
  );
}
