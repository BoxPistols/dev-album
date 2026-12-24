import { useCallback, useEffect, useRef, useState } from "react";
import { compileApp } from "../core/compile";
import { loadCompiler } from "../core/load-compiler";
import { buildVuePreviewHtml } from "../core/preview-html";
import type { Check, CheckResult, FrameMessage, VueFile } from "../core/types";
import { nextFrameId } from "./useVuePreview";

/** 答え合わせが終わらないとき（止まらない処理など）に、打ち切るまでの時間（ミリ秒） */
const TIMEOUT = 12_000;

const failAll = (checks: readonly Check[], detail: string): CheckResult[] =>
  checks.map(({ name }) => ({ name, ok: false, detail }));

export interface ChecksApi {
  running: boolean;
  results: readonly CheckResult[] | null;
  /** 答え合わせに使う、見えない枠 */
  frame: { id: string; html: string } | null;
  register: (iframe: HTMLIFrameElement | null) => void;
  start: () => void;
  clear: () => void;
}

/** いまのコードを、見えない枠で動かして操作し、項目ごとに合っているかを確かめる */
export function useChecks({
  files,
  checks,
  nuxt = false,
  onPass,
}: {
  files: readonly VueFile[];
  checks: readonly Check[];
  nuxt?: boolean;
  onPass: () => void;
}): ChecksApi {
  const [frame, setFrame] = useState<{ id: string; html: string } | null>(null);
  const [results, setResults] = useState<readonly CheckResult[] | null>(null);
  const [running, setRunning] = useState(false);
  const iframe = useRef<HTMLIFrameElement | null>(null);
  const latest = useRef(0);
  const passed = useRef(onPass);
  passed.current = onPass;

  const finish = useCallback((found: readonly CheckResult[]) => {
    setResults(found);
    setRunning(false);
    setFrame(null);
    if (found.length > 0 && found.every(({ ok }) => ok)) passed.current();
  }, []);

  const start = useCallback(() => {
    const turn = ++latest.current;
    setRunning(true);
    setResults(null);
    loadCompiler().then(
      (compiler) => {
        if (turn !== latest.current) return;
        const compiled = compileApp(files, compiler, { nuxt });
        if (!compiled.ok) {
          const { file, line, title } = compiled.problem;
          finish(
            failAll(checks, `${file}${line ? `の${line}行目` : ""}: ${title}`),
          );
          return;
        }
        const id = nextFrameId();
        const html = buildVuePreviewHtml(compiled.app, {
          id,
          isDark: false,
          checks,
        });
        setFrame({ id, html });
      },
      () => {
        if (turn !== latest.current) return;
        finish(
          failAll(
            checks,
            "変換の道具を読み込めませんでした。通信がつながったら、もう一度押します",
          ),
        );
      },
    );
  }, [files, checks, nuxt, finish]);

  useEffect(() => {
    if (!frame) return;
    const receive = (event: MessageEvent) => {
      if (event.source !== iframe.current?.contentWindow) return;
      const message = (event.data as { message?: FrameMessage } | null)
        ?.message;
      if (message?.type === "checked") finish(message.results);
      if (message?.type === "failed") {
        finish(failAll(checks, message.error.message));
      }
    };
    window.addEventListener("message", receive);
    const timer = setTimeout(
      () => finish(failAll(checks, "時間内に終わりませんでした")),
      TIMEOUT,
    );
    return () => {
      window.removeEventListener("message", receive);
      clearTimeout(timer);
    };
  }, [frame, checks, finish]);

  const clear = useCallback(() => {
    latest.current++;
    setFrame(null);
    setRunning(false);
    setResults(null);
  }, []);
  const register = useCallback((element: HTMLIFrameElement | null) => {
    iframe.current = element;
  }, []);
  return { running, results, frame, register, start, clear };
}
