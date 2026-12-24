import { useId, useState } from "react";
import { fromHsl, parseHex, rgbOf, toHex, toHsl } from "../core/color";
import RangeField from "./RangeField";

/**
 * 1色を決める欄。色見本・16進の文字・明るさのつまみが、同じ1色を指す。
 * 色相と鮮やかさは手元に覚えておく。明るさを0や100にしても、戻したときに元の色味になる
 */
export default function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  /** #RRGGBB */
  value: string;
  onChange: (hex: string) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [tint, setTint] = useState(() => toHsl(rgbOf(value)));
  // 例を選ぶなど、この欄の外で色が変わったときは、色味を読み直す
  const hsl = toHex(fromHsl(tint)) === value ? tint : toHsl(rgbOf(value));
  const invalid = draft !== null && parseHex(draft) === null;

  const pick = (text: string) => {
    const rgb = parseHex(text);
    if (!rgb) return;
    setTint(toHsl(rgb));
    onChange(toHex(rgb));
  };

  return (
    <fieldset className="min-w-0 rounded-lg border border-border bg-card p-3">
      <legend className="px-1 text-sm font-bold text-foreground">
        {label}
      </legend>
      <div className="flex items-center gap-3">
        <input
          type="color"
          aria-label={`${label}を選ぶ`}
          value={value.toLowerCase()}
          onChange={(event) => {
            setDraft(null);
            pick(event.target.value);
          }}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-border bg-background p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
        <input
          aria-label={`${label}の16進の値`}
          aria-invalid={invalid}
          aria-describedby={`${id}-help`}
          value={draft ?? value}
          spellCheck={false}
          autoComplete="off"
          onChange={(event) => {
            setDraft(event.target.value);
            pick(event.target.value);
          }}
          onBlur={() => setDraft(null)}
          className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 font-mono text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
      </div>
      <p
        id={`${id}-help`}
        className="mb-2 mt-1 min-h-4 text-xs text-muted-foreground"
      >
        {invalid && "#と、0〜9・A〜Fの6文字で書きます。例: #2563EB"}
      </p>
      <RangeField
        label="明るさ"
        value={Math.round(hsl.l)}
        min={0}
        max={100}
        format={(v) => `${v}%`}
        onChange={(l) => {
          const next = { ...hsl, l };
          setDraft(null);
          setTint(next);
          onChange(toHex(fromHsl(next)));
        }}
      />
    </fieldset>
  );
}
