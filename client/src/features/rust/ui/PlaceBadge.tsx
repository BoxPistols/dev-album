import { PLACES, type Place } from "./places";

/** コードをどこで動かすかの印 */
export default function PlaceBadge({ place }: { place: Place }) {
  const { icon: Icon, label } = PLACES[place];
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground">
      <Icon size={13} aria-hidden="true" className="text-primary" />
      {label}
    </span>
  );
}
