import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/** 動いているデモに渡す値（スライダーや切り替えの状態） */
export type DemoParams = Record<string, number | boolean>;

/** OSの「視差効果を減らす」などの、動きを減らす設定 */
export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** デモの側の受け口は、sea/stage.jsの`listen`と、stage.tsの`STAGE`（一時停止だけ） */
type DemoMessage = { type: "demo-params"; values: DemoParams } | { type: "demo-pause"; paused: boolean };

/**
 * iframeの中で動いているデモに、値と一時停止の状態を届ける。
 *
 * 準備に時間がかかるデモは、値が変わるたびに作り直すと操作に付いてこない。作り直さずに、postMessageで値だけを渡す。
 * デモは読み込みが終わるたびに`demo-ready`を送ってくるので、そのときの最新の状態をまとめて送り返す
 *
 * `pausable`は、止めるボタンを出すデモで`true`にする。出さないデモは、読者が動かし直せないので、動きを減らす設定でも止めない
 */
export function useDemoChannel(frame: RefObject<HTMLIFrameElement | null>, params: DemoParams | undefined, pausable: boolean) {
  const [paused, setPaused] = useState(() => pausable && typeof window !== "undefined" && window.matchMedia(REDUCED_MOTION_QUERY).matches);
  const serialized = JSON.stringify(params ?? {});   // オブジェクトは描画のたびに作り直されるので、中身で比べる
  const latest = useRef({ serialized, paused });
  latest.current = { serialized, paused };

  const send = useCallback(
    (message: DemoMessage) => frame.current?.contentWindow?.postMessage(message, "*"),
    [frame],
  );
  useEffect(() => { send({ type: "demo-params", values: JSON.parse(serialized) as DemoParams }); }, [send, serialized]);
  useEffect(() => { send({ type: "demo-pause", paused }); }, [send, paused]);
  useEffect(() => {
    const handle = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || (event.data as { type?: string } | null)?.type !== "demo-ready") return;
      send({ type: "demo-params", values: JSON.parse(latest.current.serialized) as DemoParams });
      send({ type: "demo-pause", paused: latest.current.paused });
    };
    window.addEventListener("message", handle);
    return () => window.removeEventListener("message", handle);
  }, [frame, send]);

  return { paused, setPaused };
}
