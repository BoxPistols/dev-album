const BASE =
  "inline-flex items-center justify-center gap-1.5 min-h-11 px-4 rounded-lg text-sm font-medium transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:cursor-not-allowed";

/** 次へ進む、結果を見るなど、その枠で主になる操作 */
export const PRIMARY_BUTTON = `${BASE} bg-primary text-primary-foreground hover:opacity-90`;

/** 選択肢やチェックの1行。inputを囲むlabelに付ける */
export const CHOICE_ROW =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground has-[:checked]:border-primary has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary";

/** 戻る、例を選ぶなど、主でない操作 */
export const SECONDARY_BUTTON = `${BASE} border border-border bg-card text-foreground hover:bg-background`;
