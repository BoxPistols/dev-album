import RustPage from "@/features/rust/ui/RustPage";

export default function Recurring() {
  return (
    <RustPage
      path="/rust/summary/recurring"
      title="毎月続いている支払いを見つける"
      lead=""
      goal={{
        before: "月ごと・店ごとの合計を出す",
        after: "毎月続いている支払いを見つける",
      }}
    >
      {null}
    </RustPage>
  );
}
