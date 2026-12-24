import type { ComponentProps, ReactNode } from "react";
import type Original from "@/features/nextjs/NextPlayground";

/** 見本の文では、コードを`で囲んで書いている */
const withCode = (text: string): ReactNode[] =>
  text.split(/`([^`]+)`/).map((part, i) => (i % 2 === 1 ? <code key={i}>{part}</code> : part));

const languageOf = (path: string) => (/\.(css|json)$/.exec(path)?.[1] ?? "tsx");

// 模擬環境はブラウザの中でしか動かないので、書き出しでは、題名・ミッション・はじめのファイル・答えのファイルを残す
export default function NextPlayground({ sample }: ComponentProps<typeof Original>) {
  const answer = Object.entries(sample.answer);
  return (
    <section>
      <p>
        <strong>書き換えて動かす枠: {sample.title}</strong>
      </p>
      <p>{withCode(sample.lead)}</p>
      <p>やってみる:</p>
      <ul>
        {sample.missions.map(({ id, text }) => (
          <li key={id}>{withCode(text)}</li>
        ))}
      </ul>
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
