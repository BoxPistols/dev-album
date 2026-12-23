import { useState } from "react";
import { ListOrdered } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import WaitChart from "../goroutines-channels/WaitChart";
import {
  PRACTICE_SITES,
  schedule,
  totalOf,
} from "../goroutines-channels/schedule";

const SILENT = { name: "返事の無いサイト", delay: Infinity };
const SITE_SETS = [
  { label: "4つとも返事をする", value: PRACTICE_SITES },
  {
    label: "返事の無いサイトが混ざる",
    value: [...PRACTICE_SITES.slice(0, 2), SILENT, ...PRACTICE_SITES.slice(2)],
  },
];
const LIMITS = [1, 2, 4].map((value) => ({ label: `${value}つまで`, value }));
const TIMEOUTS = [3, 10].map((value) => ({ label: `${value}秒`, value }));

/** 同時に行く数と、待つ時間を変えて、全部終わるまでの長さを見る */
export default function LimitLab() {
  const [sites, setSites] = useState(SITE_SETS[1].value);
  const [limit, setLimit] = useState(4);
  const [timeout, setTimeoutSeconds] = useState(10);
  const fetchings = schedule(sites, limit, timeout);
  const total = totalOf(fetchings);

  return (
    <LabFrame
      title="同時に行く数と、待つ時間を決める"
      hint="2つの数を変えると、全部終わるまでの長さが変わります。"
    >
      <Choices
        label="サイト"
        items={SITE_SETS}
        value={sites}
        onPick={setSites}
      />
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <Choices
          label="同時に行く数（maxParallel）"
          showLabel
          items={LIMITS}
          value={limit}
          onPick={setLimit}
        />
        <Choices
          label="1つのサイトを待つ時間（siteTimeout）"
          showLabel
          items={TIMEOUTS}
          value={timeout}
          onPick={setTimeoutSeconds}
        />
      </div>
      <WaitChart fetchings={fetchings} span={total} now={total} />
      <p
        role="status"
        className="flex items-center gap-2 text-sm text-foreground"
      >
        <ListOrdered size={16} aria-hidden="true" className="text-primary" />
        <span>
          {total.toFixed(1)}秒で終わる。並ぶ順は、いつもsites.txtと同じ
        </span>
      </p>
    </LabFrame>
  );
}
