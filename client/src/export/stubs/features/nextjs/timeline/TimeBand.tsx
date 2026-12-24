import type { ComponentProps } from "react";
import { formatTime } from "@/features/nextjs/timeline/core";
import type Original from "@/features/nextjs/timeline/TimeBand";
import { Tasks } from "@/export/stub-parts";

// 再生できる図は書き出せないので、作り方ごとに、時刻と起きたことを一覧にして残す
export default function TimeBand({ sample }: ComponentProps<typeof Original>) {
  return (
    <section>
      <p>
        <strong>時間の図: {sample.title}</strong>
      </p>
      {sample.missions && <Tasks missions={sample.missions} />}
      {sample.plans.map(({ id, label, moments }) => (
        <div key={id}>
          <p>{label}</p>
          <ul>
            {moments.map(({ at, text }) => (
              <li key={at}>
                {formatTime(at)}: {text}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {sample.note && <p>{sample.note}</p>}
    </section>
  );
}
