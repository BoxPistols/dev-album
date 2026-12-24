import { useEffect, useRef, useState } from "react";
import { Lightbulb, RotateCcw, Undo2 } from "lucide-react";
import { isDarkTheme, useTheme } from "@/contexts/ThemeContext";
import { filesWithBlank } from "@/features/nextjs/core/compile";
import { sameFiles } from "@/features/nextjs/core/files";
import FilePane from "@/features/nextjs/ui/FilePane";
import { TEXT_BUTTON } from "@/features/nextjs/ui/styles";
import { saveShared, withSaved } from "../core/shared";
import type { Files, ReactLabState, ReactSample } from "../types";
import ApiPane from "./ApiPane";
import BrowserPane from "./BrowserPane";
import StatusStrip from "./StatusStrip";
import { useReactLab } from "./useReactLab";

/** 枠の中身。変換の道具を含むので、ReactLabから遅らせて読み込む */
export default function Workbench({ sample, onState }: { sample: ReactSample; onState: (state: ReactLabState) => void }) {
  const { theme } = useTheme();
  const [files, setFiles] = useState<Files>(() => withSaved(sample, localStorage));
  const [isInherited, setInherited] = useState(() => !sameFiles(files, sample.files));
  /** 答えを見ている間、自分のコードを取っておく場所 */
  const [mine, setMine] = useState<Files | null>(null);
  const [active, setActive] = useState(sample.open);
  const blank = filesWithBlank(files).length > 0;
  const lab = useReactLab(sample, files, isDarkTheme(theme), blank);
  const { state, restart, run } = lab;
  const isMine = useRef(true);
  isMine.current = mine === null;

  useEffect(() => {
    onState(state);
    if (isMine.current && state.html !== "" && state.problems.length === 0) saveShared(sample, state.files, localStorage);
  }, [sample, state, onState]);

  const toggleAnswer = () => {
    if (mine) {
      setFiles(mine);
      setMine(null);
      return;
    }
    setMine(files);
    // 自分で書いた名前や作品は、答えを見ている間もそのまま使う
    const kept = Object.fromEntries((sample.shared ?? []).map((path) => [path, files[path]]));
    setFiles({ ...sample.files, ...kept, ...sample.answer });
    setActive(Object.keys(sample.answer)[0]);
  };
  const reset = () => {
    setMine(null);
    setInherited(false);
    setFiles(sample.files);
    setActive(sample.open);
    restart();
  };
  const notice = mine
    ? "答えのコードを動かしています。ミッションの操作で確かめられます"
    : isInherited
      ? "前に書いた名前や作品を、引き継いで表示しています"
      : "";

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
          {notice}
        </p>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <FilePane
          key={`files${run}`}
          sample={sample}
          files={files}
          onFiles={setFiles}
          active={active}
          onActivate={setActive}
          state={{ places: {}, problems: state.problems }}
        />
        <div className="min-w-0 space-y-3">
          <BrowserPane lab={lab} blank={blank} singlePage={sample.singlePage === true} isTall={sample.isTall === true} />
          <StatusStrip state={state} blank={blank} onOpen={(file) => file in files && setActive(file)} />
          {sample.apis && <ApiPane apis={sample.apis} lab={lab} />}
        </div>
      </div>
    </div>
  );
}
