import { useState } from "react";
import { ArrowLeftRight, CheckCircle2, XCircle } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import { formatRatio, rgbOf, toHsl } from "../core/color";
import ColorField from "../ui/ColorField";
import UxLab from "../ui/UxLab";
import { EXAMPLES, check, type ColorPair } from "./levels";

/** 橙から黄の間の、鮮やかな色 */
function isOrange(hex: string): boolean {
  const { h, s } = toHsl(rgbOf(hex));
  return h >= 15 && h <= 60 && s >= 50;
}

/** 文字色と背景色を動かし、コントラスト比とWCAGの判定を見る */
export default function ContrastLab() {
  const [pair, setPair] = useState<ColorPair>(EXAMPLES[0].value);
  const [swapped, setSwapped] = useState(false);
  const { ratio, results } = check(pair);
  const normalAA = results[0].pass;

  return (
    <UxLab
      title="文字色と背景色を動かして、読める組み合わせを探す"
      hint="「明るさ」のつまみを動かすと、コントラスト比と4つの判定がその場で変わります。"
      missions={[
        {
          text: "通常の文字のAA（4.5:1以上）を満たす組にする",
          met: normalAA,
        },
        {
          text: "文字色と背景色を入れ替えて、比が変わらないことを確かめる",
          met: swapped,
        },
        {
          text: "「オレンジのボタン」を、白い文字のままAAにする（背景の明るさを動かす）",
          met: normalAA && pair.text === "#FFFFFF" && isOrange(pair.background),
        },
      ]}
      note="比は小数2桁で切り捨てて見せ、合否は切り捨てる前の値で決めています。4.499:1は、4.5:1を満たしません。大きな文字は、24px以上か、太字で18.5px以上です。"
    >
      <Choices
        label="色の例"
        showLabel
        items={EXAMPLES}
        value={
          EXAMPLES.find(
            ({ value }) =>
              value.text === pair.text && value.background === pair.background,
          )?.value ?? pair
        }
        onPick={setPair}
      />
      <div className="grid gap-4 @xl:grid-cols-2">
        {/* 比と合否は右の欄で伝える。読めない組も見せる見本なので、読み上げの対象から外す */}
        <div
          aria-hidden="true"
          className="flex flex-col justify-center gap-2 rounded-lg border border-border p-4"
          style={{ color: pair.text, backgroundColor: pair.background }}
        >
          <p className="text-2xl leading-snug">大きな文字の見え方（24px）</p>
          <p className="text-base leading-relaxed">
            通常の文字の見え方です。画面を少し離して、読めるかを確かめます（16px）
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <p role="status" className="text-sm text-foreground">
            コントラスト比
            <strong className="ml-2 text-2xl tabular-nums">
              {formatRatio(ratio)}
            </strong>
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            {results.map(({ text, level, need, pass }) => (
              <li
                key={`${text}${level}`}
                className="flex items-center gap-2 text-foreground"
              >
                {pass ? (
                  <CheckCircle2
                    size={16}
                    aria-hidden="true"
                    className="shrink-0 text-emerald-700 dark:text-emerald-300"
                  />
                ) : (
                  <XCircle
                    size={16}
                    aria-hidden="true"
                    className="shrink-0 text-red-700 dark:text-red-300"
                  />
                )}
                <span className="flex-1">
                  {text}の{level}（{need}:1以上）
                </span>
                <strong>{pass ? "合格" : "不足"}</strong>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="grid gap-4 @xl:grid-cols-2">
        <ColorField
          label="文字色"
          value={pair.text}
          onChange={(text) => setPair((prev) => ({ ...prev, text }))}
        />
        <ColorField
          label="背景色"
          value={pair.background}
          onChange={(background) =>
            setPair((prev) => ({ ...prev, background }))
          }
        />
      </div>
      <button
        type="button"
        onClick={() => {
          setSwapped(true);
          setPair(({ text, background }) => ({
            text: background,
            background: text,
          }));
        }}
        className={SECONDARY_BUTTON}
      >
        <ArrowLeftRight size={16} aria-hidden="true" />
        文字色と背景色を入れ替える
      </button>
    </UxLab>
  );
}
