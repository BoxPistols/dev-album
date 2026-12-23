import RustPage from "@/features/rust/ui/RustPage";

export default function Struct() {
  return (
    <RustPage
      path="/rust/model/struct"
      title="明細の型を作る"
      lead=""
      goal={{
        before: "明細のファイルを、文字の列に分ける",
        after: "1行を、月・店名・金額を持つ型にして、合計を出す",
      }}
    >
      {null}
    </RustPage>
  );
}
