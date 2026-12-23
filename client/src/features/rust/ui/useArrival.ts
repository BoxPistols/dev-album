import { useEffect, useRef, type RefObject } from "react";

/**
 * ほかのページのリンクから来たときに、idの付いた場所まで送る。
 * useAutoHeadingIdsは、ページの読み込みが遅いと間に合わない
 */
export function useArrival<T extends HTMLElement>(
  id?: string,
): RefObject<T | null> {
  const ref = useRef<T>(null);
  useEffect(() => {
    const place = ref.current;
    if (!id || !place || window.location.hash !== `#${id}`) return;
    if (place instanceof HTMLDetailsElement) place.open = true;
    place.scrollIntoView();
  }, [id]);
  return ref;
}
