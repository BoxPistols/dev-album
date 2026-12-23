import RustPage from "@/features/rust/ui/RustPage";

export default function Page() {
  return (
    <RustPage
      path="/rust/web/page"
      title="画面を作る"
      lead=""
      goal={{
        before: "集計の関数を、JavaScriptから呼べる",
        after: "ファイルを選ぶと、結果が画面に出る",
      }}
    >
      {null}
    </RustPage>
  );
}
