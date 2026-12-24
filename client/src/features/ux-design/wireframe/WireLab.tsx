import { useState } from "react";
import { ArrowDown, ArrowUp, RotateCcw } from "lucide-react";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import Finding from "../ui/Finding";
import RangeField from "../ui/RangeField";
import UxLab from "../ui/UxLab";
import {
  START,
  blockOf,
  layout,
  moveBlock,
  type BlockId,
  type Placed,
  type Row,
} from "./blocks";

/** 部品の高さに掛ける縮尺 */
const SCALE = 0.36;
/** 全部の部品を積んだときの高さ */
const FULL = layout(START, 0).total * SCALE;

/** 部品の中身の、灰色の下書き */
function Sketch({ id }: { id: BlockId }) {
  const bar = "block h-1.5 rounded-full bg-muted-foreground/50";
  switch (id) {
    case "photo":
      return (
        <svg
          viewBox="0 0 100 60"
          preserveAspectRatio="none"
          className="h-full w-full stroke-muted-foreground"
        >
          <path
            d="M0 0 L100 60 M100 0 L0 60"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    case "header":
      return <span className={`${bar} mx-3 w-1/3`} />;
    case "button":
      return <span className="mx-3 block h-4 rounded bg-foreground" />;
    case "slots":
      return (
        <span className="grid grid-cols-4 gap-1 px-3">
          {Array.from({ length: 8 }, (_, i) => (
            <span
              key={i}
              className="h-3.5 rounded-sm border border-muted-foreground/60"
            />
          ))}
        </span>
      );
    default:
      return (
        <span className="block space-y-1.5 px-3">
          <span className={`${bar} w-1/2`} />
          <span className={`${bar} w-4/5`} />
        </span>
      );
  }
}

/** 縮めたスマホの画面。線より上が、開いたときに見える範囲 */
function Phone({ rows, screen }: { rows: readonly Row[]; screen: number }) {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto w-44"
      style={{ height: FULL + 24 }}
    >
      <div className="overflow-hidden rounded-lg border border-muted-foreground/50 bg-background">
        {rows.map(({ id, height, inView }) => (
          <div
            key={id}
            className={`flex flex-col justify-center overflow-hidden border-b border-muted-foreground/50 ${inView ? "bg-card" : "bg-muted"}`}
            style={{ height: height * SCALE }}
          >
            <Sketch id={id} />
          </div>
        ))}
      </div>
      <div
        className="absolute -inset-x-3 border-t-2 border-dashed border-primary"
        style={{ top: screen * SCALE }}
      >
        <span className="absolute right-0 top-0.5 rounded bg-card px-1.5 text-xs font-bold text-primary">
          ここまで見える
        </span>
      </div>
    </div>
  );
}

const ICON_BUTTON =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-background aria-disabled:cursor-not-allowed aria-disabled:border-dashed aria-disabled:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";

/** 部品を並べ替え、最初の画面に何が入るかを見る */
export default function WireLab() {
  const [placed, setPlaced] = useState<readonly Placed[]>(START);
  const [screen, setScreen] = useState(640);
  const { rows, scroll } = layout(placed, screen);
  const inView = rows.filter((row) => row.inView);
  const sees = (id: BlockId) => inView.some((row) => row.id === id);
  const all = placed.every(({ shown }) => shown);

  return (
    <UxLab
      title="部品を並べて、最初の画面を組む"
      hint="体験教室のページを開いた人が、最初に見る範囲を決めます。矢印で並べ替え、チェックを外すと部品が消えます。"
      missions={[
        {
          text: "部品を1つも外さずに、予約ボタンを最初の画面に入れる",
          met: all && sees("button"),
        },
        {
          text: "写真・空いている日・予約ボタンを、一緒に最初の画面に入れる",
          met: sees("photo") && sees("slots") && sees("button"),
        },
        {
          text: "画面の高さを560pxにして、予約ボタンが見える並びに直す",
          met: screen <= 560 && sees("button"),
        },
      ]}
      note="高さは、幅390pxの画面を想定した作例の値です。実際に見える高さは、機種やブラウザーのバーで変わります。最初の画面に全部を詰め込むより、続きがあると分かる並びの方が良い場合もあります。"
    >
      <RangeField
        label="見る人の画面の高さ"
        value={screen}
        min={520}
        max={840}
        step={40}
        format={(v) => `${v}px`}
        onChange={setScreen}
      />
      <div className="grid gap-4 @lg:grid-cols-[1fr_13rem]">
        <ol className="space-y-1.5">
          {placed.map(({ id, shown }, i) => {
            const { label, height } = blockOf(id);
            return (
              <li
                key={id}
                className="flex items-center gap-1.5 rounded-lg border border-border bg-card p-1.5"
              >
                <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 px-1.5 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={shown}
                    onChange={() =>
                      setPlaced(
                        placed.map((p) =>
                          p.id === id ? { ...p, shown: !shown } : p,
                        ),
                      )
                    }
                    className="h-4 w-4 shrink-0 accent-primary"
                  />
                  <span className="min-w-0">
                    {label}
                    <span className="block text-xs text-muted-foreground">
                      {shown
                        ? `${height}px・${sees(id) ? "最初の画面に入る" : "スクロールの先"}`
                        : "外しています"}
                    </span>
                  </span>
                </label>
                <button
                  type="button"
                  aria-label={`${label}を上へ`}
                  aria-disabled={i === 0}
                  onClick={() => setPlaced(moveBlock(placed, i, -1))}
                  className={ICON_BUTTON}
                >
                  <ArrowUp size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`${label}を下へ`}
                  aria-disabled={i === placed.length - 1}
                  onClick={() => setPlaced(moveBlock(placed, i, 1))}
                  className={ICON_BUTTON}
                >
                  <ArrowDown size={16} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ol>
        <Phone rows={rows} screen={screen} />
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div role="status" className="min-h-12 min-w-0 flex-1 basis-60">
          <Finding reached={scroll === 0}>
            {scroll === null
              ? "予約ボタンがありません"
              : scroll === 0
                ? `予約ボタンが、最初の画面に入っています（見えている部品は${inView.length}つ）`
                : `予約ボタンまで、あと${scroll}pxのスクロール（見えている部品は${inView.length}つ）`}
          </Finding>
        </div>
        <button
          type="button"
          onClick={() => setPlaced(START)}
          className={SECONDARY_BUTTON}
        >
          <RotateCcw size={16} aria-hidden="true" />
          最初の並び
        </button>
      </div>
    </UxLab>
  );
}
