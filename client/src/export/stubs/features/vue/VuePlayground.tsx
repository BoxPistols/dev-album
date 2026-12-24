import type { ComponentProps } from "react";
import type Original from "@/features/vue/VuePlayground";
import InlineCode from "@/features/vue/ui/InlineCode";
import InteractiveNote from "../../../InteractiveNote";
import VueFiles from "../../../VueFiles";

// 書き出しでは動かないので、はじめのコードと、試すことの一覧を残す
export default function VuePlayground({
  sample,
}: ComponentProps<typeof Original>) {
  return (
    <section>
      <p>
        <strong>書き換えて試す: {sample.title}</strong>
      </p>
      <p>
        <InlineCode text={sample.lead} />
      </p>
      <VueFiles files={sample.files} />
      <p>試すこと:</p>
      <ul>
        {sample.missions.map(({ id, text }) => (
          <li key={id}>
            <InlineCode text={text} />
          </li>
        ))}
      </ul>
      {sample.note && (
        <p>
          <InlineCode text={sample.note} />
        </p>
      )}
      <InteractiveNote kind="書き換えると、結果が変わる枠" />
    </section>
  );
}
