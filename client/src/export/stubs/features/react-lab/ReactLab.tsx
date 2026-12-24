import type { ComponentProps } from "react";
import SampleDoc from "@/export/SampleDoc";
import type Original from "@/features/react-lab/ReactLab";

export default function ReactLab({ sample }: ComponentProps<typeof Original>) {
  return <SampleDoc sample={sample} />;
}
