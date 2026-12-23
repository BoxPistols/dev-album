import RustPage from "@/features/rust/ui/RustPage";

export default function Wasm() {
  return (
    <RustPage
      path="/rust/web/wasm"
      title="ブラウザで動く形にする"
      lead=""
      goal={{
        before: "ターミナルで集計を見る",
        after: "同じ集計を、ブラウザのJavaScriptから呼べる",
      }}
    >
      {null}
    </RustPage>
  );
}
