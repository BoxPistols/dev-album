import { COMMON_PATHS, WAYS } from "@/features/go/discover/trace";

// 図はサイトの種類を選んで見るものなので、書き出しでは、探す順番を並べる
export default function DiscoverLab() {
  return (
    <>
      <p>次の順に探し、見つかったところで止まります。</p>
      <ol>
        {WAYS.map((way) => (
          <li key={way}>{way}</li>
        ))}
      </ol>
      <p>
        よく使われる場所は、
        {COMMON_PATHS.map((path, i) => (
          <span key={path}>
            {i > 0 && "、"}
            <code>{path}</code>
          </span>
        ))}
        です。
      </p>
    </>
  );
}
