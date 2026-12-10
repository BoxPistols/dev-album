import type { ComponentProps } from "react";
import type Original from "@/components/InfoBox";

type InfoBoxType = NonNullable<ComponentProps<typeof Original>["type"]>;

// 画面ではアイコンと色で伝えている種類を、言葉にして残す
const LABELS: Record<InfoBoxType, string> = {
  info: "情報",
  warning: "注意",
  success: "成功",
  error: "エラー",
};

export default function InfoBox({ type = "info", title, children }: ComponentProps<typeof Original>) {
  return (
    <blockquote>
      <p>
        <strong>
          {LABELS[type]}
          {title ? `: ${title}` : ""}
        </strong>
      </p>
      {children}
    </blockquote>
  );
}
