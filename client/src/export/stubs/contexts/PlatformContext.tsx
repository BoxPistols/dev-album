import type { ReactNode } from "react";
import { readOs } from "../../variant";

export type { Platform } from "@/contexts/PlatformContext";

export function PlatformProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function usePlatform() {
  return { platform: readOs(), setPlatform: () => {} };
}
