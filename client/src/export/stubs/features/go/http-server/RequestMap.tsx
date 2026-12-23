import { EXCHANGES } from "@/features/go/http-server/requests";

// 図は操作を選んで見るものなので、書き出しでは、操作ごとのやり取りを表にする
export default function RequestMap() {
  return (
    <table>
      <thead>
        <tr>
          <th>画面での操作</th>
          <th>送るもの</th>
          <th>Goの側で動くこと</th>
          <th>返すもの</th>
        </tr>
      </thead>
      <tbody>
        {EXCHANGES.map(({ label, method, path, work, status, reply }) => (
          <tr key={label}>
            <td>{label}</td>
            <td>
              <code>
                {method} {path}
              </code>
            </td>
            <td>{work}</td>
            <td>
              {status} {reply}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
