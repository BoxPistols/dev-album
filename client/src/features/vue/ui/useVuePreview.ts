import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { compileApp, hasBlank, type SfcCompiler } from "../core/compile";
import { loadCompiler } from "../core/load-compiler";
import { buildVuePreviewHtml } from "../core/preview-html";
import {
  INITIAL_PREVIEW,
  previewReducer,
  type PreviewState,
} from "../core/preview-state";
import type { FrameMessage, VueFile } from "../core/types";

/** 打鍵が止まってから、変換を始めるまでの時間（ミリ秒） */
const DEBOUNCE = 400;

let serial = 0;
/** 枠ごとの番号。同じページにいくつ並んでも重ならない */
export const nextFrameId = () => `vue-${++serial}`;

export type CompilerStatus = "waiting" | "loading" | "ready" | "failed";

/** 画面に近づいたら、.vueの変換プログラムを読み込む */
export function useSfcCompiler(enabled: boolean) {
  const [compiler, setCompiler] = useState<SfcCompiler | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled || compiler) return;
    let alive = true;
    setFailed(false);
    loadCompiler().then(
      // 関数を持つオブジェクトなので、更新関数と取り違えられない形で渡す
      (loaded) => alive && setCompiler(() => loaded),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [enabled, compiler, attempt]);

  const status: CompilerStatus = compiler
    ? "ready"
    : failed
      ? "failed"
      : enabled
        ? "loading"
        : "waiting";
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { compiler, status, retry };
}

/** 枠のiframeを覚えておくためのref。idごとに同じ関数を返す必要は無い（Mapに入れるだけ） */
export type RegisterFrame = (
  id: string,
) => (iframe: HTMLIFrameElement | null) => void;

export interface VuePreview {
  state: PreviewState;
  register: RegisterFrame;
  status: CompilerStatus;
  retry: () => void;
  /** いまのコードを、はじめから動かし直す */
  restart: () => void;
  /** 空欄（___）が残っているので、まだ動かしていない */
  blank: boolean;
}

/**
 * コードが変わるたびに変換し、新しい枠を裏で立ち上げる。
 * 動いたと分かってから見せる枠を差し替えるので、書きかけの間も前の結果が残る。
 */
export function useVuePreview({
  files,
  enabled,
  isDark,
  nuxt = false,
}: {
  files: readonly VueFile[];
  enabled: boolean;
  isDark: boolean;
  nuxt?: boolean;
}): VuePreview {
  const [state, dispatch] = useReducer(previewReducer, INITIAL_PREVIEW);
  const { compiler, status, retry } = useSfcCompiler(enabled);
  const [run, setRun] = useState(0);
  const started = useRef(false);
  const frames = useRef(new Map<string, HTMLIFrameElement>());
  const blank = hasBlank(files);

  useEffect(() => {
    if (blank) dispatch({ type: "blank" });
  }, [blank]);

  useEffect(() => {
    if (!compiler || blank) return;
    const start = () => {
      started.current = true;
      const result = compileApp(files, compiler, { nuxt });
      if (!result.ok) {
        dispatch({ type: "compile-failed", problem: result.problem });
        return;
      }
      const id = nextFrameId();
      const { app } = result;
      const html = buildVuePreviewHtml(app, { id, isDark });
      dispatch({ type: "start", frame: { id, html, app, files } });
    };
    // はじめの1回は待たずに動かす
    const timer = setTimeout(start, started.current ? DEBOUNCE : 0);
    return () => clearTimeout(timer);
  }, [files, compiler, blank, isDark, nuxt, run]);

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      const data = event.data as {
        vuePreview?: string;
        message?: FrameMessage;
      } | null;
      if (!data?.vuePreview || !data.message) return;
      // 同じページの別の枠からの知らせと取り違えないよう、送り主で見分ける
      const frame = frames.current.get(data.vuePreview);
      if (!frame || event.source !== frame.contentWindow) return;
      dispatch({ type: "message", id: data.vuePreview, message: data.message });
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);

  const restart = useCallback(() => setRun((n) => n + 1), []);
  const register: RegisterFrame = useCallback(
    (id) => (iframe) => {
      if (iframe) frames.current.set(id, iframe);
      else frames.current.delete(id);
    },
    [],
  );
  return { state, status, retry, restart, blank, register };
}
