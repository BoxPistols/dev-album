import RustPage from "@/features/rust/ui/RustPage";

export default function Tests() {
  return (
    <RustPage
      path="/rust/summary/tests"
      title="テストで見落としを直す"
      lead=""
      goal={{
        before: "毎月続いている支払いを見つける",
        after:
          "年をまたいで続く支払いも見つける。直したことを、いつでも確かめられる",
      }}
    >
      {null}
    </RustPage>
  );
}
