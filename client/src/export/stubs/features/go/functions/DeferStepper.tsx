import { DEFER_CASES } from "@/features/go/functions/defer";

// 図は1行ずつ進めて見るものなので、書き出しでは、動く順番を並べる
export default function DeferStepper() {
  return (
    <>
      {DEFER_CASES.map(({ label, steps }) => (
        <section key={label}>
          <p>{label}とき:</p>
          <ol>
            {steps.map(({ text }) => (
              <li key={text}>{text}</li>
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
