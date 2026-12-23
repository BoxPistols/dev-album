import type { ComponentProps } from "react";
import type Original from "@/features/course/ui/PairTable";

// 画面では、幅に合わせて並べ方を変える部品なので、書き出しでは表にする
export default function PairTable({
  heads,
  pairs,
}: ComponentProps<typeof Original>) {
  return (
    <table>
      <thead>
        <tr>
          {heads.map((head) => (
            <th key={head}>{head}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {pairs.map((pair) => (
          <tr key={pair[1]}>
            {pair.map((code, side) => (
              <td key={side}>
                <pre>
                  <code>{code}</code>
                </pre>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
