const BASE =
  "inline-flex items-center justify-center gap-1.5 min-h-11 px-4 rounded-lg text-sm font-medium transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed";

/** 次へ進む、結果を見るなど、その枠で主になる操作 */
export const PRIMARY_BUTTON = `${BASE} bg-primary text-primary-foreground hover:opacity-90`;

/** 戻る、例を選ぶなど、主でない操作 */
export const SECONDARY_BUTTON = `${BASE} border border-border bg-card text-foreground hover:bg-background`;
