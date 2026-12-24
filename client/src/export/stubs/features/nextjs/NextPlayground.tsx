import type { ComponentProps } from "react";
import SampleDoc from "@/export/SampleDoc";
import type Original from "@/features/nextjs/NextPlayground";

export default function NextPlayground({ sample }: ComponentProps<typeof Original>) {
  return <SampleDoc sample={sample} />;
}
