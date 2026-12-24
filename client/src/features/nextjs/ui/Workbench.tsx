import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Lightbulb, Monitor, RotateCcw, Server, Share2, Undo2, type LucideIcon } from "lucide-react";
import { isDarkTheme, useTheme } from "@/contexts/ThemeContext";
import { filesWithBlank } from "../core/compile";
import { applyFiles, sameFiles } from "../core/files";
import type { LabState, NextSample, PanelId } from "../core/types";
import BrowserPane from "./BrowserPane";
import Controls, { hasControls } from "./Controls";
import DeliveredPanel from "./DeliveredPanel";
import FilePane from "./FilePane";
import ServerLog from "./ServerLog";
import SharePanel from "./SharePanel";
import StatusStrip from "./StatusStrip";
import { PANE, TEXT_BUTTON } from "./styles";
import { useLab, type Files } from "./useLab";

const PANELS: { id: PanelId; title: string; Icon: LucideIcon }[] = [
  { id: "server", title: "サーバーの記録", Icon: Server },
  { id: "browser", title: "ブラウザに届いた物", Icon: Monitor },
  { id: "share", title: "検索とSNSの見え方", Icon: Share2 },
];

const firstFile = ({ open, files }: NextSample) => open ?? ("app/page.tsx" in files ? "app/page.tsx" : Object.keys(files)[0]);

/** 動いた場所の記録。タブで、サーバーの側とブラウザの側を切り替える */
function Panels({ state, sample: { panel: initial = "server", assets } }: { state: LabState; sample: NextSample }) {
  const id = useId();
  const [shown, setShown] = useState<PanelId>(initial);
  const panels = PANELS.filter((panel) => panel.id !== "share" || initial === "share");
  const tabs = useRef<Partial<Record<PanelId, HTMLButtonElement | null>>>({});
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const step = event.key === "ArrowRight" ? 1 : panels.length - 1;
    const next = panels[(panels.findIndex((panel) => panel.id === shown) + step) % panels.length].id;
    setShown(next);
    tabs.current[next]?.focus();
  };
  const { length } = state.delivered.clientFiles;
  return (
    <div className={`${PANE} flex h-96 flex-col lg:h-auto lg:min-h-80 lg:flex-1`}>
      <div role="tablist" aria-label="動いた場所の記録" className="flex border-b border-border bg-muted">
        {panels.map((panel) => (
          <button
            key={panel.id}
            ref={(element) => {
              tabs.current[panel.id] = element;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${panel.id}`}
            aria-selected={shown === panel.id}
            aria-controls={`${id}-panel`}
            tabIndex={shown === panel.id ? 0 : -1}
            onClick={() => setShown(panel.id)}
            onKeyDown={onKeyDown}
            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 border-b-2 px-2 text-xs text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
              shown === panel.id ? "border-primary bg-card font-bold" : "border-transparent"
            }`}
          >
            <panel.Icon size={14} aria-hidden="true" className="shrink-0" />
            {panel.title}
            {panel.id === "browser" && length > 0 && `（部品${length}）`}
          </button>
        ))}
      </div>
      <div className="relative flex-1">
        <div
          role="tabpanel"
          id={`${id}-panel`}
          aria-labelledby={`${id}-tab-${shown}`}
          tabIndex={0}
          className="absolute inset-0 overflow-y-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
        >
          {shown === "server" && <ServerLog log={state.log} build={state.build} />}
          {shown === "browser" && <DeliveredPanel state={state} />}
          {shown === "share" && <SharePanel state={state} assets={assets} />}
        </div>
      </div>
    </div>
  );
}

/** 枠の中身。変換の道具とReactを含むので、NextPlaygroundから遅らせて読み込む */
export default function Workbench({ sample, onState }: { sample: NextSample; onState: (state: LabState) => void }) {
  const { theme } = useTheme();
  const [files, setFiles] = useState<Files>(sample.files);
  /** 答えを見ている間、自分のコードを取っておく場所 */
  const [mine, setMine] = useState<Files | null>(null);
  const [active, setActive] = useState(() => firstFile(sample));
  const lab = useLab(sample, files, isDarkTheme(theme));
  const { state, act, restart, run } = lab;
  const blank = filesWithBlank(files).length > 0;
  const open = (file: string) => file in files && setActive(file);

  useEffect(() => onState(state), [state, onState]);

  const change = (next: Files, path = active) => {
    setFiles(next);
    setActive(path in next ? path : (Object.keys(next)[0] ?? ""));
  };
  const toggleAnswer = () => {
    if (mine) {
      change(mine);
      setMine(null);
      return;
    }
    const answer = applyFiles(sample.files, sample.answer);
    setMine(files);
    // 答えで変わったファイルを開く
    change(answer, Object.keys(sample.answer).find((path) => sample.answer[path] !== null) ?? active);
  };
  const reset = () => {
    setMine(null);
    change(sample.files, firstFile(sample));
    restart();
  };
  // ビルドを始めたあとに書き換えた分は、もう一度ビルドするまで画面に出ない
  const needsBuild = state.build !== null && state.built !== null && !sameFiles(state.built, files);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-2">
        <button type="button" onClick={toggleAnswer} aria-pressed={mine !== null} className={TEXT_BUTTON}>
          {mine ? <Undo2 size={14} aria-hidden="true" /> : <Lightbulb size={14} aria-hidden="true" />}
          {mine ? "自分のコードに戻る" : "答えを見る"}
        </button>
        <button type="button" onClick={reset} className={TEXT_BUTTON}>
          <RotateCcw size={14} aria-hidden="true" />
          はじめから
        </button>
        <p role="status" className="min-w-0 text-xs text-muted-foreground">
          {mine ? "答えのコードを動かしています。ミッションの操作で確かめられます" : ""}
        </p>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <FilePane key={`files${run}`} sample={sample} files={files} onFiles={change} active={active} onActivate={setActive} state={state} />
          <StatusStrip state={state} blank={blank} mode={sample.mode} onOpen={open} />
          {hasControls(sample) && <Controls key={run} sample={sample} lab={lab} needsBuild={needsBuild} />}
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <BrowserPane lab={lab} files={files} blank={blank} onOpenUrl={(url) => act((session) => session.open(url))} />
          <Panels state={state} sample={sample} />
        </div>
      </div>
    </div>
  );
}
