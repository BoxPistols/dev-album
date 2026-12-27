import { Component, Fragment, Suspense, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Canvas, useThree, type CanvasProps } from "@react-three/fiber";
import { OrbitControls, PerformanceMonitor } from "@react-three/drei";
import { MathUtils, PerspectiveCamera } from "three";
import { useNearViewport } from "@/hooks/useNearViewport";
import { useOnScreen } from "@/hooks/useOnScreen";
import CodeFold from "./CodeFold";
import DemoFrame from "./DemoFrame";
import { REDUCED_MOTION_QUERY } from "./useDemoChannel";

/** 3Dの中身に渡す状態 */
export interface SceneState {
  /** 動かしてよいか。falseの間は、時間とともに変わる物を止める */
  moving: boolean;
}

interface R3fDemoProps {
  title: string;
  /** 3Dの表示の高さ（px） */
  height?: number;
  /** 3Dの上に置く操作（スライダー・切り替え） */
  controls?: ReactNode;
  /** 本文に載せるファイル。動いているファイルを`?raw`で読んで渡す */
  files?: readonly { name: string; code: string }[];
  camera?: { position: [number, number, number]; fov: number; near?: number; far?: number };
  /** レンダラーの設定。色の変換（トーンマッピング）を変えるときに使う */
  gl?: CanvasProps["gl"];
  /** 3Dの上に重ねる文字など */
  overlay?: ReactNode;
  /** カメラを向ける点 */
  target?: [number, number, number];
  /** 近づける距離と、離れられる距離 */
  distance?: [number, number];
  /** 時間とともに変わる物が無い。「止める」のボタンを出さない */
  still?: boolean;
  /** 3Dの中身。`<Canvas>`の中に置く */
  children: (state: SceneState) => ReactNode;
}

type Orbit = React.ComponentRef<typeof OrbitControls>;

const KEY_TURNS: Record<string, readonly [horizontal: number, vertical: number]> = {
  ArrowLeft: [-0.08, 0], ArrowRight: [0.08, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05],
};

/** 矢印キーで視点を回す。修飾キーと一緒のときは、ブラウザの操作（戻る・拡大など）を優先する */
function turnByKey(event: KeyboardEvent, orbit: Orbit | null) {
  const turn = KEY_TURNS[event.key];
  if (!orbit || !turn || event.ctrlKey || event.metaKey || event.altKey) return;
  event.preventDefault();
  orbit.setAzimuthalAngle(orbit.getAzimuthalAngle() + turn[0]);
  orbit.setPolarAngle(orbit.getPolarAngle() + turn[1]);
}

const WIDE = 1.6;   // カメラの画角は、この縦横比の枠に合わせて決めておく

/** 縦長の枠では、横に入る範囲が狭くなりすぎないように、画角を広げる */
function FitFrame({ fov }: { fov: number }) {
  const camera = useThree((state) => state.camera);
  const aspect = useThree((state) => state.size.width / state.size.height);
  useEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const half = Math.tan(MathUtils.degToRad(fov / 2)) * Math.sqrt(Math.max(1, WIDE / aspect));
    camera.fov = MathUtils.radToDeg(2 * Math.atan(half));
    camera.updateProjectionMatrix();
  }, [camera, aspect, fov]);
  return null;
}

/**
 * 中の部品がそろったかを知らせる。`<Suspense>`の中に置く。
 * 別のファイルを読み始めると、useLayoutEffectは後始末が呼ばれ、そろうとまた呼ばれる。useEffectは呼ばれない
 */
function Ready({ onChange }: { onChange: (ready: boolean) => void }) {
  useLayoutEffect(() => {
    onChange(true);
    return () => onChange(false);
  }, [onChange]);
  return null;
}

/**
 * ブラウザがGPUの記憶を手放して（コンテキストの消失）、また使えるようになったら、中身を作り直す。
 * 空や距離の画像のように、最初に1度だけGPUで描いた物は、復帰しても戻らないため。
 */
