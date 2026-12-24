import type { CSSProperties } from "react";
import { colorOf, type ComponentId, type Tokens } from "./graph";
import type { Theme } from "./dtcg";

/** トークンの色で描いた小さな画面。変更の届く部品を、点線で囲む */
export default function TokenPreview({
  tokens,
  theme,
  affected,
}: {
  tokens: Tokens;
  theme: Theme;
  affected: ReadonlySet<ComponentId>;
}) {
  const color = (id: ComponentId) => colorOf(tokens, theme, id);
  /** 囲みの線は、カードの文字と同じ色にする。どのテーマの面の上でも見える */
  const mark = (...ids: ComponentId[]): CSSProperties | undefined =>
    ids.some((id) => affected.has(id))
      ? { outline: `2px dashed ${color("card/text")}`, outlineOffset: 3 }
      : undefined;
  return (
    <div
      aria-hidden="true"
      className="space-y-4 rounded-lg border border-border p-5"
      style={{
        backgroundColor: color("card/background"),
        color: color("card/text"),
        ...mark("card/background"),
      }}
    >
      <div className="flex gap-4 text-sm">
        <span
          className="border-b-4 pb-1 font-bold"
          style={{
            borderColor: color("tab/indicator"),
            ...mark("tab/indicator"),
          }}
        >
          予約
        </span>
        <span className="pb-1">履歴</span>
      </div>
      <p className="text-sm leading-relaxed" style={mark("card/text")}>
        土曜の陶芸教室に、あと2席あります。持ち物はエプロンだけです。
      </p>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <span
          className="rounded-lg px-4 py-2.5 font-bold"
          style={{
            backgroundColor: color("button/background"),
            color: color("button/label"),
            ...mark("button/background", "button/label"),
          }}
        >
          予約する
        </span>
        <span
          className="underline underline-offset-4"
          style={{ color: color("link/text"), ...mark("link/text") }}
        >
          教室の場所を見る
        </span>
      </div>
    </div>
  );
}
