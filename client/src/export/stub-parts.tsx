import type { ReactNode } from "react";

/** 見本の文では、コードを`で囲んで書いている */
export const withCode = (text: string): ReactNode[] =>
  text.split(/`([^`]+)`/).map((part, i) => (i % 2 === 1 ? <code key={i}>{part}</code> : part));

/** 枠に付けた短い手順 */
export function Tasks({ missions }: { missions: readonly { id: string; text: string }[] }) {
  return (
    <>
      <p>やってみる:</p>
      <ul>
        {missions.map(({ id, text }) => (
          <li key={id}>{withCode(text)}</li>
        ))}
      </ul>
    </>
  );
}
