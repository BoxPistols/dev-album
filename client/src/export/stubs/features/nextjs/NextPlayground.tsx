import type { ComponentProps } from "react";
import type Original from "@/features/nextjs/NextPlayground";
import { Tasks, withCode } from "@/export/stub-parts";

const languageOf = (path: string) => (path.startsWith(".env") ? "bash" : (/\.(css|json)$/.exec(path)?.[1] ?? "tsx"));

// 模擬環境はブラウザの中でしか動かないので、書き出しでは、題名・ミッション・はじめのファイル・答えのファイルを残す
export default function NextPlayground({ sample }: ComponentProps<typeof Original>) {
  const answer = Object.entries(sample.answer);
  return (
    <section>
      <p>
        <strong>書き換えて動かす枠: {sample.title}</strong>
      </p>
      <p>{withCode(sample.lead)}</p>
      <Tasks missions={sample.missions} />
      {Object.entries(sample.files).map(([path, code]) => (
        <div key={path}>
          <p>
            <code>{path}</code>
          </p>
          <pre data-lang={languageOf(path)}>{code.trim()}</pre>
        </div>
      ))}
      <p>答えで変わるファイル:</p>
      {answer.map(([path, code]) => (
        <div key={path}>
          <p>
            <code>{path}</code>
            {code === null && "（消す）"}
          </p>
          {code !== null && <pre data-lang={languageOf(path)}>{code.trim()}</pre>}
        </div>
      ))}
    </section>
  );
}
