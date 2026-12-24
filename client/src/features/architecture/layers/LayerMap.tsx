import { Fragment, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  RotateCcw,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import InlineCode from "@/features/nextjs/ui/InlineCode";
import Missions from "@/features/nextjs/ui/Missions";
import { TEXT_BUTTON } from "@/features/nextjs/ui/styles";
import { useAchieved } from "@/features/nextjs/ui/useAchieved";
import { drawingOf, type Box, type Line } from "./drawing";
import {
  FILES,
  FIRST_LAYOUT,
  importsOf,
  labelOf,
  loneShared,
  metMissions,
  MISSIONS,
  PLACES,
  violationsOf,
  type CartButton,
  type FileId,
  type Layout,
} from "./model";

const CART_BUTTONS: readonly { label: string; value: CartButton }[] = [
  { label: "まだ作らない", value: "none" },
  { label: "商品がカートを読み込む", value: "direct" },
  { label: "appでつなぐ", value: "via-app" },
];

const areaStyle = ({ x, width, y, height }: Box) => ({ left: `${x}%`, width: `${width}%`, top: y, height });

/** 矢印の形と、先をファイルの端に合わせるためのずれ */
const HEADS: Record<Line["head"]["to"], { Icon: LucideIcon; shift: string }> = {
  up: { Icon: ChevronUp, shift: "-translate-x-1/2 -translate-y-[5px]" },
  down: { Icon: ChevronDown, shift: "-translate-x-1/2 -translate-y-[11px]" },
  left: { Icon: ChevronLeft, shift: "-translate-x-[5px] -translate-y-1/2" },
  right: { Icon: ChevronRight, shift: "-translate-x-[11px] -translate-y-1/2" },
};

function Lines({ lines, height }: { lines: readonly Line[]; height: number }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        {lines.map(({ from, to, path, isWrong }) => (
          <path
            key={`${from}-${to}`}
            d={path}
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeWidth={isWrong ? 2.5 : 1.5}
            strokeDasharray={isWrong ? "6 4" : undefined}
            className={isWrong ? "stroke-red-700 dark:stroke-red-300" : "stroke-muted-foreground"}
          />
        ))}
      </svg>
      {/* 図は横に伸び縮みするので、矢印の先は、形がゆがまないように別に置く */}
      {lines.map(({ from, to, head, isWrong }) => {
        const { Icon, shift } = HEADS[head.to];
        return (
          <Icon
            key={`${from}-${to}`}
            size={16}
            strokeWidth={3}
            className={`absolute ${shift} ${isWrong ? "text-red-700 dark:text-red-300" : "text-muted-foreground"}`}
            style={{ left: `${head.x}%`, top: head.y }}
          />
        );
      })}
    </div>
  );
}

