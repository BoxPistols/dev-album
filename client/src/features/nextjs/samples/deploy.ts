import type { NextSample } from "../core/types";
import { clicked, said } from "./judge";

/** 「Vercelデプロイ」に置く見本 */

const ENV_PAGE = `import { ReadButton } from "@/components/read-button";

export default function Home() {
  return (
    <main>
      <h1>環境変数の届く場所</h1>
      <p>サーバーで読んだ値: {process.env.API_URL ?? "なし"}</p>
      <ReadButton />
    </main>
  );
}
`;

const READ_BUTTON = `"use client";

import { useState } from "react";

export function ReadButton() {
  const [value, setValue] = useState("まだ読んでいません");

  return (
    <div>
      <button onClick={() => setValue(process.env.API_URL ?? "なし")}>
        ブラウザで読む
      </button>
      <p>ブラウザで読んだ値: {value}</p>
    </div>
  );
}
`;

const ENV_LOCAL = `API_URL=https://api.example.com
SECRET_KEY=himitsu-0123
`;

const publish = (code: string): string => code.replaceAll("API_URL", "NEXT_PUBLIC_API_URL");

/** 接頭辞で、環境変数がブラウザに届くかが変わる */
export const ENV_PUBLIC: NextSample = {
  id: "env-public",
  title: "環境変数が、ブラウザに届くかを確かめる",
  lead: "`.env.local`の値を、サーバーの部品とブラウザの部品の両方から読みます。名前のはじめに`NEXT_PUBLIC_`が付いた物だけが、ブラウザに届きます。",
  files: {
    ".env.local": ENV_LOCAL,
    "app/layout.tsx": `export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
`,
    "app/page.tsx": ENV_PAGE,
    "components/read-button.tsx": READ_BUTTON,
  },
  open: ".env.local",
  panel: "browser",
  missions: [
    {
      id: "server-only",
      text: "「ブラウザで読む」を押し、サーバーで読んだ値と見比べる",
      note: "同じ`API_URL`でも、ブラウザの部品からは読めませんでした。",
      done: (state) => clicked(state, "ブラウザで読む") && said(state, "ブラウザで読んだ値: なし", "サーバーで読んだ値: https://"),
      steps: [{ edit: { ".env.local": ENV_LOCAL, "app/page.tsx": ENV_PAGE, "components/read-button.tsx": READ_BUTTON } }, { click: "ブラウザで読む" }],
    },
    {
      id: "public",
      text: "3つのファイルの`API_URL`を、すべて`NEXT_PUBLIC_API_URL`に変え、もう一度押す",
      note: "本物では、`next build`のときに、この値がブラウザに届くコードへ書き込まれます。",
      done: (state) => clicked(state, "ブラウザで読む") && said(state, "ブラウザで読んだ値: https://api.example.com"),
      steps: [
        {
          edit: {
            ".env.local": publish(ENV_LOCAL),
            "app/page.tsx": publish(ENV_PAGE),
            "components/read-button.tsx": publish(READ_BUTTON),
          },
        },
        { click: "ブラウザで読む" },
      ],
    },
    {
      id: "leak",
      text: "`components/read-button.tsx`の`<div>`の中に`<p>{process.env.SECRET_KEY}</p>`を書き、「ブラウザに届いた物」のHTMLで値を探す。見つけたら消す",
      note: "ブラウザの部品も、最初のHTMLはサーバーで作られます。接頭辞が無くても、画面に書いた値はHTMLに入り、だれでも読めます。ブラウザの側では空になるので、食い違いの注意も出ます。",
      done: ({ delivered }) => delivered.html.some(({ text }) => text.includes("himitsu-0123")),
      steps: [
        {
          edit: {
            "components/read-button.tsx": publish(READ_BUTTON).replace(
              "    <div>\n",
              "    <div>\n      <p>{process.env.SECRET_KEY}</p>\n",
            ),
          },
        },
      ],
    },
  ],
  answer: {
    ".env.local": publish(ENV_LOCAL),
    "app/page.tsx": publish(ENV_PAGE),
    "components/read-button.tsx": publish(READ_BUTTON),
  },
  note: "本物の`next dev`も、`.env.local`を書き換えると自動で読み直します（16.5.3で確かめました）。",
};
