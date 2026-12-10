import type { ComponentProps } from "react";
import type Original from "@/features/p5/SketchFrame";
import InteractiveNote from "../../../InteractiveNote";

export default function SketchFrame({ title }: ComponentProps<typeof Original>) {
  return <InteractiveNote kind="p5.jsのスケッチ" label={title} />;
}
