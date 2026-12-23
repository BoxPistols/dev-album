import { useState } from "react";
import { Clock, Newspaper } from "lucide-react";
import CodeLines from "@/features/course/ui/CodeLines";
import LabFrame from "@/features/course/ui/LabFrame";
import { AGO_SOURCE, PASSED, traceAgo } from "./ago";

/** 記事が出てからの時間を動かし、switchのどのcaseに当てはまるかを見る */
export default function AgoLab() {
  const [index, setIndex] = useState(8);
  const { label, seconds } = PASSED[index];
  const { text, line } = traceAgo(seconds);

  return (
    <LabFrame
      title="時間を動かして、表示の変わり目を見る"
      hint="つまみを動かすと、記事が出てからの時間が変わります。色の付いた行が、当てはまったcaseです。"
    >
      <div className="rounded-lg border border-border bg-card p-4">
        <p className="flex items-center gap-2 text-sm text-foreground">
          <Clock size={16} aria-hidden="true" className="text-primary" />
          記事が出てから<strong className="tabular-nums">{label}</strong>
        </p>
        <input
          type="range"
          min={0}
          max={PASSED.length - 1}
          value={index}
          onChange={(event) => setIndex(Number(event.target.value))}
          aria-label="記事が出てからの時間"
          aria-valuetext={label}
          className="h-11 w-full rounded-lg accent-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
        <p
          role="status"
          className="flex flex-wrap items-center gap-x-2 text-base text-foreground"
        >
          <Newspaper size={18} aria-hidden="true" className="text-primary" />
          冬のブレンドを始めました
          <strong className="tabular-nums">{text}</strong>
        </p>
      </div>
      <CodeLines source={AGO_SOURCE} active={line} />
    </LabFrame>
  );
}
