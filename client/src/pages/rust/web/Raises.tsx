import RustPage from "@/features/rust/ui/RustPage";

export default function Raises() {
  return (
    <RustPage
      path="/rust/web/raises"
      title="値上げを見つける"
      lead=""
      goal={{
        before: "公開したアプリで、毎月の支払いと合計を見る",
        after: "値上げした支払いも分かる。アプリが完成する",
      }}
    >
      {null}
    </RustPage>
  );
}
