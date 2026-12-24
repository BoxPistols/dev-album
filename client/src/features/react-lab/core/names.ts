/** 変換する側と、画面のiframeの両方が使う名前 */

/** ここから動き始める（Viteのひな形と同じ） */
export const ENTRY = "src/main.tsx";

export const isRouter = (spec: string): boolean => spec === "react-router" || spec === "react-router-dom";
