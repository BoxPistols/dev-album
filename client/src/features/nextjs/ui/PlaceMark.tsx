import { Layers, Monitor, Palette, Server, Settings2, type LucideIcon } from "lucide-react";
import { PLACE_LABEL } from "../core/log-text";
import type { FilePlace } from "../core/types";

const ICONS: Record<FilePlace, LucideIcon> = {
  server: Server,
  browser: Monitor,
  both: Layers,
  style: Palette,
  config: Settings2,
};

/** ファイルがどこで動くかの印。色ではなく、アイコンと文字で見分ける */
export default function PlaceMark({ place }: { place: FilePlace }) {
  const Icon = ICONS[place];
  const strong = place === "browser" || place === "both";
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-xs ${
        strong ? "border-foreground font-bold text-foreground" : "border-border text-muted-foreground"
      }`}
    >
      <Icon size={12} aria-hidden="true" />
      {PLACE_LABEL[place]}
    </span>
  );
}
