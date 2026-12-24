import { useId } from "react";

/** 行番号の付いた、数十行までのコードの入力欄。指摘のある行は、番号に印を付ける */
export default function CodeArea({
  label,
  value,
  onChange,
  marked,
  heightClass,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** 印を付ける行（1始まり） */
  marked: number[];
  heightClass: string;
}) {
  const id = useId();
  const count = value.split("\n").length;
  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-1 block text-sm font-bold text-foreground"
      >
        {label}
      </label>
      <div
        className={`flex items-start overflow-y-auto rounded-xl border border-border bg-card has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary ${heightClass}`}
      >
        <ol
          aria-hidden="true"
          className="w-9 shrink-0 py-2 text-right font-mono text-xs leading-5 text-muted-foreground"
        >
          {Array.from({ length: count }, (_, i) => (
            <li
              key={i}
              className={`pr-2 ${
                marked.includes(i + 1)
                  ? "bg-muted font-bold text-red-700 underline dark:text-red-300"
                  : ""
              }`}
            >
              {i + 1}
            </li>
          ))}
        </ol>
        <textarea
          id={id}
          value={value}
          rows={count + 1}
          wrap="off"
          onChange={(event) => onChange(event.target.value)}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          className="block min-h-full min-w-0 flex-1 resize-none overflow-x-auto overflow-y-hidden bg-transparent py-2 pr-2 pl-2 font-mono text-xs leading-5 text-foreground focus:outline-none"
        />
      </div>
    </div>
  );
}
