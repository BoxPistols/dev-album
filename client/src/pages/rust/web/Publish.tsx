import RustPage from "@/features/rust/ui/RustPage";

export default function Publish() {
  return (
    <RustPage
      path="/rust/web/publish"
      title="公開する"
      lead=""
      goal={{
        before: "自分のPCの中で、画面を開く",
        after: "自分のURLで公開し、スマホからも使う",
      }}
    >
      {null}
    </RustPage>
  );
}
