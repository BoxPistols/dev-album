import RustPage from "@/features/rust/ui/RustPage";

export default function Borrow() {
  return (
    <RustPage
      path="/rust/ownership/borrow"
      title="借用の決まり"
      lead=""
      goal={{
        before: "値を貸す書き方が分かる",
        after: "読むだけの貸し方と、書き換える貸し方を使い分ける",
      }}
    >
      {null}
    </RustPage>
  );
}
