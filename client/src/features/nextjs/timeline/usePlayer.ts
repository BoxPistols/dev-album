import { useCallback, useEffect, useState } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";

/** 端から端まで再生するのにかける時間（ミリ秒） */
const PLAY_TIME = 8000;
/** 動きを減らす設定のとき、次の説明へ移るまでの時間（ミリ秒） */
const REST = 1800;

/** 時刻を進める。動きを減らす設定では、線を流さない */
export function usePlayer(length: number, next: (time: number) => number) {
  const [time, setTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const wantsLessMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  // 動きを減らす設定では、説明のある時刻だけを順に見せる
  useEffect(() => {
    if (!isPlaying || !wantsLessMotion) return;
    const timer = setTimeout(() => {
      const to = next(time);
      setTime(to);
      if (next(to) === to) setIsPlaying(false);
    }, REST);
    return () => clearTimeout(timer);
  }, [isPlaying, next, time, wantsLessMotion]);

  useEffect(() => {
    if (!isPlaying || wantsLessMotion) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const passed = ((now - last) / PLAY_TIME) * length;
      last = now;
      setTime((current) => Math.min(length, current + passed));
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [isPlaying, length, wantsLessMotion]);

  const isAtEnd = time >= length;
  useEffect(() => {
    if (isAtEnd) setIsPlaying(false);
  }, [isAtEnd]);

  const toggle = useCallback(() => {
    if (!isPlaying && next(time) === time) setTime(0);
    setIsPlaying(!isPlaying);
  }, [isPlaying, next, time]);
  const jump = useCallback((to: number) => {
    setIsPlaying(false);
    setTime(to);
  }, []);
  return { time, isPlaying, toggle, jump };
}
