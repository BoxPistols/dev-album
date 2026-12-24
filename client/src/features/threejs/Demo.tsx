import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { isDarkTheme, useTheme } from "@/contexts/ThemeContext";
import { useNearViewport } from "@/hooks/useNearViewport";
import { buildThreePreviewHtml, PREVIEW_SANDBOX } from "@/lib/preview";
import CodeFold from "./CodeFold";
import DemoFrame from "./DemoFrame";
import { useDemoChannel, type DemoParams } from "./useDemoChannel";

/** 長いデモを分けた部品。つないだ順に1本のコードとして動く */
export interface DemoPart {
  /** 何の部品か（例: 「空」） */
  name: string;
  code: string;
  /** コードをまとめて載せている別のページの題名。Markdownの書き出しでは、コードを繰り返さずにこの題名を載せる */
  shownIn?: string;
}

interface DemoProps {
  title: string;
  /** プレビューで動かす全コード（素のThree.js）。長いデモは部品に分けて渡す */
  code: string | readonly DemoPart[];
  /** 3Dの表示の高さ（px） */
  height?: number;
  /** 3Dの上に置く操作（スライダー・切り替え） */
  controls?: ReactNode;
  /** 動いているデモに渡す値。渡すとプレビューを作り直さず、一時停止と全画面のボタンも出す */
  params?: DemoParams;
  /** 操作のたびに作り直すデモでも、一時停止と全画面のボタンを出す。`STAGE`の上で動き続けるデモに付ける */
  pausable?: boolean;
}

const REBUILD_DELAY_MS = 300;

// 長いデモをCodePreviewに渡すと、プレビューがコード欄と同じ高さまで伸びて縦長になる。
// 3Dは指定した高さのiframeで見せ、全コードは折りたたみで読めるようにする。
// paramsが無いデモは、操作で値が変わったら、少し待ってからプレビューを作り直す
export default function Demo({ title, code, height = 300, controls, params, pausable = false }: DemoProps) {
  const source = typeof code === "string" ? code : code.map((part) => part.code).join("\n");
  const [shown, setShown] = useState(source);
  const [loaded, setLoaded] = useState(false);
  const { theme } = useTheme();
  const holder = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const near = useNearViewport(holder);
  const live = params !== undefined;
  const hasButtons = live || pausable;
  const { paused, setPaused } = useDemoChannel(frame, params, hasButtons);
  // 枠いっぱいに描くデモは背景色が見えないので、テーマを切り替えても作り直さない
  const dark = live || isDarkTheme(theme);
  useEffect(() => {
    const timer = window.setTimeout(() => setShown(source), REBUILD_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [source]);
  // 全画面にした後、そのまま矢印キーで見回せるように、3Dを選んだ状態にする
  const openFullscreen = async () => {
    await frame.current?.requestFullscreen();
    frame.current?.contentDocument?.querySelector("canvas")?.focus();
  };

  return (
    <div className="mb-8">
      {controls && <div className="space-y-3 mb-3 p-4 bg-card border border-border rounded-lg">{controls}</div>}
      <DemoFrame
        title={title}
        height={height}
        loaded={loaded}
        holder={holder}
        playback={hasButtons ? { paused, onPausedChange: setPaused, onFullscreen: () => void openFullscreen() } : undefined}
      >
        {near && (
          <iframe
            ref={frame}
            key={shown}
            srcDoc={buildThreePreviewHtml(shown, dark)}
            onLoad={() => setLoaded(true)}
            sandbox={PREVIEW_SANDBOX}
            title={`プレビュー: ${title}`}
            className={`block w-full h-full border-0 ${loaded ? "" : "invisible"}`}
          />
        )}
      </DemoFrame>
      {typeof code === "string" ? (
        <CodeFold summary="このデモの全コードを見る" title={title} code={code} />
      ) : (
        <div className="mt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">このデモの全コード（上から順につなぐと、1本のコードとして動きます）</p>
            <CopyAll code={source} />
          </div>
          {code.map((part) => (
            <CodeFold
              key={part.name}
              summary={part.shownIn ? `${part.name}（説明は「${part.shownIn}」のページ）` : part.name}
              title={part.name}
              code={part.code}
            />
          ))}
        </div>
      )}
    </div>
  );
}

const COPIED_MS = 2000;

/** 分けて載せた部品を、つないだ1本のコードとしてコピーするボタン */
function CopyAll({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), COPIED_MS);
  };
  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground hover:text-foreground transition-colors duration-150"
    >
      {copied ? <Check size={12} className="text-primary" aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
      <span aria-live="polite">{copied ? "コピーしました" : "全部をつないでコピー"}</span>
    </button>
  );
}

interface ToggleProps {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

export function Toggle({ label, value, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      aria-pressed={value}
      onClick={() => onChange(!value)}
      className={`text-sm px-3 py-1.5 rounded-md border transition-colors duration-150 ${
        value ? "border-primary bg-primary/10 text-foreground font-semibold" : "border-border text-muted-foreground hover:text-foreground"
      }`}
    >
      <span className="inline-flex items-center gap-1">{value && <Check size={14} className="text-primary" aria-hidden="true" />}{label}</span>
    </button>
  );
}
