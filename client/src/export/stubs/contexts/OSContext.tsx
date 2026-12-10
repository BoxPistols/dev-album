import type { ReactNode } from "react";
import { readOs } from "../../variant";

// 元の実装はlocalStorageの選択を使う。書き出しでは、描画のたびに指定したOSを返す
export function OSProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function useOS() {
  return { selectedOS: readOs(), setSelectedOS: () => {} };
}
