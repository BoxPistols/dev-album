/** 枠の中で使う、小さなボタン */
export const TEXT_BUTTON =
  "inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-foreground hover:bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

export const ICON_BUTTON =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary aria-disabled:cursor-not-allowed aria-disabled:opacity-40";

export const CHIP =
  "inline-flex min-h-9 items-center gap-1 rounded-md border border-border bg-background px-2.5 font-mono text-xs text-foreground hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";

export const FIELD =
  "min-w-0 rounded-md border border-border bg-background px-2.5 font-mono text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";

/** 中身が増えても枠の高さを変えない欄 */
export const PANE = "min-w-0 overflow-hidden rounded-xl border border-border bg-card";
