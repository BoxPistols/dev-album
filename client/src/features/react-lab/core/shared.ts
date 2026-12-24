import type { Files, ReactSample } from "../types";

/** ポートフォリオの①〜③で、自分が書いた名前や作品を引き継ぐ。この端末のlocalStorageだけに残す */

export const SHARED_PREFIX = "react-lab-file:";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const MAX_LENGTH = 20_000;

/** 保存した内容を重ねた、はじめのファイル */
export function withSaved(sample: ReactSample, store: Store): Files {
  const saved = (sample.shared ?? []).flatMap((path) => {
    const code = read(store, path);
    return code === null ? [] : [[path, code] as const];
  });
  return { ...sample.files, ...Object.fromEntries(saved) };
}

/** 動いたことを確かめた内容だけを残す。はじめと同じなら、何も残さない */
export function saveShared(sample: ReactSample, files: Files, store: Store): void {
  for (const path of sample.shared ?? []) {
    const code = files[path] ?? "";
    try {
      if (code === sample.files[path] || code.length > MAX_LENGTH) store.removeItem(SHARED_PREFIX + path);
      else store.setItem(SHARED_PREFIX + path, code);
    } catch {
      // 保存できない設定のブラウザでは、このページの中だけで使う
    }
  }
}

function read(store: Store, path: string): string | null {
  try {
    return store.getItem(SHARED_PREFIX + path);
  } catch {
    return null;
  }
}
