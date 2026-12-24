// ルートミドルウェアの通り道を再生する模擬。Nuxtは動かさず、順番と戻り値の決まりだけをまねる。

export interface PageDef {
  path: string;
  label: string;
  /** definePageMetaで付けたミドルウェア */
  middleware: readonly string[];
}

export const PAGES: readonly PageDef[] = [
  { path: "/", label: "トップ", middleware: [] },
  { path: "/dashboard", label: "ダッシュボード", middleware: ["auth"] },
  { path: "/login", label: "ログイン", middleware: [] },
];

export interface GuardOptions {
  loggedIn: boolean;
  /** auth.tsをauth.global.tsにしたか */
  global: boolean;
  /** authの「/loginなら何もしない」の行があるか */
  skipsLogin: boolean;
}

export interface TraceStep {
  id: number;
  kind: "start" | "middleware" | "arrived" | "loop";
  /** この時点の行き先 */
  path: string;
  /** 通ったファイル */
  file?: string;
  text: string;
  redirected: boolean;
}

/** 同じ行き先の繰り返しを、何回で打ち切るか */
const MAX_REDIRECTS = 3;

/** ページを開いたときに通るミドルウェアを、順番に並べる */
export function traceNavigation(
  target: string,
  { loggedIn, global, skipsLogin }: GuardOptions,
): TraceStep[] {
  const steps: TraceStep[] = [];
  const add = (step: Omit<TraceStep, "id">) =>
    steps.push({ ...step, id: steps.length });

  const file = global ? "auth.global.ts" : "auth.ts";
  let path = target;
  for (let redirects = 0; ; redirects++) {
    if (redirects === MAX_REDIRECTS) {
      add({
        kind: "loop",
        path,
        text: "送り先でも同じ判定になり、終わらない。ここで打ち切った",
        redirected: false,
      });
      return steps;
    }
    add({
      kind: "start",
      path,
      text: redirects === 0 ? `${path}を開こうとする` : `${path}へ送り直す`,
      redirected: false,
    });
    // .globalの付いたものが、ファイル名の順に先に走る
    add({
      kind: "middleware",
      path,
      file: "analytics.global.ts",
      text: "開いたページを記録し、何も返さない。次へ進む",
      redirected: false,
    });
    const named = PAGES.find((page) => page.path === path)?.middleware ?? [];
    if (global || named.includes("auth")) {
      const skipped = skipsLogin && path === "/login";
      const redirected = !loggedIn && !skipped;
      add({
        kind: "middleware",
        path,
        file,
        text: redirected
          ? "ログインしていないので、navigateTo('/login')を返す"
          : skipped
            ? "行き先が/loginなので、何もせずに進む"
            : "ログインしているので、何も返さない。次へ進む",
        redirected,
      });
      if (redirected) {
        path = "/login";
        continue;
      }
    }
    add({
      kind: "arrived",
      path,
      text: `${PAGES.find((page) => page.path === path)?.label ?? path}のページが出る`,
      redirected: false,
    });
    return steps;
  }
}
