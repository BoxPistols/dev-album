import { useState } from "react";
import { Link } from "wouter";
import { formatRatio } from "../core/color";
import CheckField from "../ui/CheckField";
import UxLab from "../ui/UxLab";
import { ALL_OFF, PAPER, measure, styleOf, type Switches } from "./card";

const SWITCHES: { id: keyof Switches; label: string }[] = [
  { id: "space", label: "余白で、組を作る" },
  { id: "size", label: "文字の大きさに差を付ける" },
  { id: "color", label: "題を濃くして、ボタンに色を付ける" },
];

/** 同じ内容のカードに、3つの決め事で目に入る順番を付ける */
export default function ThreeSwitchesLab() {
  const [on, setOn] = useState(ALL_OFF);
  const { inner, outer, title, body, titleInk, ink, action } = styleOf(on);
  const { space, size, title: titleRatio, text } = measure(on);
  const count = Object.values(on).filter(Boolean).length;

  return (
    <UxLab
      title="3つのスイッチで、案内に読む順番を付ける"
      hint="書いてある言葉は1文字も変わりません。スイッチを1つずつ入れて、どこから目に入るかの変化を見ます。"
      missions={[
        { text: "スイッチを1つだけ入れて、変化を見る", met: count === 1 },
        { text: "3つとも入れて、最初の状態と見比べる", met: count === 3 },
      ]}
      note="最初の状態でも、文字のコントラスト比は4.5:1以上です。スイッチで変わるのは、読めるかどうかより、目に入る順番です。色はこの案内の作例の値で、サイトのライト・ダークの切り替えには連動しません。"
    >
      <div className="grid gap-4 @lg:grid-cols-2">
        <div
          aria-hidden="true"
          className="flex h-72 flex-col justify-center rounded-lg border border-border px-5"
          style={{
            backgroundColor: PAPER,
            color: ink,
            fontSize: body,
            lineHeight: 1.4,
            gap: outer,
          }}
        >
          <div className="flex flex-col" style={{ gap: inner }}>
            <p
              style={{
                fontSize: title,
                fontWeight: on.size ? 700 : 400,
                color: titleInk,
              }}
            >
              土曜の陶芸教室
            </p>
            <p>茶わんを1つ作ります</p>
          </div>
          <div className="flex flex-col" style={{ gap: inner }}>
            <p>1月9日（土）10:00〜12:00</p>
            <p>参加費3,000円・手ぶらで参加できます</p>
          </div>
          <span
            className="self-start rounded-lg px-4 py-2"
            style={{
              backgroundColor: action,
              color: PAPER,
              fontWeight: on.size ? 700 : 400,
            }}
          >
            予約する
          </span>
        </div>
        <div className="space-y-2">
          {SWITCHES.map(({ id, label }) => (
            <CheckField
              key={id}
              label={label}
              checked={on[id]}
              onChange={(value) => setOn({ ...on, [id]: value })}
            />
          ))}
          <div role="status">
            <dl className="space-y-1 pt-1 text-sm leading-relaxed text-foreground">
              <div className="flex justify-between gap-3">
                <dt>組と組の間は、中の余白の</dt>
                <dd className="font-bold tabular-nums">{space.toFixed(1)}倍</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>題の文字は、ほかの文字の</dt>
                <dd className="font-bold tabular-nums">{size.toFixed(1)}倍</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>題のコントラスト比</dt>
                <dd className="font-bold tabular-nums">
                  {formatRatio(titleRatio)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>ほかの文字のコントラスト比</dt>
                <dd className="font-bold tabular-nums">{formatRatio(text)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
      <p className="min-h-6 text-sm leading-relaxed text-foreground">
        この数値を自分で動かす見本は、
        <Link
          href="/ux-design/ui-design/visual-design"
          className="font-medium text-primary underline underline-offset-4"
        >
          ビジュアルデザインの原則
        </Link>
        にあります。
      </p>
    </UxLab>
  );
}
