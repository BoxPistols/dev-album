import { RULES } from "@/features/rust/raises/change";
import InteractiveNote from "../../../../InteractiveNote";

// 月や金額を変える部品なので、書き出しでは、値上げとみなす決まりを並べる
export default function RaiseLab() {
  return (
    <section>
      <ol>
        {RULES.map(({ text }) => (
          <li key={text}>{text}</li>
        ))}
      </ol>
      <InteractiveNote kind="操作できる図" label="どう変わったら、値上げか" />
    </section>
  );
}
