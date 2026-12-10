import { useEffect, useRef, type RefObject } from "react";
import { SeabedScene, type SeabedOptions, type SeabedStats } from "./harbor";

interface Callbacks {
  onStats?: (s: SeabedStats) => void;
  /** 作成・破棄・値の受け渡しが起きたときに呼ぶ（学習用の記録） */
  onEvent?: (message: string) => void;
  /** WebGLが使えないなど、作成に失敗したときに呼ぶ */
  onError?: (error: unknown) => void;
}

/**
 * Reactと3Dの境目になるhook。
 * 3Dの物（レンダラー・シーン）はReactの状態に入れず、refで1つだけ持つ。
 * - 1つ目のeffect：画面に出たら作り、消えるときに捨てる（依存は空）
 * - 2つ目のeffect：表示の設定が変わったら、作り直さずに値だけを渡す
 */
export function useSeabedScene(canvasRef: RefObject<HTMLCanvasElement | null>, options: SeabedOptions, callbacks: Callbacks = {}) {
  const sceneRef = useRef<SeabedScene | null>(null);
  // 最新の値をrefに写しておく。作成のeffectは依存を空にしたいので、ここから読む
  const latest = useRef({ options, callbacks });
  latest.current = { options, callbacks };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let scene: SeabedScene;
    try {
      scene = new SeabedScene(canvas, latest.current.options);
    } catch (error) {
      // WebGLが使えない端末では作成で例外になる。ページ全体を止めず、この枠だけを代わりの表示にする
      latest.current.callbacks.onError?.(error);
      return;
    }
    scene.onStats = (s) => latest.current.callbacks.onStats?.(s);
    sceneRef.current = scene;
    latest.current.callbacks.onEvent?.("作成：レンダラー・シーン・描画ループを作った");
    return () => {
      scene.dispose();
      sceneRef.current = null;
      latest.current.callbacks.onEvent?.("破棄：GPUのメモリと描画ループを片付けた");
    };
  }, [canvasRef]);

  const { resolution, exag, shadows, wireframe } = options;
  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.update({ resolution, exag, shadows, wireframe });
    latest.current.callbacks.onEvent?.(`値を渡した：解像度${resolution}・強調${exag}倍・影${shadows ? "あり" : "なし"}`);
  }, [resolution, exag, shadows, wireframe]);
}
