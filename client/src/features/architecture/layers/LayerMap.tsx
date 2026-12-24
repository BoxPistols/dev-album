import { useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, RotateCcw, XCircle } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import InlineCode from "@/features/nextjs/ui/InlineCode";
import Missions from "@/features/nextjs/ui/Missions";
import { TEXT_BUTTON } from "@/features/nextjs/ui/styles";
import { useAchieved } from "@/features/nextjs/ui/useAchieved";
import {
  drawingOf,
  FILES,
  FIRST_LAYOUT,
  importsOf,
  labelOf,
  loneShared,
  metMissions,
  MISSIONS,
  PLACES,
  violationsOf,
  type Box,
  type CartButton,
  type FileId,
  type Import,
  type Layout,
} from "./model";

const CART_BUTTONS: readonly { label: string; value: CartButton }[] = [
  { label: "まだ作らない", value: "none" },
  { label: "商品がカートを読み込む", value: "direct" },
  { label: "appでつなぐ", value: "via-app" },
];

const areaStyle = ({ x, width, y, height }: Box) => ({ left: `${x}%`, width: `${width}%`, top: y, height });
const keyOf = ({ from, to }: Import) => `${from}-${to}`;

interface Line extends Import {
  /** 横の位置は%、縦はpx */
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** 着く側へ向かう向き。同じ高さなら、下を回って下から入る */
  isDown: boolean;
  isLevel: boolean;
  isWrong: boolean;
}

/** 読み込む側から、読み込まれる側へ引く線。違反の線は、上に重ねて描く */
function linesOf(layout: Layout, imports: readonly Import[]): Line[] {
  const { files } = drawingOf(layout);
  const wrong = new Set(violationsOf(layout, imports).map(keyOf));
  return imports
    .map((item): Line => {
      const [a, b] = [files[item.from], files[item.to]];
      const isDown = b.y > a.y;
      const isLevel = b.y === a.y;
      return {
        ...item,
        x1: a.x + a.width / 2,
        x2: b.x + b.width / 2,
        y1: isDown || isLevel ? a.y + a.height : a.y,
        y2: isDown ? b.y : b.y + b.height,
        isDown,
        isLevel,
        isWrong: wrong.has(keyOf(item)),
      };
    })
    .sort((a, b) => Number(a.isWrong) - Number(b.isWrong));
}

const pathOf = ({ x1, y1, x2, y2, isLevel }: Line) => {
  const bend = isLevel ? 24 : (y2 - y1) / 2;
  return `M ${x1} ${y1} C ${x1} ${y1 + bend}, ${x2} ${isLevel ? y2 + bend : y2 - bend}, ${x2} ${y2}`;
};

function Lines({ lines, height }: { lines: readonly Line[]; height: number }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        {lines.map((line) => (
          <path
            key={keyOf(line)}
            d={pathOf(line)}
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeWidth={line.isWrong ? 2.5 : 1.5}
            strokeDasharray={line.isWrong ? "6 4" : undefined}
            className={line.isWrong ? "stroke-red-700 dark:stroke-red-300" : "stroke-muted-foreground"}
          />
        ))}
      </svg>
      {/* 図は横に伸び縮みするので、矢印の先は、形がゆがまないように別に置く */}
      {lines.map((line) => {
        const Head = line.isDown ? ChevronDown : ChevronUp;
        return (
          <Head
            key={keyOf(line)}
            size={16}
            strokeWidth={3}
            className={`absolute -translate-x-1/2 ${line.isDown ? "-translate-y-3" : "-translate-y-1"} ${
              line.isWrong ? "text-red-700 dark:text-red-300" : "text-muted-foreground"
            }`}
            style={{ left: `${line.x2}%`, top: line.y2 }}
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
  const drawing = drawingOf(layout);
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
            {PLACES.map(({ id, label }) => (
              <div key={id} className="absolute px-0.5" style={areaStyle(drawing.places[id])}>
                <div className="h-full rounded-lg border border-border bg-background" />
              </div>
            ))}
            <Lines lines={linesOf(layout, imports)} height={drawing.height} />
            {PLACES.map(({ id, label }) => (
              <p
                key={id}
                className="absolute ml-1.5 mt-1 rounded bg-background px-1 font-mono text-xs font-bold text-foreground"
                style={{ left: `${drawing.places[id].x}%`, top: drawing.places[id].y }}
              >
                {/* 狭い画面でも切れないように、機能の名前は後ろだけを見せる */}
                <span className="sm:hidden">{label.replace("features/", "")}</span>
                <span className="hidden sm:inline">{label}</span>
              </p>
            ))}
            {FILES.map(({ id }) => (
              <div key={id} className="absolute px-1 sm:px-1.5" style={areaStyle(drawing.files[id])}>
                <button
                  type="button"
                  aria-pressed={id === picked}
                  aria-label={`${id}（${labelOf(layout[id])}）${wrongFiles.has(id) ? "違反の線あり" : ""}`}
                  onClick={() => setPicked(id)}
                  className={`h-full w-full truncate rounded-md border font-mono text-xs tracking-tight text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:tracking-normal ${
                    id === picked ? "border-primary bg-muted font-bold" : "border-border bg-card hover:bg-muted"
                  }`}
                >
                  {id}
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
                  <li key={keyOf(violation)} className="leading-relaxed text-foreground">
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
