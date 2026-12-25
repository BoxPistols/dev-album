import { useState } from "react";
import Choices from "@/features/course/ui/Choices";
import { VISIONS, contrast, rgbOf, type Vision } from "../core/color";
import CheckField from "../ui/CheckField";
import Finding from "../ui/Finding";
import UxLab from "../ui/UxLab";
import {
  CLEAR,
  PALETTES,
  STATUSES,
  WEEK,
  look,
  smallestDifference,
  type Palette,
} from "./palettes";

/** 記号を載せる色。白と黒のうち、読みやすい方 */
function inkOn(hex: string): string {
  const color = rgbOf(hex);
  return contrast(color, rgbOf("#FFFFFF")) >= contrast(color, rgbOf("#000000"))
    ? "#FFFFFF"
    : "#000000";
}

/** 色だけで示した予約表を、色の見え方を変えて読む */
export default function ColorVisionLab() {
  const [palette, setPalette] = useState<Palette>(PALETTES[0].value);
  const [vision, setVision] = useState<Vision>("normal");
  const [marks, setMarks] = useState(false);
  const { colors, closest } = look(palette, vision);
  const clear = closest.difference >= CLEAR;
  const [first, second] = closest.names;

  return (
    <UxLab
      title="見え方を変えて、色だけの予約表を読む"
      hint="「色の見え方」を切り替えて、火曜と木曜のどちらに空きがあるかを読み取ります。"
      missions={[
        {
          text: "「空きあり」と「満席」が、ほぼ同じ色になる見え方を見つける",
          met: !marks && closest.difference < 0.02 && first === "空きあり",
        },
        {
          text: "色の差が小さいまま、記号と文字を足して読めるようにする",
          met: marks && !clear,
        },
        {
          text: "どの見え方でも差が0.1以上になる配色を選ぶ",
          met: smallestDifference(palette) >= CLEAR,
        },
      ]}
      note="1型・2型・3型は、色の値を行列で置き換えた近似です。見え方には個人差があり、実際の見え方そのものではありません。色の差は、OKLabという色の表し方での距離です。0.02がちょうど見分けられる差とされる値で、0.1はこの教材の目安です。"
    >
      <Choices
        label="色の見え方"
        showLabel
        items={VISIONS.map(({ id, label }) => ({ label, value: id }))}
        value={vision}
        onPick={setVision}
      />
      <Choices
        label="配色"
        showLabel
        items={PALETTES}
        value={palette}
        onPick={setPalette}
      />
      <CheckField
        label="記号と文字を足す"
        checked={marks}
        onChange={setMarks}
      />
      <div className="rounded-lg border border-border bg-card p-3">
        <ul aria-label="1週間の空き" className="grid grid-cols-7 gap-1">
          {WEEK.map(({ day, status }) => (
            <li key={day} className="min-w-0 text-center">
              <span className="block text-xs text-muted-foreground">{day}</span>
              <span
                className="mt-1 flex h-12 items-center justify-center rounded-md text-lg font-bold"
                style={{
                  backgroundColor: colors[status],
                  color: inkOn(colors[status]),
                }}
              >
                {marks && (
                  <span aria-hidden="true">{STATUSES[status].mark}</span>
                )}
                <span className="sr-only">{STATUSES[status].label}</span>
              </span>
            </li>
          ))}
        </ul>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground">
          {STATUSES.map(({ label, mark }, i) => (
            <li key={label} className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="flex h-5 w-5 items-center justify-center rounded text-xs font-bold"
                style={{ backgroundColor: colors[i], color: inkOn(colors[i]) }}
              >
                {marks && mark}
              </span>
              {label}
            </li>
          ))}
        </ul>
      </div>
      <div role="status" className="min-h-12">
        <Finding reached={clear || marks}>
          いちばん近い2色は「{first}」と「{second}」。差は
          {closest.difference.toFixed(3)}
          {clear
            ? "で、色だけでも見分けやすい"
            : marks
              ? "と小さいが、記号と文字で読める"
              : "と小さく、色だけでは見分けにくい"}
        </Finding>
      </div>
      <div className="rounded-lg border border-border bg-card">
        <table className="w-full text-sm text-foreground">
          <caption className="sr-only">
            見え方ごとの、いちばん近い2色の差
          </caption>
          <thead>
            <tr className="text-left text-xs text-muted-foreground">
              <th className="px-3 py-2 font-medium">見え方</th>
              <th className="wrap-anywhere px-3 py-2 font-medium">いちばん近い2色の差</th>
            </tr>
          </thead>
          <tbody>
            {VISIONS.map(({ id, label }) => {
              const { difference } = look(palette, id).closest;
              return (
                <tr key={id} className="border-t border-border">
                  <th scope="row" className="px-3 py-1.5 text-left font-normal">
                    {label}
                  </th>
                  <td className="px-3 py-1.5 tabular-nums">
                    {difference.toFixed(3)}
                    <span className="ml-2 inline-block text-xs text-muted-foreground">
                      {difference >= CLEAR ? "見分けやすい" : "見分けにくい"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </UxLab>
  );
}
