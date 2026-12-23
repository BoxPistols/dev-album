import PairTable from "@/features/course/ui/PairTable";

/** TypeScriptでの書き方と、Rustでの書き方を並べる */
export default function Compare({
  pairs,
}: {
  pairs: readonly { ts: string; rust: string }[];
}) {
  return (
    <PairTable
      heads={["TypeScript", "Rust"]}
      pairs={pairs.map(({ ts, rust }) => [ts, rust])}
    />
  );
}
