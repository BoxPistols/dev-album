import RustPage from "@/features/rust/ui/RustPage";

export default function Result() {
  return (
    <RustPage
      path="/rust/errors/result"
      title="失敗の理由を伝える"
      lead=""
      goal={{
        before: "列の順番が決まった明細だけを読む",
        after: "列の順番が違う明細も読む。列が足りなければ、その名前を伝える",
      }}
    >
      {null}
    </RustPage>
  );
}
