import { ARMS } from "@/features/rust/split/trace";

// 図は1文字ずつ進めて見るものなので、書き出しでは、行ごとの働きを並べる
export default function SplitTracer() {
  return (
    <ul>
      {ARMS.map(({ arm, code, text }) => (
        <li key={arm}>
          <code>{code}</code>: {text}
        </li>
      ))}
    </ul>
  );
}
