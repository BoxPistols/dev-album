import type { ComponentProps } from "react";
import type Original from "@/features/course/ui/OsSteps";
import Terminal from "./Terminal";

// 画面では選んだOSの分だけを出す。書き出しでは、どちらのOSの手順も残す
export default function OsSteps({ guides }: ComponentProps<typeof Original>) {
  return (
    <>
      {[guides.mac, guides.windows].map(({ label, steps }) => (
        <section key={label}>
          <p>
            <strong>{label}</strong>
          </p>
          <ol>
            {steps.map(({ title, text, run }) => (
              <li key={title}>
                {title}: {text}
                {run && <Terminal run={run} />}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
