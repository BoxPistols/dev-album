import type { ComponentProps } from "react";
// 言語の推定は元の部品と同じ関数を使う。ここで別に書くと、画面とMarkdownで言語がずれる
import type Original from "@/components/CodingChallenge";
import { resolvePreviewType } from "@/components/CodingChallenge";
import { detectLanguage } from "@/components/HighlightedEditor";

// detectLanguageはThree.jsとp5.jsをtsxと返すが、どちらも素のJavaScriptで書かれている
function languageOf(code: string, previewType?: string): string {
  const type = resolvePreviewType(code, previewType);
  if (type === "threejs" || type === "p5") return "js";
  if (type === "markdown") return "markdown";
  if (type === "terminal") return "bash";
  if (type === "config") return "json";
  const detected = detectLanguage(code);
  return detected === "markup" ? "html" : detected;
}

export default function CodingChallenge({
  title,
  description,
  initialCode,
  answer,
  hints,
  previewType,
  css,
}: ComponentProps<typeof Original>) {
  const language = languageOf(answer, previewType);
  return (
    <section>
      <p>
        <strong>コーディング演習: {title}</strong>
      </p>
      <p>{description}</p>
      <p>最初のコード:</p>
      <pre data-lang={language}>{initialCode.trim()}</pre>
      {css && <pre data-lang="css">{css.trim()}</pre>}
      {hints && hints.length > 0 && (
        <>
          <p>ヒント:</p>
          <ol>
            {hints.map((hint, i) => (
              <li key={i}>{hint}</li>
            ))}
          </ol>
        </>
      )}
      <p>解答例:</p>
      <pre data-lang={language}>{answer.trim()}</pre>
    </section>
  );
}
