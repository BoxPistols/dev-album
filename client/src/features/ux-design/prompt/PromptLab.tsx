import { useState } from "react";
import Choices from "@/features/course/ui/Choices";
import Stats from "../ui/Stats";
import UxLab from "../ui/UxLab";
import {
  COLOR_WORDS,
  LIMIT_WORDS,
  PART_WORDS,
  countKinds,
  fourResults,
  sentence,
  type Words,
} from "./words";

const BRANDS = [
  { label: "青", value: "#2563EB" },
  { label: "緑", value: "#047857" },
  { label: "紫", value: "#7C3AED" },
] as const;

/** 指示の言葉を選び、同じ指示を4回出したときのばらつきを見る */
export default function PromptLab() {
  const [words, setWords] = useState<Words>({
    color: "vague",
    part: "vague",
    limit: "none",
  });
  const [brand, setBrand] = useState<string>(BRANDS[0].value);
  const results = fourResults(words, brand);
  const { colors, shapes, extras } = countKinds(results);
  const same = colors === 1 && shapes === 1 && extras === 0;

  return (
    <UxLab
      title="指示の言葉を選んで、4回分の結果を比べる"
      hint="言葉を1つずつ名前に置き換えると、4つの結果のうち、そろう所が増えていきます。"
      missions={[
        {
          text: "色だけをトークン名で言い、色がそろっても形がばらつくのを見る",
          met: words.color === "token" && words.part === "vague",
        },
        {
          text: "4つの結果を、全部同じにする",
          met: same,
        },
        {
          text: "全部同じになった状態で、トークンの色を変える",
          met: same && brand !== BRANDS[0].value,
        },
      ]}
      note="AIは動いていません。あいまいな指示で起こりやすいばらつきを、4回分の作例で再現しています。名前で指示しても違う結果になることはあるので、出力は目で確かめます。"
    >
      <div className="space-y-3">
        <Choices
          label="どの部品を"
          showLabel
          items={PART_WORDS}
          value={words.part}
          onPick={(part) => setWords((prev) => ({ ...prev, part }))}
        />
        <Choices
          label="何色で"
          showLabel
          items={COLOR_WORDS}
          value={words.color}
          onPick={(color) => setWords((prev) => ({ ...prev, color }))}
        />
        <Choices
          label="してほしくないこと"
          showLabel
          items={LIMIT_WORDS}
          value={words.limit}
          onPick={(limit) => setWords((prev) => ({ ...prev, limit }))}
        />
      </div>
      <div className="rounded-lg border border-border bg-card p-3">
        <p className="text-xs text-muted-foreground">できた指示</p>
        <p className="mt-1 min-h-24 text-sm leading-relaxed text-foreground @md:min-h-12">
          「{sentence(words)}」
        </p>
      </div>
      <ol
        aria-label="4回分の結果"
        className="grid grid-cols-2 gap-2 @2xl:grid-cols-4"
      >
        {results.map(({ color, radius, paddingX, size, extra }, i) => (
          <li
            key={i}
            className="rounded-lg border border-border p-2 text-center"
            style={{ backgroundColor: "#FFFFFF" }}
          >
            <span className="text-xs" style={{ color: "#52525B" }}>
              {i + 1}回目
            </span>
            <span
              aria-hidden="true"
              className="flex h-20 flex-col items-center justify-center gap-1"
            >
              <span className="h-4 text-xs" style={{ color: "#B91C1C" }}>
                {extra}
              </span>
              <span
                className="whitespace-nowrap py-2 font-bold"
                style={{
                  backgroundColor: color,
                  color: "#FFFFFF",
                  borderRadius: radius,
                  paddingInline: paddingX,
                  fontSize: size,
                }}
              >
                予約する
              </span>
            </span>
            <span className="font-mono text-xs" style={{ color: "#52525B" }}>
              {color}
            </span>
          </li>
        ))}
      </ol>
      <Stats
        items={[
          { label: "色", value: `${colors}種類` },
          { label: "形（角丸・余白・文字）", value: `${shapes}種類` },
          { label: "頼んでいない飾り", value: `${extras}個` },
        ]}
      />
      <p
        role="status"
        className="min-h-6 text-sm leading-relaxed text-foreground"
      >
        {same
          ? "4回とも同じ結果です。決めた名前を参照するだけなので、選び直しが起きません。"
          : "名前で決めていない所が、回ごとに変わっています。"}
      </p>
      <Choices<string>
        label="トークンcolor/actionの色"
        showLabel
        items={BRANDS}
        value={brand}
        onPick={setBrand}
      />
    </UxLab>
  );
}
