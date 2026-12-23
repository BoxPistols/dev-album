import type { ComponentProps } from "react";
import type Original from "@/features/rust/ui/FinishedApp";

// 書き出しでは画面を触れないので、画面へのリンクと、何が出る画面かを残す
export default function FinishedApp({
  title,
  hint,
}: ComponentProps<typeof Original>) {
  return (
    <>
      <p>
        <a href="/apps/meisai/index.html">{title}</a>
      </p>
      <p>
        集計した件数、読めずに飛ばした行、毎月続いている支払いとその1年分の額、値上げ、月ごとの合計、使った額が多い店が出る画面です。
        {hint}
      </p>
    </>
  );
}
