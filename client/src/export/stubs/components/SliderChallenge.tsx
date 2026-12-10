import type { ComponentProps } from "react";
import type Original from "@/components/SliderChallenge";
import InteractiveNote from "../../InteractiveNote";

export type { SliderConfig } from "@/components/SliderChallenge";

// スライダーは動かせないので、初期値のときの結果を1つだけ描く
export default function SliderChallenge({
  title,
  description,
  sliders,
  render,
  explanation,
}: ComponentProps<typeof Original>) {
  const values = Object.fromEntries(sliders.map((slider) => [slider.id, slider.defaultValue]));
  return (
    <section>
      <p>
        <strong>スライダーの演習: {title}</strong>
      </p>
      <p>{description}</p>
      <ul>
        {sliders.map((slider) => (
          <li key={slider.id}>
            {slider.label}: {slider.min}〜{slider.max}
            {slider.unit ?? ""}（初期値{slider.defaultValue}
            {slider.unit ?? ""}）
          </li>
        ))}
      </ul>
      <p>初期値のときの結果:</p>
      <div>{render(values)}</div>
      {explanation && <p>{explanation}</p>}
      <InteractiveNote kind="スライダーで値を変えられる演習" />
    </section>
  );
}
