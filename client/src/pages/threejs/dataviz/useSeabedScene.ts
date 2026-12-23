import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import { SeabedScene, type SeabedOptions, type SeabedStats } from "./harbor";

interface Callbacks {
  onStats?: (stats: SeabedStats) => void;
  /** 作成・値の受け渡し・破棄が起きたときに呼ぶ（学習用の記録） */
  onEvent?: (message: string) => void;
  /** WebGLのコンテキストが失われたとき（true）と、戻ったとき（false）に呼ぶ */
  onLost?: (lost: boolean) => void;
  /** WebGLが使えないなど、作成に失敗したときに呼ぶ */
  onError?: (error: unknown) => void;
}

/**
 * Reactと3Dの境目になるhook。
 * 3Dの物（レンダラー・シーン・canvas）はReactの状態に入れず、refで1つだけ持つ
 */
export function useSeabedScene(
  holderRef: RefObject<HTMLElement | null>,
  options: SeabedOptions,
  callbacks: Callbacks = {},
) {
  const sceneRef = useRef<SeabedScene | null>(null);
  // effectや3Dの側から呼ぶ関数。いつ呼んでも最新のcallbacksを読み、effectの依存には入れない
  const onStats = useEffectEvent((stats: SeabedStats) => callbacks.onStats?.(stats));
  const onLost = useEffectEvent((lost: boolean) => callbacks.onLost?.(lost));
  const onEvent = useEffectEvent((message: string) => callbacks.onEvent?.(message));
  const onError = useEffectEvent((error: unknown) => callbacks.onError?.(error));

  // 1. 画面に出たら作り、消えるときに捨てる。設定を依存に入れないので、操作しても作り直さない
  useEffect(() => {
    if (!holderRef.current) return;
    try {
      sceneRef.current = new SeabedScene(holderRef.current, {
        onStats: (stats) => onStats(stats),
        onLost: (lost) => onLost(lost),
      });
    } catch (error) {
      onError(error);                            // WebGLが使えない端末では、代わりの表示にする
      return;
    }
    onEvent("作成：レンダラーとシーンを作った");
    return () => {
      const forgotten = sceneRef.current?.dispose();
      sceneRef.current = null;
      onEvent(`破棄：片付けた（捨て忘れた形：${forgotten}）`);
    };
  }, [holderRef]);

  // 2. 値だけを渡す。作った直後にも走るので、最初の値もここから入る
  useEffect(() => {
    const change = sceneRef.current?.update(options);
    if (change === "shape") onEvent("値を渡した：形を作り直した");
    if (change === "value") onEvent("値を渡した：形はそのまま");
  }, [options]);
}
