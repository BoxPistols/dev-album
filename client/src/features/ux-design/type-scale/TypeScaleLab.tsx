import { useState } from "react";
import Choices from "@/features/course/ui/Choices";
import CheckField from "../ui/CheckField";
import RangeField from "../ui/RangeField";
import Stats from "../ui/Stats";
import UxLab from "../ui/UxLab";
import { RATIOS, STEPS, SUBTLE, readScale, type StepId } from "./scale";

const SAMPLE: Record<StepId, string> = {
  title: "港の朝市を歩く",
  heading: "まず、市場の入口から",
  subheading: "店が開くのは朝6時",
  body: "魚と野菜の店が並び、奥に食堂があります。早い時間ほど、店の人と話せます。",
  caption: "写真と文: 編集部",
};

/** 本文の大きさと倍率を動かし、文字の階層を作る */
export default function TypeScaleLab() {
  const [base, setBase] = useState(16);
  const [ratio, setRatio] = useState<number>(1.125);
  const [blurred, setBlurred] = useState(false);
  const { sizes, titleRatio, titleChars, firstGap } = readScale(base, ratio);

  return (
    <UxLab
      title="倍率を1つ決めて、文字の階層を作る"
      hint="本文の大きさに同じ倍率を掛けていくと、見出しの大きさが決まります。倍率を変えて、階層の見え方を比べます。"
      missions={[
        {
          text: "ぼかしても、大見出しと本文の違いが分かる倍率を探す（大見出しを本文の2倍以上にする）",
          met: blurred && titleRatio >= 2,
        },
        {
          text: "大見出しが本文の2倍以上で、スマホの1行に8文字以上入る組を見つける",
          met: titleRatio >= 2 && titleChars >= 8,
        },
        {
          text: "本文を18px以上にして、見出しも一緒に大きくなるのを見る",
          met: base >= 18,
        },
      ]}
      note={`1行の文字数は、左右の余白を除いた幅を320pxとし、日本語の1文字を文字の大きさと同じ幅として数えています。小見出しと本文の差が分かりにくい${SUBTLE}px未満という線は、この教材の目安です。`}
    >
      <div className="grid gap-4 @xl:grid-cols-2">
        <RangeField
          label="本文の大きさ"
          value={base}
          min={14}
          max={20}
          format={(v) => `${v}px`}
          onChange={setBase}
        />
        <Choices
          label="1段ごとの倍率"
          showLabel
          items={RATIOS.map((value) => ({ label: `${value}倍`, value }))}
          value={ratio}
          onPick={setRatio}
        />
      </div>
      <CheckField
        label="ぼかして見る（目を細めたときに、何が残るか）"
        checked={blurred}
        onChange={setBlurred}
      />
      <div
        tabIndex={0}
        role="group"
        aria-label="記事の見本"
        className="h-80 overflow-y-auto rounded-lg border border-border bg-background p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <div
          className="space-y-2 break-words text-foreground"
          style={blurred ? { filter: "blur(3px)" } : undefined}
        >
          {STEPS.map(({ id, label, power }) => (
            <div key={id}>
              <p className="text-xs text-muted-foreground">
                {label} {sizes[id].toFixed(1)}px
              </p>
              <p
                className={power > 0 ? "font-bold" : ""}
                style={{
                  fontSize: sizes[id],
                  lineHeight: power > 0 ? 1.3 : 1.7,
                }}
              >
                {SAMPLE[id]}
              </p>
            </div>
          ))}
        </div>
      </div>
      <Stats
        items={[
          {
            label: "大見出しは本文の",
            value: `${titleRatio.toFixed(2)}倍`,
            sub: `${ratio}を3回掛けた値`,
          },
          {
            label: "小見出しと本文の差",
            value: `${firstGap.toFixed(1)}px`,
            sub: firstGap < SUBTLE ? "差が小さい" : "差が分かる",
          },
          {
            label: "スマホの1行に入る大見出し",
            value: `${titleChars}文字`,
            sub: titleChars < 8 ? "折り返しが増える" : "短い題なら1行",
          },
        ]}
      />
    </UxLab>
  );
}
