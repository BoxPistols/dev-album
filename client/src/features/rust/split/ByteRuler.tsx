import { useId, useState } from "react";
import Examples from "../ui/Examples";
import LabFrame from "../ui/LabFrame";

const EXAMPLES = [
  { label: "動画見放題", value: "動画見放題" },
  { label: "Books & 珈琲", value: "Books & 珈琲" },
];

const encoder = new TextEncoder();
const bytesOf = (text: string) => encoder.encode(text);

/** 店名の文字が、メモリの中で何バイトずつ並ぶかを見る */
export default function ByteRuler() {
  const [text, setText] = useState(EXAMPLES[0].value);
  const inputId = useId();
  const chars = [...text];
  return (
    <LabFrame
      title="文字の数とバイトの数"
      hint="店名を書き換えると、1文字が何バイトになるかが分かります。"
    >
      <Examples items={EXAMPLES} value={text} onPick={setText} />
      <div>
        <label
          htmlFor={inputId}
          className="mb-1 block text-xs text-muted-foreground"
        >
          店名
        </label>
        <input
          id={inputId}
          value={text}
          onChange={(event) => setText(event.target.value)}
          autoComplete="off"
          className="min-h-11 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
      </div>
      <ul className="flex flex-wrap gap-2">
        {chars.map((c, i) => (
          <li
            key={i}
            className="rounded-lg border border-border bg-card p-2 text-center"
          >
            <span className="block text-lg text-foreground">
              {c === " " ? "␣" : c}
            </span>
            <span className="mt-1 flex justify-center gap-0.5">
              {[...bytesOf(c)].map((byte, j) => (
                <span
                  key={j}
                  className="rounded bg-muted px-1 font-mono text-xs text-muted-foreground"
                >
                  {byte.toString(16).toUpperCase().padStart(2, "0")}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <dl role="status" className="grid grid-cols-2 gap-2 text-foreground">
        {[
          { term: "text.chars().count()", value: `${chars.length}文字` },
          { term: "text.len()", value: `${bytesOf(text).length}バイト` },
        ].map(({ term, value }) => (
          <div
            key={term}
            className="rounded-lg border border-border bg-card p-3"
          >
            <dt className="break-words font-mono text-xs text-muted-foreground">
              {term}
            </dt>
            <dd className="mt-1 text-lg font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </LabFrame>
  );
}
