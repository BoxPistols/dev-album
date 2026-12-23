import { useMemo, useState } from "react";
import { ArrowDown, CircleSlash } from "lucide-react";
import { LOADING, LOAD_FAILED, useMeisai } from "../core/meisai";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import TextField from "@/features/course/ui/TextField";
import Verdict from "@/features/course/ui/Verdict";
import { EXAMPLES, FIELDS, checkRow } from "./check";

/** 1行の値を書き換え、read_rowがどの欄でNoneになるかを見る */
export default function RowChecker() {
  const [cells, setCells] = useState(EXAMPLES[0].value);
  const state = useMeisai();
  const check = useMemo(
    () => (state === "ready" ? checkRow(cells) : null),
    [state, cells],
  );
  // 最初にNoneになった欄。ここから先は調べない
  const stop = check && !check.ok ? check.values.indexOf(null) : FIELDS.length;

  return (
    <LabFrame
      title="どの欄でNoneになるかを試す"
      hint="例を選ぶか、欄を書き換えると、どの欄でNoneになり、その行が集計に入るかが分かります。"
    >
      <Choices items={EXAMPLES} value={cells} onPick={setCells} />

      <div className="space-y-1">
        <ol aria-label="read_rowが調べる順番" className="space-y-1">
          {FIELDS.map(({ field, label }, i) => {
            const value = check?.values[i];
            return (
              <li key={field} className="space-y-1">
                <div
                  className={`grid grid-cols-1 items-end gap-x-4 gap-y-2 rounded-lg border bg-card p-3 lg:grid-cols-2 ${
                    i === stop
                      ? "border-primary"
                      : i < stop
                        ? "border-border"
                        : "border-dashed border-muted-foreground/50"
                  }`}
                >
                  <TextField
                    label={`${i + 1}. ${label}`}
                    value={cells[field]}
                    onChange={(text) => setCells({ ...cells, [field]: text })}
                  />
                  <div className="flex min-h-11 min-w-0 flex-col justify-center gap-1 text-xs text-muted-foreground">
                    {check && i <= stop && (
                      <>
                        <Verdict ok={i < stop}>
                          <code className="text-xs sm:text-sm">
                            {i < stop ? `Some(${value})` : "None"}
                          </code>
                        </Verdict>
                        <p className="pl-5.5">
                          {i < stop
                            ? "中身を取り出して、次へ進む"
                            : "ここで終わり、Noneを返す"}
                        </p>
                      </>
                    )}
                    {i > stop && (
                      <p className="flex items-center gap-1.5 text-sm">
                        <CircleSlash
                          size={16}
                          aria-hidden="true"
                          className="shrink-0"
                        />
                        ここまで来ない
                      </p>
                    )}
                  </div>
                </div>
                <ArrowDown
                  size={16}
                  aria-hidden="true"
                  className={`mx-auto text-primary ${i < stop ? "" : "invisible"}`}
                />
              </li>
            );
          })}
        </ol>

        <div
          role="status"
          className="min-h-18 rounded-lg border border-border bg-card p-3 text-sm text-muted-foreground"
        >
          {state === "loading" && LOADING}
          {state === "failed" && <Verdict ok={false}>{LOAD_FAILED}</Verdict>}
          {check && (
            <>
              <Verdict ok={check.ok}>
                {check.ok
                  ? "3つともSomeなので、行もSome"
                  : `${FIELDS[stop].label}がNoneなので、行もNone`}
              </Verdict>
              <p className="mt-1 pl-5.5">
                {check.ok
                  ? "rowsに入れて、集計する"
                  : "行番号をskippedに入れて、次の行へ進む"}
              </p>
            </>
          )}
        </div>
      </div>
    </LabFrame>
  );
}
