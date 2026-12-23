import { useState } from "react";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import WaitChart from "./WaitChart";
import { PRACTICE_SITES, schedule, totalOf } from "./schedule";

const ONE_BY_ONE = schedule(PRACTICE_SITES, 1);
const TOGETHER = schedule(PRACTICE_SITES);
const WAYS = [
  { label: "1つずつ順番に", value: ONE_BY_ONE },
  { label: "同時に", value: TOGETHER },
];
/** どちらの選び方でも、同じ長さが同じ秒数を表すようにする */
const SPAN = totalOf(ONE_BY_ONE);

/** 順番に取りに行くときと、同時に取りに行くときの、待ち時間を比べる */
export default function ParallelLab() {
  const [fetchings, setFetchings] = useState(ONE_BY_ONE);
  const [now, setNow] = useState(1);
  const total = totalOf(fetchings);
  const finished = fetchings
    .filter((f) => f.end <= now)
    .sort((a, b) => a.end - b.end);

  return (
    <LabFrame
      title="順番に行くか、同時に行くか"
      hint="つまみを動かすと、時間が進みます。2つの行き方で、全部そろう時刻を比べてください。"
    >
      <Choices
        label="取りに行き方"
        items={WAYS}
        value={fetchings}
        onPick={setFetchings}
      />
      <label className="block text-sm text-foreground">
        始めてから<strong className="tabular-nums">{now.toFixed(1)}</strong>秒
        <input
          type="range"
          min={0}
          max={SPAN}
          step={0.1}
          value={now}
          onChange={(event) => setNow(Number(event.target.value))}
          aria-valuetext={`${now.toFixed(1)}秒`}
          className="h-11 w-full rounded-lg accent-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
      </label>
      <WaitChart fetchings={fetchings} span={SPAN} now={now} />
      <p role="status" className="text-sm text-foreground">
        {finished.length === 0
          ? "まだ、どれも届いていません"
          : `届いた順: ${finished.map((f) => f.name).join("、")}`}
        {now >= total && (
          <strong>（{total.toFixed(1)}秒で全部そろった）</strong>
        )}
      </p>
    </LabFrame>
  );
}