/** 置き場所を選ぶと、importの向きの違反が線と文で分かる図 */
export default function LayerMap() {
  const [layout, setLayout] = useState<Layout>(FIRST_LAYOUT);
  const [cartButton, setCartButton] = useState<CartButton>("none");
  const [sawDirect, setSawDirect] = useState(false);
  const [picked, setPicked] = useState<FileId>("Button");
  const imports = importsOf(cartButton);
  const violations = violationsOf(layout, imports);
  const lone = loneShared(layout, imports);
  const achieved = useAchieved(metMissions(layout, cartButton, sawDirect));
  const drawing = drawingOf(layout, imports);
  const wrongFiles = new Set(violations.flatMap(({ from, to }) => [from, to]));
  const file = FILES.find(({ id }) => id === picked) ?? FILES[0];
  const targets = imports.filter(({ from }) => from === picked).map(({ to }) => to);

  const pickCart = (value: CartButton) => {
    setCartButton(value);
    if (value === "direct") setSawDirect(true);
  };
  const reset = () => {
    setLayout(FIRST_LAYOUT);
    setCartButton("none");
    setPicked("Button");
  };

  return (
    <LabFrame
      title="ファイルの置き場所と、importの向き"
      hint="図のファイルを押して、置き場所を選びます。線は「読み込んでいる」を表します。上の段から下の段へ向かう線だけなら、決まりどおりです。"
    >
      <Missions missions={MISSIONS} achieved={achieved} />
      <div className="grid gap-3 lg:grid-cols-[3fr_2fr]">
        <div className="min-w-0 rounded-xl border border-border bg-card p-2">
          <div className="relative" style={{ height: drawing.height }}>
            {PLACES.map(({ id }) => (
              <div key={id} className="absolute px-0.5" style={areaStyle(drawing.places[id])}>
                <div className="h-full rounded-lg border border-border bg-background" />
              </div>
            ))}
            <Lines lines={drawing.lines} height={drawing.height} />
            {PLACES.map(({ id, label }) => (
              <p
                key={id}
                className="absolute ml-1 mt-1.5 font-mono text-xs font-bold leading-4 text-foreground sm:ml-1.5"
                style={{ left: `${drawing.places[id].x}%`, top: drawing.places[id].y }}
              >
                {/* 線の通る所を空けるため、機能の名前は2行に分ける */}
                {label.split(/(?<=\/)/).map((part) => (
                  <span key={part} className="block tracking-tighter sm:tracking-normal">
                    {part}
                  </span>
                ))}
              </p>
            ))}
            {FILES.map(({ id }) => (
              <div key={id} className="absolute" style={areaStyle(drawing.files[id])}>
                <button
                  type="button"
                  aria-pressed={id === picked}
                  aria-label={`${id}（${labelOf(layout[id])}）${wrongFiles.has(id) ? "違反の線あり" : ""}`}
                  onClick={() => setPicked(id)}
                  className={`h-full w-full rounded-md border font-mono text-xs leading-[14px] text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    id === picked ? "border-primary bg-muted font-bold" : "border-border bg-card hover:bg-muted"
                  }`}
                >
                  {/* 狭い画面では、名前を大文字の前で2行に分ける */}
                  {id.split(/(?=[A-Z])/).map((part) => (
                    <Fragment key={part}>
                      <wbr />
                      {part}
                    </Fragment>
                  ))}
                </button>
              </div>
            ))}
          </div>
        </div>
        <div className="min-w-0 space-y-3 lg:row-span-2">
          <div className="min-h-44 space-y-3 rounded-xl border border-border bg-card p-3">
            <p className="min-h-20 text-sm leading-relaxed text-foreground">
              <strong className="font-mono">{picked}</strong>
              <span className="block text-muted-foreground">
                {file.text}
                {targets.length > 0 && `。読み込む物: ${targets.join("、")}`}
              </span>
            </p>
            <Choices
              label={`${picked}の置き場所`}
              showLabel
              items={PLACES.map(({ id, label }) => ({ label, value: id }))}
              value={layout[picked]}
              onPick={(place) => setLayout({ ...layout, [picked]: place })}
            />
          </div>
          <div className="rounded-xl border border-border bg-card p-3">
            <Choices label="「カートに入れる」ボタンの作り方" showLabel items={CART_BUTTONS} value={cartButton} onPick={pickCart} />
          </div>
        </div>
        <div role="status" className="min-h-44 space-y-1.5 rounded-xl border border-border bg-card p-3 text-sm">
          {violations.length === 0 ? (
            <p className="flex items-start gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
              違反の線は0本です
            </p>
          ) : (
            <>
              <p className="flex items-start gap-1.5 font-bold text-red-700 dark:text-red-300">
                <XCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                違反の線が{violations.length}本あります（図の破線）
              </p>
              <ul className="space-y-1">
                {violations.map((violation) => (
                  <li key={`${violation.from}-${violation.to}`} className="leading-relaxed text-foreground">
                    <InlineCode text={`\`${violation.from}\`が\`${violation.to}\`を読み込んでいる: ${violation.reason}`} />
                  </li>
                ))}
              </ul>
            </>
          )}
          {lone.map(({ file: name, user }) => (
            <p key={name} className="flex items-start gap-1.5 leading-relaxed text-foreground">
              <AlertTriangle size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-amber-800 dark:text-amber-300" />
              <span className="min-w-0">
                <InlineCode text={`違反ではありませんが、\`${name}\`を使うのは${labelOf(user)}だけです。その機能の中に置くと、機能を直すときに探す場所が1つで済みます`} />
              </span>
            </p>
          ))}
        </div>
      </div>
      <button type="button" onClick={reset} className={TEXT_BUTTON}>
        <RotateCcw size={14} aria-hidden="true" />
        はじめの置き場所に戻す
      </button>
      <p className="text-xs leading-relaxed text-muted-foreground">
        この決まりはbulletproof-reactの例にならっています。実際のプロジェクトでは、ESLintの設定で違反を見つけられます。
      </p>
    </LabFrame>
  );
}
