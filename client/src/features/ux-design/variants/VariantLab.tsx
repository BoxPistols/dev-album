import { useState } from "react";
import Choices from "@/features/course/ui/Choices";
import CheckField from "../ui/CheckField";
import Stats from "../ui/Stats";
import UxLab from "../ui/UxLab";
import { axesOf, combinations, declared, type Combination } from "./axes";
import SampleButton from "./SampleButton";

const INITIAL: Combination = {
  variant: "Primary",
  size: "Medium",
  state: "Default",
  icon: "なし",
};

/** 軸の値を選んでボタンを作り、選択肢や軸を足したときの数を見る */
export default function VariantLab() {
  const [picked, setPicked] = useState(INITIAL);
  const [danger, setDanger] = useState(false);
  const [icon, setIcon] = useState(false);
  const axes = axesOf({ danger, icon });
  const all = combinations(axes);
  const words = axes.map(({ id }) => `${id}: ${picked[id]}`).join("、");

  return (
    <UxLab
      title="軸を切り替えて、ボタンを言葉で指定する"
      hint="3つの軸から1つずつ選ぶと、ボタンの見た目が決まります。選択肢や軸を足すと、下の数と一覧が変わります。"
      missions={[
        {
          text: "「SecondaryのLargeのDisabled」を、言葉だけを頼りに作る",
          met:
            picked.variant === "Secondary" &&
            picked.size === "Large" &&
            picked.state === "Disabled",
        },
        {
          text: "種類にDangerを足して、宣言が1つ増えると、組み合わせがいくつ増えるかを見る",
          met: danger,
        },
        {
          text: "アイコンの軸を足して、組み合わせが2倍になるのを見る",
          met: icon,
        },
      ]}
      note="Hoverは、カーソルを乗せなくても見比べられるように、見た目だけを再現しています。アイコンの「あり・なし」は、Figmaではバリアントの代わりにBoolean Propertyでも表せます。"
    >
      <div className="grid gap-4 @2xl:grid-cols-2">
        <div className="space-y-3">
          {axes.map(({ id, label, options }) => (
            <Choices
              key={id}
              label={label}
              showLabel
              items={options.map((option) => ({
                label: option,
                value: option,
              }))}
              value={picked[id]}
              onPick={(option) =>
                setPicked((prev) => ({ ...prev, [id]: option }))
              }
            />
          ))}
        </div>
        <div className="space-y-3">
          <div className="flex h-28 items-center justify-center rounded-lg border border-border bg-background">
            <SampleButton {...picked} />
          </div>
          <p role="status" className="text-sm leading-relaxed text-foreground">
            実装に渡す言葉:{" "}
            <code className="font-mono text-xs">Button（{words}）</code>
          </p>
          <CheckField
            label="種類にDangerを足す"
            checked={danger}
            onChange={(on) => {
              setDanger(on);
              if (!on && picked.variant === "Danger") {
                setPicked((prev) => ({ ...prev, variant: "Primary" }));
              }
            }}
          />
          <CheckField
            label="アイコンの軸を足す"
            checked={icon}
            onChange={(on) => {
              setIcon(on);
              setPicked((prev) => ({ ...prev, icon: "なし" }));
            }}
          />
        </div>
      </div>
      <Stats
        items={[
          {
            label: "軸を分けたとき、宣言する数",
            value: String(declared(axes)),
            sub: axes.map(({ options }) => options.length).join(" + "),
          },
          {
            label: "作れる組み合わせ",
            value: `${all.length}通り`,
            sub: axes.map(({ options }) => options.length).join(" × "),
          },
          {
            label: "1本の名前に詰めたとき、作る名前",
            value: `${all.length}個`,
            sub: "「PrimaryLargeHover」のように全部",
          },
        ]}
      />
      <div
        tabIndex={0}
        role="group"
        aria-label={`${all.length}通りの一覧`}
        className="h-52 overflow-y-auto rounded-lg border border-border bg-background p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <ul
          aria-hidden="true"
          className="flex flex-wrap items-center gap-x-4 gap-y-5"
        >
          {all.map((combination) => (
            <li key={Object.values(combination).join()}>
              <SampleButton {...combination} />
            </li>
          ))}
        </ul>
      </div>
    </UxLab>
  );
}
