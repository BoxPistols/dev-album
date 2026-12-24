import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { initialState, LabSession } from "../core/session";
import type { LabState, NextSample } from "../core/types";
import { baseCss } from "./base-css";
import { createFrames } from "./frames";

/** 手が止まってから動かすまでの時間（ミリ秒） */
const TYPING_PAUSE = 600;

export type Files = Readonly<Record<string, string>>;

/** 見本を動かし、いまの様子を返す。サーバーのまねと画面は、hostの中のiframeに置く */
export function useLab(sample: NextSample, files: Files, isDark: boolean) {
  const host: RefObject<HTMLDivElement | null> = useRef(null);
  const session = useRef<LabSession | null>(null);
  const [state, setState] = useState<LabState>(() => initialState(sample));
  const [run, setRun] = useState(0);
  const look = useRef(baseCss(isDark));
  const latest = useRef(files);
  latest.current = files;

  useEffect(() => {
    const place = host.current;
    if (!place) return;
    const lab = new LabSession(sample, { ...createFrames(place, sample.title), baseCss: look.current });
    session.current = lab;
    setState(lab.getState());
    const stop = lab.subscribe(setState);
    lab.setFiles(latest.current);
    return () => {
      stop();
      lab.close();
      session.current = null;
      place.replaceChildren();
    };
  }, [sample, run]);

  useEffect(() => {
    look.current = baseCss(isDark);
    session.current?.setLook(look.current);
  }, [isDark]);

  useEffect(() => {
    const lab = session.current;
    const running = lab?.getState().files;
    if (!lab || running === files) return;
    // ファイルを足した・消したときは、すぐに動かす。文字を打っている間は、手が止まるのを待つ
    const isTyping = running && Object.keys(running).join() === Object.keys(files).join();
    const timer = setTimeout(() => {
      // 待つ間に「ビルドする」を押していれば、もう渡してある
      if (lab.getState().files !== files) lab.setFiles(files);
    }, isTyping ? TYPING_PAUSE : 0);
    return () => clearTimeout(timer);
  }, [files]);

  const act = useCallback((action: (lab: LabSession) => void) => {
    if (session.current) action(session.current);
  }, []);
  /** 手が止まるのを待っている書き換えも、いっしょにビルドする */
  const build = useCallback(() => session.current?.build(latest.current), []);
  /** 記録・キャッシュ・Cookieも、はじめに戻す */
  const restart = useCallback(() => setRun((n) => n + 1), []);

  return { host, state, act, build, restart, run };
}

export type Lab = ReturnType<typeof useLab>;
