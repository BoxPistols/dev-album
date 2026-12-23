import RustPage from "@/features/rust/ui/RustPage";

export default function Option() {
  return (
    <RustPage
      path="/rust/errors/option"
      title="読めない行で止まらない"
      lead=""
      goal={{
        before: "整った3件の明細を読む",
        after: "読めない行があっても止まらず、残りを集計して、行番号を伝える",
      }}
    >
      {null}
    </RustPage>
  );
}
