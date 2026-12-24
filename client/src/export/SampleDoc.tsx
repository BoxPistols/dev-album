import { Tasks, withCode } from "@/export/stub-parts";

/** 書き換えて動かす枠（NextPlayground・ReactLab）の見本を、書き出しの文書にする */

interface Sample {
  title: string;
  lead: string;
  missions: readonly { id: string; text: string }[];
  files: Readonly<Record<string, string>>;
  /** nullはそのファイルを消す */
  answer: Readonly<Record<string, string | null>>;
}

const languageOf = (path: string) => (path.startsWith(".env") ? "bash" : (/\.(css|json)$/.exec(path)?.[1] ?? "tsx"));

// 枠はブラウザの中でしか動かないので、題名・ミッション・はじめのファイル・答えのファイルを残す
export default function SampleDoc({ sample }: { sample: Sample }) {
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
