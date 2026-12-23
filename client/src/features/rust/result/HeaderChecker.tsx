import { useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  CircleSlash,
  JapaneseYen,
  Minus,
  Store,
  type LucideIcon,
} from "lucide-react";
import { LOADING, LOAD_FAILED, useMeisai } from "../core/meisai";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import TextField from "@/features/course/ui/TextField";
import Verdict from "@/features/course/ui/Verdict";
import { ROLES, checkHeader, splitHeader, type RoleKey } from "./header";

const EXAMPLES = [
  { label: "別のカード", value: "ご利用者,ご利用日,ご利用先,ご利用金額(円)" },
  { label: "講座のサンプル", value: "日付,店名,金額" },
  {
    label: "似た名前が2つ",
    value: "種別,ご利用年月日,ご利用場所,ご利用内容,ご利用金額,備考",
  },
  { label: "金額の列が無い", value: "利用日,利用店名,支払総額" },
  { label: "見出しでない行", value: "会員番号,1234-5678" },
];

/** カードに並べる列の数。明細を丸ごと貼っても、長くなりすぎないようにする */
const SHOWN = 24;

const ICONS: Record<RoleKey, LucideIcon> = {
  date: CalendarDays,
  shop: Store,
  yen: JapaneseYen,
};

/** 見出しの文字。探している名前と合った部分に下線を引く */
function Cell({ text, part = "" }: { text: string; part?: string }) {
  const at = part ? text.indexOf(part) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <span className="underline decoration-primary decoration-2 underline-offset-4">
        {part}
      </span>
      {text.slice(at + part.length)}
    </>
  );
}

/** 見出しの1行から、日付・店名・金額に使う列が決まる様子を見る */
export default function HeaderChecker() {
  const [header, setHeader] = useState(EXAMPLES[0].value);
  const state = useMeisai();
  const check = useMemo(
    () => (state === "ready" ? checkHeader(header) : null),
    [state, header],
  );
  const cells = splitHeader(header);
  const found = check?.found ?? {};
  const roles = ROLES.map((role, i) => {
    const index = found[role.key];
    return {
      ...role,
      icon: ICONS[role.key],
      index,
      /** 見出しと合った名前 */
      part:
        index === undefined
          ? undefined
          : role.names.find((name) => cells[index].includes(name)),
      /** 前の列が見つからないと、ここまで来ない */
      reached: ROLES.slice(0, i).every(({ key }) => found[key] !== undefined),
    };
  });

  return (
    <LabFrame
      title="見出しから、3つの列を探す"
      hint="例を選ぶか、見出しを書き換えると、日付・店名・金額に使う列が変わります。自分の明細の見出しを貼っても試せます。"
    >
      <Choices items={EXAMPLES} value={header} onPick={setHeader} />
      <TextField label="見出しの行" value={header} onChange={setHeader} mono />

      <ol
        aria-label="見出しの列"
        className="grid grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))] gap-2"
      >
        {cells.slice(0, SHOWN).map((cell, i) => {
          const uses = roles.filter(({ index }) => index === i);
          const used = uses.length > 0;
          return (
            <li
              key={i}
              className={`min-w-0 rounded-lg border bg-card p-3 ${used ? "border-primary" : "border-dashed border-muted-foreground/50"}`}
            >
              <span className="block font-mono text-xs text-muted-foreground">
                {i}
              </span>
              <span
                className={`mt-1 block min-h-6 break-words text-sm ${used ? "font-bold text-foreground" : "text-muted-foreground"}`}
              >
                <Cell text={cell} part={uses[0]?.part} />
              </span>
              <span className="mt-1 flex min-h-4 flex-wrap items-center gap-1 text-xs text-muted-foreground">
                {uses.map(({ key, icon: Icon }) => (
                  <Icon
                    key={key}
                    size={14}
                    aria-hidden="true"
                    className="shrink-0 text-primary"
                  />
                ))}
                {used && `${uses.map(({ label }) => label).join("・")}に使う`}
                {check && !used && (
                  <>
                    <Minus size={14} aria-hidden="true" className="shrink-0" />
                    使わない
                  </>
                )}
              </span>
            </li>
          );
        })}
      </ol>

      {cells.length > SHOWN && (
        <p className="text-xs text-muted-foreground">
          先頭の{SHOWN}列を表示しています（全部で{cells.length}列）。
        </p>
      )}

      <ol aria-label="列を探す順番" className="space-y-2">
        {roles.map(
          ({ key, label, icon: Icon, names, index, part, reached }) => (
            <li
              key={key}
              className="grid grid-cols-[1fr_auto] items-center gap-2 rounded-lg border border-border bg-card p-3 text-sm text-foreground lg:grid-cols-[5rem_1fr_9rem]"
            >
              <span className="flex items-center gap-1.5 font-bold">
                <Icon size={16} aria-hidden="true" className="text-primary" />
                {label}
              </span>
              <ul
                aria-label={`${label}の列とみなす名前`}
                className="order-last col-span-2 flex flex-wrap gap-1 lg:order-none lg:col-span-1"
              >
                {names.map((name) => (
                  <li
                    key={name}
                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-xs ${
                      name === part
                        ? "border-primary font-bold text-foreground"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {name === part && (
                      <Check
                        size={12}
                        aria-hidden="true"
                        className="text-primary"
                      />
                    )}
                    {name}
                  </li>
                ))}
              </ul>
              <span className="flex items-center gap-1 text-xs lg:justify-end">
                {state === "loading" && LOADING}
                {check && index !== undefined && (
                  <>
                    <Check
                      size={14}
                      aria-hidden="true"
                      className="text-primary"
                    />
                    番号{index}の列
                  </>
                )}
                {check && index === undefined && (
                  <>
                    <CircleSlash size={14} aria-hidden="true" />
                    {reached ? "見つからない" : "ここまで来ない"}
                  </>
                )}
              </span>
            </li>
          ),
        )}
      </ol>

      <div role="status" className="min-h-12 space-y-1">
        {state === "failed" && <Verdict ok={false}>{LOAD_FAILED}</Verdict>}
        {check?.error && (
          <>
            <Verdict ok={false}>{check.error}</Verdict>
            <p className="text-xs text-muted-foreground">
              Rustが返した理由です。
            </p>
          </>
        )}
        {check && !check.error && (
          <>
            <Verdict ok>3つの列が見つかった</Verdict>
            <code className="block break-words text-xs text-muted-foreground">
              {`Columns { ${roles.map(({ key, index }) => `${key}: ${index}`).join(", ")} }`}
            </code>
          </>
        )}
      </div>
    </LabFrame>
  );
}
