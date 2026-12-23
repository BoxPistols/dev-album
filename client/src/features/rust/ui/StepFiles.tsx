import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, FilePen, FilePlus2, FileText } from "lucide-react";
import CodeBlock from "@/components/CodeBlock";
import { filesOf } from "../core/step-files";
import { NewTabLink, languageOf, ALL_CODE_ID } from "./parts";
import { PLACES } from "./places";

const CHANGE = {
  new: { icon: FilePlus2, label: "新しい" },
  edit: { icon: FilePen, label: "変えた" },
} as const;

const REPOSITORY =
  "https://github.com/BoxPistols/dev-album/tree/main/tutorials/rust";

/** このページを終えた時点の、プロジェクトの全ファイル */
export default function StepFiles({
  step,
}: {
  /** tutorials/rustの下のフォルダ */
  step: string;
}) {
  const files = useMemo(() => filesOf(step), [step]);
  const [name, setName] = useState(files[0].name);
  const file = files.find((f) => f.name === name) ?? files[0];

  // ほかのページのリンクから来たときは、開いて、そこまで送る
  // （useAutoHeadingIdsは、ページの読み込みが遅いと間に合わない）
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const box = details.current;
    if (!box || window.location.hash !== `#${ALL_CODE_ID}`) return;
    box.open = true;
    box.scrollIntoView();
  }, []);

  return (
    <details
      ref={details}
      id={ALL_CODE_ID}
      className="group not-prose scroll-mt-24 rounded-xl border border-border bg-card"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl p-4 text-sm font-bold text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
        <ChevronRight
          size={16}
          aria-hidden="true"
          className="shrink-0 text-primary transition-transform duration-150 group-open:rotate-90"
        />
        このページまでの全コード
      </summary>
      <div className="space-y-3 border-t border-border p-4">
        <div
          role="group"
          aria-label="ファイル"
          className="flex flex-wrap gap-2"
        >
          {files.map((f) => {
            const { icon: Icon, label } = f.change
              ? CHANGE[f.change]
              : { icon: FileText, label: "" };
            return (
              <button
                key={f.name}
                type="button"
                aria-pressed={f.name === file.name}
                onClick={() => setName(f.name)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs text-foreground transition-colors duration-150 hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-pressed:border-primary aria-pressed:font-bold"
              >
                <Icon size={14} aria-hidden="true" className="text-primary" />
                {f.name}
                {label && (
                  <span className="text-muted-foreground">（{label}）</span>
                )}
              </button>
            );
          })}
        </div>
        <CodeBlock
          code={file.code}
          language={languageOf(file.name)}
          title={file.name}
          badge={PLACES.write.label}
          showLineNumbers={false}
        />
        <NewTabLink href={`${REPOSITORY}/${step}`}>
          GitHubでフォルダごと見る
        </NewTabLink>
      </div>
    </details>
  );
}
