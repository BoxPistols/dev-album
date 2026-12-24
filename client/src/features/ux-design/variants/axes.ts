export interface Axis {
  id: "variant" | "size" | "state" | "icon";
  label: string;
  options: readonly string[];
}

const VARIANT = ["Primary", "Secondary", "Ghost"] as const;
const SIZE = ["Small", "Medium", "Large"] as const;
const STATE = ["Default", "Hover", "Disabled"] as const;
const ICON = ["なし", "あり"] as const;

/** ボタンの軸。種類のDangerと、アイコンの軸は、読者が足す */
export function axesOf({
  danger,
  icon,
}: {
  danger: boolean;
  icon: boolean;
}): Axis[] {
  const axes: Axis[] = [
    {
      id: "variant",
      label: "種類（variant）",
      options: danger ? [...VARIANT, "Danger"] : VARIANT,
    },
    { id: "size", label: "大きさ（size）", options: SIZE },
    { id: "state", label: "状態（state）", options: STATE },
  ];
  if (icon) axes.push({ id: "icon", label: "アイコン（icon）", options: ICON });
  return axes;
}

export type Combination = Record<Axis["id"], string>;

/** 宣言する選択肢の数。軸ごとの数の足し算 */
export const declared = (axes: readonly Axis[]) =>
  axes.reduce((sum, { options }) => sum + options.length, 0);

/** 全部の組み合わせ。数は、軸ごとの数の掛け算になる */
export function combinations(axes: readonly Axis[]): Combination[] {
  return axes.reduce<Combination[]>(
    (all, { id, options }) =>
      all.flatMap((made) =>
        options.map((option) => ({ ...made, [id]: option })),
      ),
    [{ variant: "Primary", size: "Medium", state: "Default", icon: "なし" }],
  );
}
