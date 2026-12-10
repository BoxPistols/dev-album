import type { ComponentProps } from "react";
import type Original from "@/components/WhyNowBox";

export default function WhyNowBox({
  title = "なぜ今、これを学ぶのか？",
  children,
  tags,
}: ComponentProps<typeof Original>) {
  return (
    <blockquote>
      <p>
        <strong>{title}</strong>
      </p>
      {children}
      {tags && tags.length > 0 && <p>キーワード: {tags.join("、")}</p>}
    </blockquote>
  );
}
