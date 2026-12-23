import { useState } from "react";
import { CircleDashed, FolderOpen, Plus } from "lucide-react";
import { SECONDARY_BUTTON } from "../ui/buttons";
import LabFrame from "../ui/LabFrame";
import { PROJECT_FILES } from "./folder";

const STAGES = [
  { label: "cargo newのあと", ran: false },
  { label: "cargo runのあと", ran: true },
];

/** cargoが作るファイルの役割と、作られる順番を見る */
export default function FolderMap() {
  const [stage, setStage] = useState(STAGES[0]);
  const [picked, setPicked] = useState(PROJECT_FILES[0]);

  return (
    <LabFrame
      title="meisaiフォルダの中身を見る"
      hint="ファイルを押すと、役割が出ます。cargo runのあとに切り替えると、増えるものが分かります。"
    >
      <div
        role="group"
        aria-label="いつの中身か"
        className="flex flex-wrap gap-2"
      >
        {STAGES.map((item) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={item === stage}
            onClick={() => setStage(item)}
            className={`${SECONDARY_BUTTON} aria-pressed:border-primary aria-pressed:font-bold`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="min-w-0 rounded-lg border border-border bg-card p-3">
          <p className="flex items-center gap-2 px-1 pb-2 font-mono text-sm font-bold text-foreground">
            <FolderOpen size={18} aria-hidden="true" className="text-primary" />
            meisai
          </p>
          <ul className="space-y-1 pl-4">
            {PROJECT_FILES.map((file) => {
              const { name, icon: Icon, madeByRun } = file;
              const missing = madeByRun && !stage.ran;
              return (
                <li key={name}>
                  <button
                    type="button"
                    aria-pressed={file === picked}
                    onClick={() => setPicked(file)}
                    className={`flex min-h-11 w-full items-center gap-2 rounded-lg border px-3 text-left text-sm transition-colors duration-150 hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-pressed:border-primary aria-pressed:font-bold ${missing ? "border-dashed border-border text-muted-foreground" : "border-transparent text-foreground"}`}
                  >
                    <Icon
                      size={16}
                      aria-hidden="true"
                      className={`shrink-0 ${missing ? "" : "text-primary"}`}
                    />
                    <span className="min-w-0 break-words font-mono">
                      {name}
                    </span>
                    {madeByRun && (
                      <span
                        className={`ml-auto inline-flex shrink-0 items-center gap-1 text-xs ${missing ? "" : "text-primary"}`}
                      >
                        {missing ? (
                          <CircleDashed size={14} aria-hidden="true" />
                        ) : (
                          <Plus size={14} aria-hidden="true" />
                        )}
                        {missing ? "まだ無い" : "増えた"}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div
          role="status"
          className="min-w-0 space-y-2 rounded-lg border border-border bg-card p-4 text-sm leading-relaxed text-foreground"
        >
          <p className="font-mono text-base font-bold">{picked.name}</p>
          {picked.npm && (
            <p className="text-muted-foreground">
              npmのプロジェクトの
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                {picked.npm}
              </code>
              にあたる
            </p>
          )}
          <p>{picked.text}</p>
          {picked.madeByRun && <p>最初のcargo runでできる。</p>}
        </div>
      </div>
    </LabFrame>
  );
}
