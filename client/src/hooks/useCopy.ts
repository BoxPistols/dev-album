import { useCallback, useEffect, useRef, useState } from "react";

const SHOWN_MS = 2000;

/**
 * 文字をクリップボードへ入れ、結果を2秒だけ知らせる。
 * クリップボードを許可していないブラウザやhttpのページでは書き込めないので、成功と失敗を分ける
 */
export function useCopy() {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = useCallback(async (text: string) => {
    let result: "copied" | "failed" = "copied";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      result = "failed";
    }
    setStatus(result);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus("idle"), SHOWN_MS);
  }, []);

  return { status, copy };
}

export const COPY_FAILED = "コピーできませんでした。コードを選んでコピーしてください";
