import { useState } from "react";
import { ArrowDown } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import TextField from "@/features/course/ui/TextField";
import Verdict from "@/features/course/ui/Verdict";
import { traceLine } from "./line";

const EXAMPLES = [
  { label: "場所と名前", value: ["samples/cafe.xml", "駅前カフェ"].join(" ") },
  { label: "名前が無い", value: "samples/cafe.xml" },
  { label: "空白が全角", value: "samples/cafe.xml　駅前カフェ" },
  { label: "メモの行", value: "# お気に入りのサイト" },
];

/** sites.txtの1行が、場所と名前に分かれる様子を見る */
export default function LineLab() {
  const [line, setLine] = useState(EXAMPLES[0].value);
  const { trimmed, skipped, place, name, found } = traceLine(line);
  const values = [
    { type: "string", name: "place", value: `"${place}"` },
    { type: "string", name: "name", value: `"${name}"` },
    { type: "bool", name: "ok", value: String(!skipped) },
  ];

  return (
    <LabFrame
      title="1行を、場所と名前に分ける"
      hint="行を書き換えると、parseSiteが返す3つの値が変わります。"
    >
      <Choices items={EXAMPLES} value={line} onPick={setLine} />
      <TextField label="sites.txtの1行" value={line} onChange={setLine} mono />
      <ArrowDown
        size={20}
        aria-hidden="true"
        className="mx-auto text-primary"
      />
      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {values.map((v) => (
          <div
            key={v.name}
            className="min-w-0 rounded-lg border border-border bg-card p-3"
          >
            <dt className="font-mono text-xs text-muted-foreground">
              {v.name} {v.type}
            </dt>
            <dd className="mt-1 break-all font-mono text-sm font-bold text-foreground">
              {v.value}
            </dd>
          </div>
        ))}
      </dl>
      <div role="status">
        {skipped ? (
          <Verdict ok={false}>{skipped}なので、飛ばす</Verdict>
        ) : (
          <Verdict ok>
            {found
              ? "最初の空白で、2つに分けた"
              : `空白が無いので、「${trimmed}」を名前にも使う`}
          </Verdict>
        )}
      </div>
    </LabFrame>
  );
}
