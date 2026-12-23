import { useRef, useState } from "react";
import { Maximize, Pause, Play } from "lucide-react";
import type { SeabedOptions, SeabedStats } from "./harbor";
import { useSeabedScene } from "./useSeabedScene";

interface SeabedViewerProps {
  title: string;
  /** 自動の動きは、この部品の「止める」ボタンが決める */
  options: Omit<SeabedOptions, "moving">;
  height?: number;
  /** 計測値の欄を、3Dの下に出す */
  showStats?: boolean;
  onStats?: (stats: SeabedStats) => void;
  onEvent?: (message: string) => void;
  onError?: () => void;
}

/** OSの「視差効果を減らす」などの、動きを減らす設定 */
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const BAR_BUTTON =
  "inline-flex items-center gap-1 rounded px-2 py-0.5 text-foreground hover:bg-background transition-colors duration-150";
// キーボードで選んだ印。枠の角丸で外側が切れるので、内側に出す。
// 3Dの背景はどのテーマでも明るいので、テーマの色を使わず、青と白の2本で囲む（iframeのデモと同じ見た目）
const FOCUS_RING = [
  "has-[>canvas:focus-visible]:outline-3 has-[>canvas:focus-visible]:-outline-offset-3 has-[>canvas:focus-visible]:outline-[#1f5cdb]",
  "[&>canvas:focus-visible]:outline-2 [&>canvas:focus-visible]:-outline-offset-5 [&>canvas:focus-visible]:outline-white",
].join(" ");
const count = (value: number) => value.toLocaleString("ja-JP");

/** 計測値の並び。3Dに重ねず、下の欄に出す */
const readings = (stats: SeabedStats | null): readonly [label: string, value: string][] => [
  ["fps", stats ? count(stats.fps) : "—"],
  ["描画の処理", stats ? `${stats.frameMs.toFixed(2)}ms` : "—"],
  ["ドローコール", stats ? count(stats.calls) : "—"],
  ["三角形", stats ? count(stats.triangles) : "—"],
  ["影の撮影", stats ? `${stats.shadowShots.toFixed(0)}回／フレーム` : "—"],
  ["描いた画素", stats ? `${count(stats.width)}×${count(stats.height)}` : "—"],
  ["GPU上の形", stats ? count(stats.geometries) : "—"],
  ["GPU上の画像", stats ? count(stats.textures) : "—"],
];

/** ページの中に直接描く3Dの枠。題名と操作のボタンを上に、計測値を下に出す */
export default function SeabedViewer({
  title, options, height = 420, showStats = true, onStats, onEvent, onError,
}: SeabedViewerProps) {
  const holderRef = useRef<HTMLDivElement>(null);
  const [stats, setStats] = useState<SeabedStats | null>(null);
  const [failed, setFailed] = useState(false);
  const [lost, setLost] = useState(false);
  // 動きを減らす設定の人には、止めた状態で始める
  const [moving, setMoving] = useState(
    () => typeof window === "undefined" || !window.matchMedia(REDUCED_MOTION_QUERY).matches,
  );
  // 狭い画面では、模型の上下が余りすぎない高さにする
  const frame = { height: `min(${height}px, 76vw)` };
  useSeabedScene(holderRef, { ...options, moving }, {
    onStats: (next) => { setStats(next); onStats?.(next); },
    onEvent,
    onLost: setLost,
    onError: () => { setFailed(true); onError?.(); },
  });
  const openFullscreen = async () => {
    await holderRef.current?.requestFullscreen();
    holderRef.current?.querySelector("canvas")?.focus();           // そのまま矢印キーで見回せる
  };

  if (failed) {
    return (
      <div
        className="grid place-items-center p-6 rounded-lg border border-border bg-muted text-sm text-center text-muted-foreground"
        style={frame}
      >
        この環境ではWebGLが使えないため、3Dを表示できません。本文とコードはそのまま読めます。
      </div>
    );
  }
  return (
    <div className="rounded-lg overflow-hidden border border-border">
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs text-muted-foreground bg-muted border-b border-border">
        <span>{title}</span>
        <span className="flex flex-shrink-0 gap-1">
          <button type="button" onClick={() => setMoving(!moving)} className={BAR_BUTTON}>
            {moving ? <Pause size={12} aria-hidden="true" /> : <Play size={12} aria-hidden="true" />}
            {moving ? "止める" : "動かす"}
          </button>
          {typeof document !== "undefined" && document.fullscreenEnabled && (
            <button type="button" onClick={() => void openFullscreen()} className={BAR_BUTTON}>
              <Maximize size={12} aria-hidden="true" />
              全画面
            </button>
          )}
        </span>
      </div>
      {/* canvasは、この中に3Dの側が作る */}
      <div ref={holderRef} className={`relative bg-muted ${FOCUS_RING}`} style={frame}>
        {lost && (
          <p role="status" className="absolute inset-0 m-0 grid place-items-center bg-card text-sm text-foreground">
            描画が止まりました。復帰を待っています
          </p>
        )}
      </div>
      {showStats && (
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-px m-0 bg-border border-t border-border">
          {readings(stats).map(([label, value]) => (
            <div key={label} className="bg-card px-3 py-2">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="m-0 text-sm font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
