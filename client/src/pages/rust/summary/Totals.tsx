import RustPage from "@/features/rust/ui/RustPage";

export default function Totals() {
  return (
    <RustPage
      path="/rust/summary/totals"
      title="月と店で合計する"
      lead=""
      goal={{
        before: "自分の明細を読み、1件ずつ表示する",
        after: "月ごと・店ごとの合計を、見やすい順に出す",
      }}
    >
      {null}
    </RustPage>
  );
}
