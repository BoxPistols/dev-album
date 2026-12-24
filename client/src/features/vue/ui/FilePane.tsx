import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { CircleAlert, FileCode2, Pencil } from "lucide-react";
import {
  MarkButtons,
  type EditorHandle,
  type LineMark,
} from "@/components/editor-marks";
import type { Problem, VueFile } from "../core/types";
import SfcEditor, { editorHeightOf } from "./SfcEditor";

/** 左右の矢印・Home・Endで選ぶ、タブの並びのキー操作 */
export function useTabKeys(count: number, select: (index: number) => void) {
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const next = {
      ArrowRight: (index + 1) % count,
      ArrowLeft: (index - 1 + count) % count,
      Home: 0,
      End: count - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(next);
    tabs.current[next]?.focus();
  };
  return { tabs, onKeyDown };
}

export const TAB_BUTTON =
  "min-h-11 shrink-0 rounded-md px-3 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";
export const tabStateClass = (selected: boolean) =>
  selected
    ? "bg-primary text-primary-foreground"
    : "text-foreground hover:bg-background";

export interface FilePaneHandle {
  /** そのファイルを開いて、印の行へ動く */
  goTo: (file: string, mark: LineMark) => void;
}

/** 書き換える側。ファイルが2つ以上あるときは、タブで切り替える */
export default function FilePane({
  files,
  initial,
  active,
  onActivate,
  onChange,
  problem,
  readOnly = [],
  actions,
  marks = {},
  ref,
}: {
  files: readonly VueFile[];
  initial: readonly VueFile[];
  active: string;
  onActivate: (name: string) => void;
  onChange: (name: string, code: string) => void;
  problem?: Problem;
  readOnly?: readonly string[];
  actions?: ReactNode;
  /** ファイルごとの、書き換える行 */
  marks?: Readonly<Record<string, readonly LineMark[]>>;
  ref?: Ref<FilePaneHandle>;
}) {
  const id = useId();
  const index = Math.max(
    0,
    files.findIndex(({ name }) => name === active),
  );
  const file = files[index];
  const { tabs, onKeyDown } = useTabKeys(files.length, (i) =>
    onActivate(files[i].name),
  );
  // いちばん長いファイルに合わせ、タブを替えても高さが変わらないようにする
  const height = Math.max(...initial.map(({ code }) => editorHeightOf(code)));
  const several = files.length > 1;

  const editor = useRef<EditorHandle>(null);
  // ほかのファイルの行へ動くときは、エディタが入れ替わってから動く
  const waiting = useRef<LineMark | null>(null);
  useEffect(() => {
    if (!waiting.current) return;
    editor.current?.goTo(waiting.current);
    waiting.current = null;
  }, [file.name]);
  useImperativeHandle(ref, () => ({
    goTo(name, mark) {
      if (name === file.name) return editor.current?.goTo(mark);
      waiting.current = mark;
      onActivate(name);
    },
  }));
  const fileMarks = marks[file.name] ?? [];

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-2 border-b border-border bg-card px-2">
        {several ? (
          <div
            role="tablist"
            aria-label="ファイル"
            className="flex min-w-0 max-w-full gap-1 overflow-x-auto"
          >
            {files.map(({ name }, i) => (
              <button
                key={name}
                ref={(element) => {
                  tabs.current[i] = element;
                }}
                type="button"
                role="tab"
                id={`${id}-tab-${i}`}
                aria-selected={i === index}
                aria-controls={`${id}-panel`}
                tabIndex={i === index ? 0 : -1}
                onClick={() => onActivate(name)}
                onKeyDown={(event) => onKeyDown(event, i)}
                className={`${TAB_BUTTON} relative font-mono ${tabStateClass(i === index)}`}
              >
                {name}
                {problem?.file === name && problem.kind !== "warning" && (
                  <>
                    <span className="sr-only">（間違いあり）</span>
                    {/* 幅を変えずに角へ重ね、隣の操作が次の行へ落ちるのを防ぐ */}
                    <CircleAlert
                      size={12}
                      aria-hidden="true"
                      className="absolute right-0.5 top-1"
                    />
                  </>
                )}
                {problem?.file !== name &&
                  marks[name]?.some(({ state }) => state === "todo") && (
                    <>
                      <span className="sr-only">（空欄あり）</span>
                      <Pencil
                        size={11}
                        aria-hidden="true"
                        className="absolute right-0.5 top-1"
                      />
                    </>
                  )}
              </button>
            ))}
          </div>
        ) : (
          <p className="flex min-w-0 items-center gap-1.5 px-1 font-mono text-xs font-medium text-foreground">
            <FileCode2
              size={14}
              aria-hidden="true"
              className="shrink-0 text-primary"
            />
            <span className="truncate">{file.name}</span>
          </p>
        )}
        <div className="ml-auto flex shrink-0 items-center">{actions}</div>
      </div>
      <div
        {...(several && {
          role: "tabpanel",
          id: `${id}-panel`,
          "aria-labelledby": `${id}-tab-${index}`,
        })}
      >
        {fileMarks.length > 0 && (
          <div className="border-b border-[#313244] bg-[#181825] px-3 py-2">
            <MarkButtons
              marks={fileMarks}
              onSelect={(mark) => editor.current?.goTo(mark)}
            />
          </div>
        )}
        <SfcEditor
          ref={editor}
          key={file.name}
          file={file.name}
          code={file.code}
          onChange={(code) => onChange(file.name, code)}
          height={height}
          problemLine={problem?.file === file.name ? problem.line : undefined}
          readOnly={readOnly.includes(file.name)}
          marks={fileMarks}
        />
      </div>
    </div>
  );
}
