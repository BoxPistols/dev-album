import { useState } from "react";
import { FileBox } from "lucide-react";
import OSToggle from "@/components/OSToggle";
import { useOS } from "@/contexts/OSContext";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import Terminal from "@/features/course/ui/Terminal";
import { TARGETS, buildCommand, fileOf } from "./build";

const ITEMS = TARGETS.map((value) => ({ label: value.label, value }));

/** 配る先のPCを選ぶと、そのPCで動くファイルを作るコマンドが出る */
export default function BuildLab() {
  const { selectedOS } = useOS();
  const [target, setTarget] = useState(TARGETS[0]);
  return (
    <LabFrame
      title="どのPCで動かすかを選ぶ"
      hint="動かす先を選ぶと、コマンドが変わります。Macで、Windows用のファイルを作ることもできます。"
    >
      <div>
        <p className="mb-1 text-xs text-muted-foreground">
          いま使っているPC（WindowsはPowerShell）
        </p>
        <OSToggle />
      </div>
      <Choices
        label="動かす先のPC"
        showLabel
        items={ITEMS}
        value={target}
        onPick={setTarget}
      />
      <Terminal
        run={{ cmd: buildCommand(target, selectedOS) }}
        prompt={selectedOS === "windows" ? ">" : "$"}
      />
      <p
        role="status"
        className="flex items-center gap-2 text-sm text-foreground"
      >
        <FileBox size={18} aria-hidden="true" className="text-primary" />
        <span>
          <strong className="font-mono">{fileOf(target)}</strong>
          が1つできる。{target.label}で動く
        </span>
      </p>
    </LabFrame>
  );
}
