import type { ComponentProps } from "react";
import type Original from "@/features/threejs/ThreePreview";
import InteractiveNote from "../../../InteractiveNote";

// childrenは3Dのシーンで、WebGLが無いと描けない。位置と説明だけを残す
export default function ThreePreview({ caption }: ComponentProps<typeof Original>) {
  return <InteractiveNote kind="3Dのプレビュー" label={caption} />;
}
