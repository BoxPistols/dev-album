import { useState } from "react";
import { CalendarClock, FileText, FileX } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import CodeLines from "@/features/course/ui/CodeLines";
import LabFrame from "@/features/course/ui/LabFrame";
import StepControls from "@/features/course/ui/StepControls";
import { DEFER_CASES, LIST_SOURCE } from "./defer";

const ITEMS = DEFER_CASES.map((value) => ({ label: value.label, value }));

/** deferで予約した処理が、いつ動くかを1行ずつ見る */
export default function DeferStepper() {
  const [picked, setPicked] = useState(DEFER_CASES[0]);
  const [index, setIndex] = useState(0);
  const { line, text, reserved, open } = picked.steps[index];
  const FileIcon = open ? FileText : FileX;

  return (
    <LabFrame
      title="ファイルを閉じるのは、いつか"
      hint="「次へ」を押すと、1行ずつ進みます。予約した処理が、どこで動くかを見てください。"
    >
      <Choices
        label="ファイルの有無"
        items={ITEMS}
        value={picked}
        onPick={(value) => {
          setPicked(value);
          setIndex(0);
        }}
      />
      <CodeLines source={LIST_SOURCE} active={line} />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <p className="flex items-center gap-2 rounded-lg border border-border bg-card p-3 text-sm text-foreground">
          <FileIcon size={18} aria-hidden="true" className="text-primary" />
          ファイル: {open ? "開いている" : "開いていない"}
        </p>
        <p className="flex items-center gap-2 rounded-lg border border-border bg-card p-3 text-sm text-foreground">
          <CalendarClock
            size={18}
            aria-hidden="true"
            className="text-primary"
          />
          予約: {reserved ? "file.Close()" : "なし"}
        </p>
      </div>
      <p role="status" className="min-h-12 text-sm text-foreground">
        {text}
      </p>
      <StepControls
        index={index}
        count={picked.steps.length}
        onChange={setIndex}
      />
    </LabFrame>
  );
}
