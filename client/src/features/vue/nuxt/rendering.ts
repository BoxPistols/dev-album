// 描画の方式ごとに、いつ・どこでHTMLができるかを再生する模擬。Nuxtは動かさず、決まりだけをまねる。

export type RenderMode = "ssr" | "ssg" | "isr" | "spa";

export const RENDER_MODES: {
  id: RenderMode;
  label: string;
  rule: string;
}[] = [
  {
    id: "ssr",
    label: "SSR",
    rule: "（指定なし）",
  },
  {
    id: "ssg",
    label: "SSG",
    rule: "{ prerender: true }",
  },
  {
    id: "isr",
    label: "ISR",
    rule: "{ isr: 60 }",
  },
  {
    id: "spa",
    label: "SPA",
    rule: "{ ssr: false }",
  },
];

/** ISRで、取っておいたHTMLを新しいとみなす時間（秒） */
export const ISR_SECONDS = 60;

/** 中身を作った場所 */
export type Maker = "build" | "server" | "cache" | "browser";

export interface Visit {
  /** 最初に届いたHTMLに入っていた記事の番号。空に近いHTMLならnull */
  html: number | null;
  /** 画面に出た記事の番号 */
  shown: number;
  maker: Maker;
  /** 裏で作り直したか（ISR） */
  regenerated: boolean;
}

export interface RenderState {
  mode: RenderMode;
  /** はじめのビルドからの秒数 */
  now: number;
  /** いまの記事の番号。直すたびに1つ増える */
  article: number;
  /** 取ってあるHTML。SSGではビルドの成果物、ISRではキャッシュ */
  stored: { article: number; madeAt: number } | null;
  visit: Visit | null;
  /** ISRで、古い記事を返した裏で、新しい記事に作り直したことがあるか */
  refreshed: boolean;
}

export type RenderEvent = "open" | "edit" | "wait" | "build";

/** SSGだけは、ビルドのときに記事のHTMLを作る。ISRが取っておいたものは、ビルドし直すと消える */
function build(state: RenderState): RenderState {
  const { mode, article, now } = state;
  return {
    ...state,
    stored: mode === "ssg" ? { article, madeAt: now } : null,
  };
}

export function startRendering(mode: RenderMode): RenderState {
  return build({
    mode,
    now: 0,
    article: 1,
    stored: null,
    visit: null,
    refreshed: false,
  });
}

function open(state: RenderState): RenderState {
  const { mode, article, stored, now } = state;
  if (mode === "spa") {
    return {
      ...state,
      visit: {
        html: null,
        shown: article,
        maker: "browser",
        regenerated: false,
      },
    };
  }
  if (mode === "ssr" || !stored) {
    return {
      ...state,
      // ISRの1人目。作ったものを、次の人のために取っておく
      stored: mode === "isr" ? { article, madeAt: now } : stored,
      visit: {
        html: article,
        shown: article,
        maker: "server",
        regenerated: false,
      },
    };
  }
  const expired = mode === "isr" && now - stored.madeAt >= ISR_SECONDS;
  return {
    ...state,
    stored: expired ? { article, madeAt: now } : stored,
    refreshed: state.refreshed || (expired && stored.article < article),
    visit: {
      html: stored.article,
      shown: stored.article,
      maker: mode === "ssg" ? "build" : "cache",
      regenerated: expired,
    },
  };
}

export function renderReducer(
  state: RenderState,
  event: RenderEvent,
): RenderState {
  switch (event) {
    case "open":
      return open(state);
    case "edit":
      return { ...state, article: state.article + 1 };
    case "wait":
      return { ...state, now: state.now + ISR_SECONDS };
    case "build":
      return build(state);
  }
}
