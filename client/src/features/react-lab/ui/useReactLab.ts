import { useCallback, useEffect, useRef, useState } from "react";
import { baseCss } from "@/features/nextjs/ui/base-css";
import { initialState, LabSession } from "../core/session";
import type { Files, ReactLabState, ReactSample } from "../types";
import { createOpenPage } from "./frames";

/** 手が止まってから動かすまでの時間（ミリ秒） */
const TYPING_PAUSE = 600;

const usesTailwind = ({ files }: ReactSample) => Object.values(files).some((code) => code.includes('@import "tailwindcss"'));

/** 見本を動かし、いまの様子を返す。画面は、hostの中のiframeに置く */
export function useReactLab(sample: ReactSample, files: Files, isDark: boolean, blank: boolean) {
  const host = useRef<HTMLDivElement>(null);
  const session = useRef<LabSession | null>(null);
  const [state, setState] = useState<ReactLabState>(() => initialState(sample));
  const [run, setRun] = useState(0);
  // Tailwindの見本は色をクラスで書くので、サイトの配色に関わらず明るい地の上に見せる
  const css = baseCss(isDark && !usesTailwind(sample));
  const latest = useRef({ files, blank, css });
  latest.current = { files, blank, css };

  useEffect(() => {
    const place = host.current;
    if (!place) return;
    const lab = new LabSession(sample, { openPage: createOpenPage(place, sample.title), baseCss: latest.current.css });
    session.current = lab;
    setState(lab.getState());
    const stop = lab.subscribe(setState);
    if (!latest.current.blank) lab.setFiles(latest.current.files);
    return () => {
      stop();
      lab.close();
      session.current = null;
      place.replaceChildren();
    };
  }, [sample, run]);

  useEffect(() => session.current?.setLook(css), [css]);

  useEffect(() => {
    const lab = session.current;
    if (!lab || blank || lab.getState().files === files) return;
    const timer = setTimeout(() => lab.setFiles(files), TYPING_PAUSE);
    return () => clearTimeout(timer);
  }, [files, blank]);

  const act = useCallback((action: (lab: LabSession) => void) => {
    if (session.current) action(session.current);
  }, []);
  /** 履歴とAPIの様子も、はじめに戻す */
  const restart = useCallback(() => setRun((n) => n + 1), []);

  return { host, state, act, restart, run };
}

export type Lab = ReturnType<typeof useReactLab>;
