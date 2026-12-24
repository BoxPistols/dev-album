import { useEffect, useRef, type RefObject } from "react";

/**
 * 押したボタンが画面から消えて、焦点も消えたときに、次に読む所へ焦点を移す。
 * 焦点がほかの場所に残っていれば動かさない
 */
export function useFocusAfterSwap<T extends HTMLElement>(
  /** 画面が入れ替わると変わる値 */
  shown: string | number | boolean,
): RefObject<T | null> {
  const target = useRef<T>(null);
  const last = useRef(shown);
  useEffect(() => {
    if (last.current === shown) return;
    last.current = shown;
    if (document.activeElement === document.body) {
      target.current?.focus({ preventScroll: true });
    }
  }, [shown]);
  return target;
}
