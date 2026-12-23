import { useEffect, useState, type RefObject } from 'react';

/**
 * 要素が画面に入っている間だけtrueを返す。画面の外で、3Dを描き続けないために使う。
 * 一度だけ調べればよいときは、`useNearViewport`を使う。
 */
export function useOnScreen(ref: RefObject<Element | null>): boolean {
  const [onScreen, setOnScreen] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => setOnScreen(entries[entries.length - 1].isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return onScreen;
}
