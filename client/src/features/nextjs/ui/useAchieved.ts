import { useState } from "react";

/** いま満たしているミッションのidを渡すと、これまでに達成した分を返す。操作を戻しても印は消さない */
export function useAchieved(met: readonly string[]): ReadonlySet<string> {
  const [achieved, setAchieved] = useState<ReadonlySet<string>>(new Set());
  const added = met.filter((id) => !achieved.has(id));
  if (added.length === 0) return achieved;
  const next = new Set([...achieved, ...added]);
  setAchieved(next);
  return next;
}
