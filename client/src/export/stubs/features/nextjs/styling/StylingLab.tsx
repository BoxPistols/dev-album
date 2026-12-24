import { METHODS, PLACES, resultOf, STYLE_MISSIONS, usesRegistry } from "@/features/nextjs/styling/methods";
import { Tasks } from "@/export/stub-parts";

const ROWS = METHODS.flatMap((method) =>
  PLACES.flatMap((place) =>
    (usesRegistry(method.value) ? [false, true] : [false]).map((registry) => ({
      name: `${method.label} / ${place.label}${usesRegistry(method.value) ? ` / レジストリ${registry ? "あり" : "なし"}` : ""}`,
      result: resultOf({ method: method.value, place: place.value, registry }),
    })),
  ),
);

// 組み合わせを選ぶ操作は書き出せないので、すべての組み合わせの結果を表にして残す
export default function StylingLab() {
  return (
    <section>
      <p>
        <strong>どの書き方なら、最初の画面から色が付くか（Next.js 16.5.3の本番ビルドでの記録）</strong>
      </p>
      <Tasks missions={STYLE_MISSIONS} />
      <table>
        <thead>
          <tr>
            <th>書き方</th>
            <th>JavaScriptが動く前</th>
            <th>動いたあと</th>
            <th>増えるJavaScript（gzip）</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(({ name, result: { error, first, after, kb } }) => (
            <tr key={name}>
              <td>{name}</td>
              <td>{error ? "エラー" : first ? "色が付く" : "色が付かない"}</td>
              <td>{error ? "エラー" : after ? "色が付く" : "色が付かない"}</td>
              <td>{error ? "なし" : `${kb}KB`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
