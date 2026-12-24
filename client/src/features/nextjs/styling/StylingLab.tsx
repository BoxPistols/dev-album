import { CircleSlash, OctagonAlert, Palette } from "lucide-react";
import { useId, useState } from "react";
import { CHOICE_ROW } from "@/features/course/ui/buttons";
import LabFrame from "@/features/course/ui/LabFrame";
import InlineCode from "../ui/InlineCode";
import Missions from "../ui/Missions";
import { codeOf, METHODS, PLACES, resultOf, STYLE_MISSIONS, usesRegistry, type Choice } from "./methods";

/** 小さな画面。色が付いたかを、言葉とアイコンでも示す */
function Screen({ title, isColored, isStopped }: { title: string; isColored: boolean; isStopped: boolean }) {
  const Icon = isStopped ? OctagonAlert : isColored ? Palette : CircleSlash;
  return (
    <div className="min-w-0 rounded-xl border border-border bg-card p-3">
      <p className="text-xs font-bold text-foreground">{title}</p>
      <div className="mt-2 flex min-h-16 items-center rounded-lg border border-border bg-background px-3">
        {!isStopped && (
          <span className={`text-xl font-bold ${isColored ? "text-teal-700 dark:text-teal-300" : "text-foreground"}`}>料金表</span>
        )}
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-foreground">
        <Icon size={14} aria-hidden="true" className="shrink-0" />
        {isStopped ? "エラーで、画面が出ない" : isColored ? "色が付いている" : "色が付いていない"}
      </p>
    </div>
  );
}

/** 1つを選ぶ欄。選んでも行の数が変わらないよう、幅ごとに列の数を決めておく */
function Pick<T extends string>({
  label,
  items,
  value,
  onPick,
}: {
  label: string;
  items: readonly { label: string; value: T }[];
  value: T;
  onPick: (value: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 text-xs font-bold text-foreground">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <label key={item.value} className={CHOICE_ROW}>
            <input
              type="radio"
              name={name}
              checked={item.value === value}
              onChange={() => onPick(item.value)}
              className="h-4 w-4 shrink-0 accent-primary"
            />
            {item.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const BLOCK =
  "overflow-x-auto whitespace-pre rounded-lg border border-border bg-background p-3 font-mono text-xs leading-relaxed text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";

/** 見た目の書き方・書く場所・レジストリの組み合わせで、最初の画面に色が付くかを見比べる枠 */
export default function StylingLab() {
  const [choice, setChoice] = useState<Choice>({ method: "modules", place: "server", registry: false });
  const [achieved, setAchieved] = useState<ReadonlySet<string>>(new Set());
  const { error, first, after, kb, html, why } = resultOf(choice);
  const hasRegistry = usesRegistry(choice.method);

  const pick = (patch: Partial<Choice>) => {
    const next = { ...choice, ...patch };
    setChoice(next);
    const done = STYLE_MISSIONS.filter((mission) => mission.done(next)).map(({ id }) => id);
    if (done.length > 0) setAchieved((current) => new Set([...current, ...done]));
  };

  return (
    <LabFrame
      title="どの書き方なら、最初の画面から色が付くか"
      hint="同じ「料金表」の文字に色を付けます。書き方と書く場所を選ぶと、JavaScriptが動く前と動いたあとの画面が変わります。"
    >
      <Missions missions={STYLE_MISSIONS} achieved={achieved} />
      <div className="space-y-3 rounded-xl border border-border bg-card p-3">
        <Pick label="書き方" items={METHODS} value={choice.method} onPick={(method) => pick({ method })} />
        <Pick label="書く場所" items={PLACES} value={choice.place} onPick={(place) => pick({ place })} />
        <label className={`${CHOICE_ROW} min-h-20 sm:min-h-11 has-[:disabled]:cursor-not-allowed has-[:disabled]:text-muted-foreground`}>
          <input
            type="checkbox"
            checked={hasRegistry && choice.registry}
            disabled={!hasRegistry}
            onChange={(event) => pick({ registry: event.target.checked })}
            className="h-4 w-4 shrink-0 accent-primary"
          />
          <span>
            <code>app/layout.tsx</code>にレジストリを置く{!hasRegistry && "（この書き方では使いません）"}
          </span>
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Screen title="JavaScriptが動く前" isColored={first} isStopped={error !== null} />
        <Screen title="動いたあと" isColored={after} isStopped={error !== null} />
      </div>
      <div role="status" className="min-h-42 space-y-1 text-sm leading-relaxed text-foreground sm:min-h-20">
        <p>
          <InlineCode text={why} />
        </p>
        <p>
          ブラウザに届くJavaScript: <strong className="font-mono">{error ? "なし" : kb === 0 ? "増えない" : `約${kb}KB増える`}</strong>
        </p>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="min-w-0">
          <p className="mb-1 font-mono text-xs font-bold text-foreground">components/card.tsx</p>
          <pre tabIndex={0} aria-label="components/card.tsxのコード" className={`${BLOCK} min-h-56`}>
            {codeOf(choice)}
          </pre>
        </div>
        <div className="min-w-0">
          <p className="mb-1 text-xs font-bold text-foreground">{error ? "出る文" : "届いたHTML（関わる所）"}</p>
          <pre
            tabIndex={0}
            lang={error ? "en" : undefined}
            aria-label={error ? "出る文" : "届いたHTML"}
            className={`${BLOCK} min-h-56 ${error ? "whitespace-pre-wrap" : ""}`}
          >
            {error ?? html}
          </pre>
        </div>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        2026-12-24に、Next.js 16.5.3・styled-components 6.7.0・Emotion 11.14の本番ビルドを動かした記録です（<code>compiler.styledComponents</code>は
        <code>true</code>）。この枠の中でビルドしているわけではありません。KBはgzipで圧縮した大きさで、書く量で変わります。HTMLは、関わる所だけを抜き出しています。
      </p>
    </LabFrame>
  );
}
