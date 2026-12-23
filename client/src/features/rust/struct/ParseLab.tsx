import { useState } from "react";
import Examples from "../ui/Examples";
import LabFrame from "../ui/LabFrame";
import TextField from "../ui/TextField";
import Verdict from "../ui/Verdict";
import { EXAMPLES, INTEGERS, explain } from "./integer";

/** 文字列を書き換え、整数の型ごとに、数になるかを見る */
export default function ParseLab() {
  const [text, setText] = useState(EXAMPLES[0].value);
  return (
    <LabFrame
      title="型ごとに、数になるかを試す"
      hint="文字列を書き換えると、整数の型ごとに、数になるか、unwrap()で止まるかが分かります。"
    >
      <Examples items={EXAMPLES} value={text} onPick={setText} />
      <TextField label="文字列" value={text} onChange={setText} mono />
      <div role="status">
        <ul className="grid grid-cols-1 gap-2 lg:grid-cols-3">
          {INTEGERS.map((type) => {
            const { ok, message } = explain(text, type);
            return (
              <li
                key={type.name}
                className="min-w-0 rounded-lg border border-border bg-card p-3"
              >
                <p className="mb-2 flex flex-wrap items-baseline gap-x-2 text-xs text-muted-foreground">
                  <span className="font-mono text-sm font-bold text-foreground">
                    {type.name}
                  </span>
                  {type.range}
                </p>
                <Verdict ok={ok}>{message}</Verdict>
              </li>
            );
          })}
        </ul>
      </div>
    </LabFrame>
  );
}
