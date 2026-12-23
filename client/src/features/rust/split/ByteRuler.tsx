import { useState } from "react";
import { bytesOf, hex } from "../core/encoding";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import TextField from "@/features/course/ui/TextField";

const EXAMPLES = [
  { label: "動画見放題", value: "動画見放題" },
  { label: "Books & 珈琲", value: "Books & 珈琲" },
];

/** 店名の文字が、メモリの中で何バイトずつ並ぶかを見る */
export default function ByteRuler() {
  const [text, setText] = useState(EXAMPLES[0].value);
  const chars = [...text].map((char) => ({
    char,
    bytes: bytesOf(char, "UTF-8"),
  }));
  const size = chars.reduce((sum, { bytes }) => sum + bytes.length, 0);
  return (
    <LabFrame
      title="文字の数とバイトの数"
      hint="店名を書き換えると、1文字が何バイトになるかが分かります。"
    >
      <Choices items={EXAMPLES} value={text} onPick={setText} />
      <TextField label="店名" value={text} onChange={setText} />
      <ul className="flex flex-wrap gap-2">
        {chars.map(({ char, bytes }, i) => (
          <li
            key={i}
            className="rounded-lg border border-border bg-card p-2 text-center"
          >
            <span className="block text-lg text-foreground">
              {char === " " ? "␣" : char}
            </span>
            <span className="mt-1 flex justify-center gap-0.5">
              {bytes.map((byte, j) => (
                <span
                  key={j}
                  className="rounded bg-muted px-1 font-mono text-xs text-muted-foreground"
                >
                  {hex(byte)}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <div role="status">
        <dl className="grid grid-cols-2 gap-2 text-foreground">
          {[
            { term: "text.chars().count()", value: `${chars.length}文字` },
            { term: "text.len()", value: `${size}バイト` },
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
      </div>
    </LabFrame>
  );
}
