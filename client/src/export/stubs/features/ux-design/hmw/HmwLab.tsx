import { CHALLENGES, WIDTHS } from "@/features/ux-design/hmw/questions";
import InteractiveNote from "../../../../InteractiveNote";

// つまみは動かないので、課題ごとに、幅の違う3つの問いと案の例を残す
export default function HmwLab() {
  return (
    <section>
      <InteractiveNote
        kind="操作できる見本"
        label="問いの幅を動かして、案の出方を比べる"
      />
      <p>問いの幅と、そこから出る案の作例:</p>
      <ul>
        {CHALLENGES.flatMap(({ problem, questions }) =>
          questions.map(({ text, ideas }, i) => (
            <li key={text}>
              課題「{problem}」の{WIDTHS[i]}問い「{text}」:{" "}
              {ideas
                .map(
                  (idea) =>
                    `${idea.text}（元の課題${idea.helps ? "に効く" : "から離れている"}）`,
                )
                .join("、")}
            </li>
          )),
        )}
      </ul>
    </section>
  );
}
