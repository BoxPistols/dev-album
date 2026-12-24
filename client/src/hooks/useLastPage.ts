import { useEffect, useSyncExternalStore } from "react";
import { useLocation } from "wouter";
import { getPageByPath } from "@/lib/navigation";
import { isManualHome } from "@/lib/resume";
import { createStoredJson } from "@/lib/stored-json";

// トップの「続きから」に使う。仕様はspecs/learning-records.md
export const lastPageStore = createStoredJson<string>("last-page", "");

/** 教材のページを開くたびに、そのパスを残す。マニュアルの一覧のページは入れない */
export function useRecordLastPage(): void {
  const [location] = useLocation();
  useEffect(() => {
    const page = getPageByPath(location);
    if (page && !isManualHome(page)) lastPageStore.save(page.path);
  }, [location]);
}

export function useLastPage(): string {
  return useSyncExternalStore(lastPageStore.subscribe, lastPageStore.getSnapshot);
}
