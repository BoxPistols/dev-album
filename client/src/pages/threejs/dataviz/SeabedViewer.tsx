import { useRef, useState } from "react";
import type { SeabedOptions, SeabedStats } from "./harbor";
import { useSeabedScene } from "./useSeabedScene";

interface SeabedViewerProps {
  options: SeabedOptions;
  onStats?: (s: SeabedStats) => void;
  onEvent?: (message: string) => void;
  onError?: () => void;
  height?: number;
}

// ページの中に直接描く3Dの枠。計測値を右上に重ねて出す
export default function SeabedViewer({ options, onStats, onEvent, onError, height = 320 }: SeabedViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stats, setStats] = useState<SeabedStats | null>(null);
  const [failed, setFailed] = useState(false);
  useSeabedScene(canvasRef, options, {
    onStats: (s) => { setStats(s); onStats?.(s); },
    onEvent,
    onError: () => { setFailed(true); onError?.(); },
  });
  if (failed) {
    return (
      <div className="rounded-lg border border-border bg-muted grid place-items-center text-sm text-muted-foreground p-6 text-center" style={{ height }}>
        この環境ではWebGLが使えないため、3Dを表示できません。本文とコードはそのまま読めます。
      </div>
    );
  }
  return (
    <div className="relative rounded-lg overflow-hidden border border-border" style={{ height }}>
      <canvas ref={canvasRef} className="block w-full h-full" aria-label="架空の港の海底地形（ゆっくり回転する3D表示）" />
      {stats && (
        <dl className="absolute right-2 top-2 grid grid-cols-[auto_auto] gap-x-3 text-xs bg-card/90 border border-border rounded-md px-3 py-2 tabular-nums">
          <dt className="text-muted-foreground">fps</dt><dd className="text-right font-semibold">{stats.fps}</dd>
          <dt className="text-muted-foreground">描画の処理</dt><dd className="text-right font-semibold">{stats.frameMs.toFixed(2)}ms</dd>
          <dt className="text-muted-foreground">ドローコール</dt><dd className="text-right font-semibold">{stats.calls}</dd>
          <dt className="text-muted-foreground">三角形</dt><dd className="text-right font-semibold">{stats.triangles.toLocaleString("ja-JP")}</dd>
          <dt className="text-muted-foreground">GPU上の形</dt><dd className="text-right font-semibold">{stats.geometries}</dd>
        </dl>
      )}
    </div>
  );
}