function Restorable({ children }: { children: ReactNode }) {
  const canvas = useThree((state) => state.gl.domElement);
  const [generation, setGeneration] = useState(0);
  useEffect(() => {
    const rebuild = () => setGeneration((count) => count + 1);
    canvas.addEventListener("webglcontextrestored", rebuild);
    return () => canvas.removeEventListener("webglcontextrestored", rebuild);
  }, [canvas]);
  return <Fragment key={generation}>{children}</Fragment>;
}

/** WebGLが使えないときや、3Dの中で例外が出たときに、ページ全体ではなく、この枠の中に理由を出す */
class SceneBoundary extends Component<{ children: ReactNode }, { message: string | null }> {
  override state: { message: string | null } = { message: null };

  static getDerivedStateFromError(error: Error) {
    return { message: error.message };
  }

  override render() {
    const { message } = this.state;
    if (message === null) return this.props.children;
    return (
      <p role="alert" className="absolute inset-0 flex items-center justify-center bg-muted p-6 text-sm text-foreground">
        {/WebGL/.test(message)
          ? "3Dの表示には、WebGLを使えるブラウザが必要です。ブラウザの設定で「グラフィック アクセラレーション」を有効にして、開き直してください。"
          : `3Dの表示が途中で止まりました。ページを読み込み直してください。（${message}）`}
      </p>
    );
  }
}

/**
 * React Three Fiberのデモを、ページの中に置く枠。
 *
 * - 画面に近づくまで`<Canvas>`を作らず、画面の外にある間は描かない
 * - OSで動きを減らす設定にしている人には、止めた状態から見せる
 * - 指を縦に払ったときと、3Dを選ぶ前のホイールは、ページの移動に使う
 * - 描くのが追いつかない端末では、解像度を下げる
 */
export default function R3fDemo({ title, height = 460, controls, files = [], camera = { position: [0, 2, 8], fov: 38 }, gl, overlay, target, distance = [2, 30], still = false, children }: R3fDemoProps) {
  const holder = useRef<HTMLDivElement>(null);
  const orbit = useRef<Orbit>(null);
  const near = useNearViewport(holder);
  const onScreen = useOnScreen(holder);
  const [loaded, setLoaded] = useState(false);
  const [paused, setPaused] = useState(() => window.matchMedia(REDUCED_MOTION_QUERY).matches);
  const [selected, setSelected] = useState(false);
  const [sharpness, setSharpness] = useState(2);

  return (
    <div className="mb-8">
      {controls && <div className="space-y-3 mb-3 p-4 bg-card border border-border rounded-lg">{controls}</div>}
      <DemoFrame
        title={title}
        height={height}
        loaded={loaded}
        holder={holder}
        playback={{ paused, onPausedChange: still ? undefined : setPaused, onFullscreen: () => void holder.current?.requestFullscreen() }}
      >
        {near && (
          <SceneBoundary>
            <Canvas
              shadows="percentage"
              dpr={[1, sharpness]}
              frameloop={onScreen ? "always" : "never"}
              camera={camera}
              gl={gl}
              onPointerDown={() => setSelected(true)}
              onPointerLeave={() => setSelected(false)}
              onKeyDown={(event) => turnByKey(event, orbit.current)}
              tabIndex={0}
              role="img"
              aria-label={`3Dの表示: ${title}。矢印キーで視点を回す`}
              className="[&_canvas]:!touch-pan-y"
            >
              <PerformanceMonitor onDecline={() => setSharpness(1)} />
              <FitFrame fov={camera.fov} />
              <Suspense fallback={null}>
                <Restorable>{children({ moving: !paused })}</Restorable>
                <Ready onChange={setLoaded} />
              </Suspense>
              <OrbitControls ref={orbit} target={target} enableZoom={selected} enablePan={false} minDistance={distance[0]} maxDistance={distance[1]} maxPolarAngle={1.5} />
            </Canvas>
          </SceneBoundary>
        )}
        {overlay}
      </DemoFrame>
      {files.length > 0 && (
        <div className="mt-2">
          <p className="text-sm text-muted-foreground">このデモのファイル（動いているコードを、そのまま載せています）</p>
          {files.map((file) => <CodeFold key={file.name} summary={file.name} title={file.name} code={file.code} language="tsx" />)}
        </div>
      )}
    </div>
  );
}
