import RustPage from "@/features/rust/ui/RustPage";

export default function Setup() {
  return (
    <RustPage
      path="/rust/model/setup"
      title="自分のPCで動かす"
      lead=""
      goal={{
        before: "図と演習を、ブラウザの中で動かした",
        after: "自分のPCでRustを動かし、支払いの1年分の額を計算する",
      }}
    >
      {null}
    </RustPage>
  );
}
