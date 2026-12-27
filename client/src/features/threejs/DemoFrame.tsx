import type { ReactNode, RefObject } from "react";
import { Maximize, Pause, Play } from "lucide-react";

interface DemoFrameProps {
  title: string;
  /** 3Dの表示の高さ（px） */
  height: number;
  /** 中身の準備ができたか。できるまでは、準備中だと文字で伝える */
  loaded: boolean;
  /** 止める・全画面のボタン。渡さなければ出さない。onPausedChangeを省くと、全画面だけを出す */
  playback?: { paused: boolean; onPausedChange?: (paused: boolean) => void; onFullscreen: () => void };
  /** 3Dを入れる箱。画面に近づいたかを調べるのにも使う */
  holder: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}

const BAR_BUTTON =
  "inline-flex items-center gap-1 rounded px-2 py-0.5 text-foreground hover:bg-background transition-colors duration-150";

/** 3Dのデモの枠。題名の行の右に、止める・全画面のボタンを並べる。素のThree.jsのデモと、React Three Fiberのデモで共通 */
export default function DemoFrame({ title, height, loaded, playback, holder, children }: DemoFrameProps) {
  return (
    <div className="rounded-lg overflow-hidden border border-border">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-3 py-1.5 text-xs text-muted-foreground bg-muted border-b border-border">
        <span>{title}</span>
        {playback && (
          <span className="flex flex-shrink-0 gap-1">
            {playback.onPausedChange && (
              <button type="button" onClick={() => playback.onPausedChange?.(!playback.paused)} className={BAR_BUTTON}>
                {playback.paused ? <Play size={12} aria-hidden="true" /> : <Pause size={12} aria-hidden="true" />}
                {playback.paused ? "動かす" : "止める"}
              </button>
            )}
            {document.fullscreenEnabled && (
              <button type="button" onClick={playback.onFullscreen} className={BAR_BUTTON}>
                <Maximize size={12} aria-hidden="true" />
                全画面
              </button>
            )}
          </span>
        )}
      </div>
      <div ref={holder} className="relative isolate bg-muted" style={{ height }}>
        {!loaded && <p className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">3Dの表示を準備しています</p>}
        {children}
      </div>
    </div>
  );
}
