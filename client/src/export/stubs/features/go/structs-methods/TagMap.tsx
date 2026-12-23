import { FIELDS } from "@/features/go/structs-methods/map";

// 図は項目を選んで見るものなので、書き出しでは、項目ごとのタグを並べる
export default function TagMap() {
  return (
    <ul>
      {FIELDS.map(({ label, type, text }) => (
        <li key={label}>
          {label}: <code>{type}</code>。{text}
        </li>
      ))}
    </ul>
  );
}
