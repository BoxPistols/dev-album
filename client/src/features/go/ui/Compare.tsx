import PairTable from "@/features/course/ui/PairTable";

/** TypeScriptでの書き方と、Goでの書き方を並べる */
export default function Compare({
  pairs,
}: {
  pairs: readonly { ts: string; go: string }[];
}) {
  return (
    <PairTable
      heads={["TypeScript", "Go"]}
      pairs={pairs.map(({ ts, go }) => [ts, go])}
    />
  );
}
