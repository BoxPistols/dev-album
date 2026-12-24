import {
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { CheckCircle2, CornerDownLeft, RotateCcw } from "lucide-react";
import { PRIMARY_BUTTON } from "@/features/course/ui/buttons";
import type { Note, World } from "../engine/types";
import { complete } from "../core/complete";
import { placeOf, type Entry } from "../core/session";

const NOTE_LABELS: Record<Note["kind"], string> = {
  done: "起きたこと",
  help: "直し方",
  limit: "この端末では",
};

/** 指で触る画面では、ボタンを押すたびにキーボードが開かないようにする */
const hasFinePointer = () =>
  typeof window.matchMedia !== "function" ||
  window.matchMedia("(pointer: fine)").matches;

function LogEntry({ entry }: { entry: Entry }) {
  if (entry.kind === "edit")
    return (
      <p className="font-sans text-sm leading-relaxed text-muted-foreground">
        （{entry.text}）
      </p>
    );
  return (
    <div>
      <p className="break-words text-sm text-foreground">
        <span className="text-muted-foreground">{entry.place} $ </span>
        <span className="font-bold">{entry.text}</span>
      </p>
      {entry.output && (
        <pre className="mt-0.5 whitespace-pre-wrap break-words text-xs leading-5 text-foreground">
          {entry.output}
        </pre>
      )}
    </div>
  );
}

/** 出力の記録と、1行の入力欄 */
export default function TerminalPane({
  isSmall,
  world,
  entries,
  typed,
  note,
  progress,
  finish,
  commands,
  onRun,
  onReset,
}: {
  isSmall: boolean;
  world: World;
  entries: readonly Entry[];
  typed: readonly string[];
  note: Note | null;
  /** 直前の操作でミッションを達成したときに、説明の前に出す文 */
  progress: string | null;
  /** ミッションを全部達成したときに出す文 */
  finish: string | null;
  commands: readonly string[];
  onRun: (lines: readonly string[]) => void;
  onReset: () => void;
}) {
  const [value, setValue] = useState("");
  /** 履歴をさかのぼった数。0は、いま打っている行 */
  const [back, setBack] = useState(0);
  const [draft, setDraft] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const id = useId();

  // 出力が長いときは、打った行が見えるところで止める
  const newest = entries.at(-1)?.id;
  useEffect(() => {
    const box = log.current;
    const last = box?.lastElementChild;
    if (box && last instanceof HTMLElement)
      box.scrollTop = Math.min(last.offsetTop - 8, box.scrollHeight);
  }, [newest]);

  const type = (text: string) => {
    setValue(text);
    setBack(0);
  };
  const runLines = (lines: readonly string[]) => {
    onRun(lines);
    type("");
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (value.trim()) runLines([value]);
  };
  const recall = (next: number) => {
    if (next < 0 || next > typed.length) return;
    if (back === 0) setDraft(value);
    setBack(next);
    setValue(next === 0 ? draft : typed[typed.length - next]);
  };
  const press = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      recall(back + (event.key === "ArrowUp" ? 1 : -1));
    } else if (event.key === "Tab" && !event.shiftKey) {
      // 入れる続きが無いときは、ふつうのTabと同じく次へ進む
      const next = complete(world, value);
      if (next === null) return;
      event.preventDefault();
      type(next);
    }
  };
  const paste = (event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData("text").replace(/\r\n?/g, "\n");
    if (!text.includes("\n")) return;
    event.preventDefault();
    const lines = text.split("\n");
    const rest = lines.pop() ?? "";
    runLines(lines.filter((line) => line.trim()));
    setValue(rest);
  };

  return (
    <div className="min-w-0 space-y-2">
      <div>
        <p id={`${id}-commands`} className="text-xs text-muted-foreground">
          よく使うコマンド（押すと入力欄に入ります）
        </p>
        <div
          role="group"
          aria-labelledby={`${id}-commands`}
          className="mt-1 flex gap-1.5 overflow-x-auto p-0.5 @2xl:flex-wrap @2xl:overflow-visible"
        >
          {commands.map((command) => (
            <button
              key={command}
              type="button"
              onClick={() => {
                type(command);
                if (hasFinePointer()) input.current?.focus();
              }}
              className="min-h-9 shrink-0 whitespace-nowrap rounded-lg border border-border bg-card px-2.5 font-mono text-xs text-foreground transition duration-150 hover:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {command}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-background font-mono">
        <div className="flex items-center justify-between gap-2 border-b border-border bg-card px-3">
          <span className="font-sans text-xs font-bold text-foreground">
            練習用の端末
          </span>
          <button
            type="button"
            onClick={onReset}
            className="-mr-2 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 font-sans text-xs text-foreground hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
          >
            <RotateCcw size={14} aria-hidden="true" />
            最初の状態に戻す
          </button>
        </div>
        <div
          ref={log}
          role="log"
          aria-label="端末の出力"
          tabIndex={0}
          className={`relative space-y-3 overflow-y-auto p-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
            isSmall ? "h-48" : "h-60 @2xl:h-80"
          }`}
        >
          {entries.length === 0 && (
            <p className="font-sans text-sm leading-relaxed text-muted-foreground">
              下の入力欄にコマンドを打って、Enterで実行します。まず「git
              status」を試すと、いまの状態が分かります。
            </p>
          )}
          {entries.map((entry) => (
            <LogEntry key={entry.id} entry={entry} />
          ))}
        </div>
        <form
          onSubmit={submit}
          className="border-t border-border bg-card p-2 space-y-1"
        >
          <label
            htmlFor={`${id}-input`}
            className="block break-all px-1 text-xs text-muted-foreground"
          >
            <span className="sr-only">コマンドの入力。いまの場所: </span>
            {placeOf(world)} $
          </label>
          <div className="flex gap-2">
            <input
              ref={input}
              id={`${id}-input`}
              value={value}
              onChange={(event) => type(event.target.value)}
              onKeyDown={press}
              onPaste={paste}
              aria-describedby={`${id}-keys`}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary @2xl:text-sm"
            />
            <button type="submit" className={`${PRIMARY_BUTTON} shrink-0`}>
              <CornerDownLeft size={16} aria-hidden="true" />
              実行
            </button>
          </div>
        </form>
      </div>
      {/* 高さを決めておき、長い説明は中で送って読む */}
      <div
        role="group"
        aria-label="直前の操作の説明"
        tabIndex={0}
        className="h-28 overflow-y-auto rounded-xl border border-border bg-card px-3 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
      >
        <p role="status" className="text-sm leading-relaxed text-foreground">
          <span className="mr-2 text-xs font-bold text-muted-foreground">
            {note ? NOTE_LABELS[note.kind] : "ここに説明が出ます"}
          </span>
          {progress && (
            <span className="mr-2 whitespace-nowrap text-xs font-bold text-foreground">
              <CheckCircle2
                size={14}
                aria-hidden="true"
                className="mr-1 inline align-text-bottom text-emerald-700 dark:text-emerald-300"
              />
              {progress}
            </span>
          )}
          {note?.text}
        </p>
      </div>
      {/* 入力欄より下に出し、打っている場所が動かないようにする */}
      <div role="status">
        {finish && (
          <p className="flex items-start gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm leading-relaxed text-foreground">
            <CheckCircle2
              size={18}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-300"
            />
            <span className="min-w-0">全部達成しました。{finish}</span>
          </p>
        )}
      </div>
      <p id={`${id}-keys`} className="text-xs text-muted-foreground">
        Enterで実行、上下キーで前に打った行、Tabで続きの補完、clearで画面を消します。
      </p>
    </div>
  );
}
