import { CHOICE_ROW } from "@/features/course/ui/buttons";

/** 入り切りの1行 */
export default function CheckField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className={CHOICE_ROW}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 shrink-0 accent-primary"
      />
      {label}
    </label>
  );
}
