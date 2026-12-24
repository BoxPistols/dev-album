import { Fragment } from "react";

/** `で囲んだところを、コードの見た目にする。見本の文を文字列のまま持てるように使う */
export default function InlineCode({ text }: { text: string }) {
  return (
    <>
      {text.split(/`([^`]+)`/).map((part, i) =>
        i % 2 === 1 ? (
          <code
            key={i}
            className="break-words rounded bg-muted px-1 py-0.5 font-mono text-[max(0.92em,0.75rem)] text-foreground"
          >
            {part}
          </code>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}
