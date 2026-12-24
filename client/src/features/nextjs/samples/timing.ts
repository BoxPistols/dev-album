import type { BandSample } from "../timeline/types";

/** 4つの作り方で、同じ記事のページがいつ見えて、いつ操作できるか */
export const RENDER_TIMING: BandSample = {
  id: "render-timing",
  title: "いつ見えて、いつ押せるようになるか",
  lead: "URLを開いてからの時間を、左から右へ見ます。作り方を切り替えると、同じ時刻の画面を比べられます。",
  length: 2000,
  plans: [
    {
      id: "csr",
      label: "ブラウザで作る（CSR）",
      parts: [
        { label: "見出し", stages: [[0, "idle"], [600, "browser"], [700, "shown"]] },
        { label: "記事の一覧", stages: [[0, "idle"], [600, "browser"], [700, "fallback"], [1500, "shown"]] },
        { label: "いいねボタン", stages: [[0, "idle"], [600, "browser"], [700, "ready"]] },
      ],
      moments: [
        { at: 0, text: "URLを開きました。届くHTMLに中身は無く、JavaScriptを待ちます" },
        { at: 600, text: "JavaScriptが届き、ブラウザが画面を作り始めました" },
        { at: 700, text: "見出しとボタンが出ました。記事は、ここからAPIに取りに行きます" },
        { at: 1500, text: "記事が届き、すべてそろいました" },
      ],
    },
    {
      id: "ssr",
      label: "開かれるたびにサーバーで作る（SSR）",
      parts: [
        { label: "見出し", stages: [[0, "server"], [600, "send"], [700, "shown"]] },
        { label: "記事の一覧", stages: [[0, "server"], [600, "send"], [700, "shown"]] },
        { label: "いいねボタン", stages: [[0, "server"], [600, "send"], [700, "shown"], [1100, "ready"]] },
      ],
      moments: [
        { at: 0, text: "サーバーが記事を取りに行き、HTMLを作っています。画面はまだ白いままです" },
        { at: 600, text: "HTMLができ、ブラウザへ送っています" },
        { at: 700, text: "記事まで入った画面が見えました。ボタンは、まだ押しても反応しません" },
        { at: 1100, text: "JavaScriptが動き始め、ボタンが反応するようになりました" },
      ],
    },
    {
      id: "streaming",
      label: "できた所から送る（ストリーミング）",
      parts: [
        { label: "見出し", stages: [[0, "server"], [50, "send"], [150, "shown"]] },
        { label: "記事の一覧", stages: [[0, "server"], [150, "fallback"], [600, "send"], [700, "shown"]] },
        { label: "いいねボタン", stages: [[0, "server"], [50, "send"], [150, "shown"], [550, "ready"]] },
      ],
      moments: [
        { at: 0, text: "サーバーが画面を作り始めました。記事は、取りに行っている途中です" },
        { at: 50, text: "待たなくてよい部分ができ、先に送っています" },
        { at: 150, text: "見出しとボタンが見えました。記事の場所には、読み込み中の表示が出ています" },
        { at: 550, text: "JavaScriptが動き始め、記事を待たずにボタンが反応するようになりました" },
        { at: 600, text: "記事がそろい、続きのHTMLとして送っています" },
        { at: 700, text: "読み込み中の表示が、記事に入れ替わりました" },
      ],
    },
    {
      id: "ssg",
      label: "前もって作っておく（SSG）",
      parts: [
        { label: "見出し", stages: [[0, "build"], [50, "send"], [150, "shown"]] },
        { label: "記事の一覧", stages: [[0, "build"], [50, "send"], [150, "shown"]] },
        { label: "いいねボタン", stages: [[0, "build"], [50, "send"], [150, "shown"], [550, "ready"]] },
      ],
      moments: [
        { at: 0, text: "HTMLは、公開する前に作ってあります。サーバーが作る時間はかかりません" },
        { at: 50, text: "できているHTMLを、そのまま送っています" },
        { at: 150, text: "記事まで入った画面が見えました。ボタンは、まだ押しても反応しません" },
        { at: 550, text: "JavaScriptが動き始め、ボタンが反応するようになりました" },
      ],
    },
  ],
  note: "時間は、APIの返事に0.6秒かかる場合の例です。回線や端末の速さで変わります。",
};
