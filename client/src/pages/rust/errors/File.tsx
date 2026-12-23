import RustPage from "@/features/rust/ui/RustPage";

export default function File() {
  return (
    <RustPage
      path="/rust/errors/file"
      title="自分の明細を読む"
      lead=""
      goal={{
        before: "プログラムに埋め込んだサンプルを読む",
        after: "自分の明細のファイルを読む。Shift_JISでも文字化けしない",
      }}
    >
      {null}
    </RustPage>
  );
}
