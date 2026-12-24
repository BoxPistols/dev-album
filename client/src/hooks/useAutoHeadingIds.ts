import { useEffect, useCallback } from 'react';
import { useLocation } from 'wouter';

/**
 * テキストからURL用のslugを生成する
 * 日本語対応: スペースを-に変換、特殊文字を除去
 */
export function toSlug(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[<>'"&(){}[\]#@!?:;,./\\|=+*~`$%^]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function assignHeadingIds() {
  const headings = document.querySelectorAll('main h2, main h3');
  headings.forEach((el) => {
    if (!el.id) {
      const text = el.textContent?.trim();
      if (text) {
        el.id = toSlug(text);
      }
    }
  });
}

/** 見出しに無い検索語を探す範囲。広い囲みではなく、語の載っている行へ送る */
const TEXT_BLOCKS =
  'h2, h3, h4, p, li, dt, dd, th, td, summary, figcaption, label, button, pre';

/**
 * #の場所を探す。検索の結果は見出しに無い語でも#を付けてくるので、
 * 同じidが無ければ、その語が載っている見出し、本文、閉じた折りたたみの中の順に探す
 */
function findHashTarget(name: string): HTMLElement | null {
  const byId = document.getElementById(name);
  // 記号を落とすと1文字になる語（C++など）は、関係の無い所に当たるので本文から探さない
  if (byId || name.length < 2) return byId;
  const blocks = [
    ...document.querySelectorAll<HTMLElement>(
      `main :is(${TEXT_BLOCKS}):not(nav *)`,
    ),
  ].filter((el) => toSlug(el.textContent ?? '').includes(name));
  const visible = blocks.filter((el) => el.checkVisibility());
  return (
    visible.find((el) => /^H[234]$/.test(el.tagName)) ??
    visible[0] ??
    blocks.find((el) => el.closest('details:not([open])')) ??
    null
  );
}

function scrollToHash() {
  const hash = window.location.hash.slice(1);
  if (!hash) return;
  // ID付与後にスクロールするため少し遅延
  setTimeout(() => {
    // 待つ間に「戻る」で#が変わっていたら送らない。ブラウザが戻した位置から外れる
    if (window.location.hash.slice(1) !== hash) return;
    const target = findHashTarget(decodeURIComponent(hash));
    if (target) {
      // 折りたたみの中やそれ自体へ送るときは、開いてから動く
      let details = target.closest('details');
      while (details) {
        details.open = true;
        details = details.parentElement?.closest('details') ?? null;
      }
      // なめらかに動かすと、動いている間に「戻る」を押したとき、元の位置に戻らない
      target.scrollIntoView({ behavior: 'instant', block: 'start' });
      target.classList.add('search-highlight');
      setTimeout(() => target.classList.remove('search-highlight'), 2000);
    }
  }, 100);
}

/**
 * ページ内の全 h2/h3 に自動で id を付与し、
 * URLハッシュがあれば該当箇所にスクロールする。
 * 遅延読み込みのページが表示されてから動くように、App.tsxのSuspenseの中で呼ぶ
 */
export function useAutoHeadingIds() {
  const [location] = useLocation();

  const handleHashChange = useCallback(() => {
    assignHeadingIds();
    scrollToHash();
  }, []);

  // ページ遷移時
  useEffect(() => {
    assignHeadingIds();
    scrollToHash();
  }, [location]);

  // 同一ページ内のハッシュ変更時
  useEffect(() => {
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [handleHashChange]);
}
