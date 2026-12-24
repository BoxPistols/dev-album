import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { isDarkTheme, useTheme } from "@/contexts/ThemeContext";
import LabFrame from "@/features/course/ui/LabFrame";
import { useNearViewport } from "@/hooks/useNearViewport";
import { findAutoImports, importLine } from "./core/auto-import";
import { usesRouter } from "./core/compile";
import { missionStateOf, newlyDone } from "./core/missions";
import type { VueFile, VueSample } from "./core/types";
import FilePane from "./ui/FilePane";
import InlineCode from "./ui/InlineCode";
import Missions from "./ui/Missions";
import ResultPane from "./ui/ResultPane";
import StatusStrip from "./ui/StatusStrip";
import { useVuePreview } from "./ui/useVuePreview";

export const TEXT_BUTTON =
  "inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-foreground hover:bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

/** Nuxtのまねをするときに、足したimportを見せる */
function AutoImportList({
  files,
  active,
}: {
  files: readonly VueFile[];
  active: string;
}) {
  const file = files.find(({ name }) => name === active) ?? files[0];
  const lines = findAutoImports(file, files).map(importLine);
  return (
    <div className="min-h-24 space-y-1 rounded-xl border border-border bg-card p-3">
      <p className="text-xs font-bold text-foreground">
        {file.name}に、この枠が足したimport
      </p>
      {lines.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          足したものはありません（使う名前が、ファイルの中でそろっている）
        </p>
      ) : (
        <ul className="font-mono text-xs leading-relaxed text-muted-foreground">
          {lines.map((line) => (
            <li key={line} className="break-words">
              {line}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** .vueを書き換えると、すぐ下（広い画面では右）の結果が変わる枠 */
export default function VuePlayground({ sample }: { sample: VueSample }) {
  const holder = useRef<HTMLDivElement>(null);
  const near = useNearViewport(holder);
  const { theme } = useTheme();
  const [files, setFiles] = useState<readonly VueFile[]>(sample.files);
  const [active, setActive] = useState(sample.files[0].name);
  const [achieved, setAchieved] = useState<ReadonlySet<string>>(new Set());
  const seenProblems = useRef<string[]>([]);
  const preview = useVuePreview({
    files,
    enabled: near,
    isDark: isDarkTheme(theme),
    nuxt: sample.nuxt,
  });
  const { state } = preview;
  const edited = files.some(({ code }, i) => code !== sample.files[i].code);

  const change = useCallback((name: string, code: string) => {
    setFiles((current) =>
      current.map((file) => (file.name === name ? { ...file, code } : file)),
    );
  }, []);

  useEffect(() => {
    for (const { title } of state.problems) {
      if (!seenProblems.current.includes(title)) {
        seenProblems.current.push(title);
      }
    }
    const mission = missionStateOf(
      state,
      files,
      sample.files,
      seenProblems.current,
    );
    setAchieved((current) => {
      const added = newlyDone(sample.missions, current, mission);
      return added.length > 0 ? new Set([...current, ...added]) : current;
    });
  }, [state, files, sample]);

  return (
    <div ref={holder}>
      <LabFrame title={sample.title} hint={<InlineCode text={sample.lead} />}>
        {sample.missions.length > 0 && (
          <Missions
            missions={sample.missions.map(({ id, text }) => ({
              id,
              text: <InlineCode text={text} />,
            }))}
            achieved={achieved}
          />
        )}
        <div className="grid gap-3 lg:grid-cols-2">
          <FilePane
            files={files}
            initial={sample.files}
            active={active}
            onActivate={setActive}
            onChange={change}
            problem={state.problems[0]}
            readOnly={sample.readOnly}
            actions={
              <button
                type="button"
                onClick={() => setFiles(sample.files)}
                // disabledにすると、押した直後にフォーカスの場所が失われる
                aria-disabled={!edited}
                className={TEXT_BUTTON}
              >
                <RotateCcw size={14} aria-hidden="true" />
                コードを戻す
              </button>
            }
          />
          <ResultPane
            preview={preview}
            title={sample.title}
            initialView={sample.view}
            routed={usesRouter(files)}
          />
        </div>
        <StatusStrip preview={preview} />
        {sample.nuxt && <AutoImportList files={files} active={active} />}
        {sample.note && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            <InlineCode text={sample.note} />
          </p>
        )}
      </LabFrame>
    </div>
  );
}
