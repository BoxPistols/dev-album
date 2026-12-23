import { useState, type ReactNode } from "react";
import { Check, CircleMinus, Minus, X } from "lucide-react";
import { LOADING, useReport } from "../core/meisai";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import Verdict from "@/features/course/ui/Verdict";
import {
  MARKET,
  MONTHS,
  PAYMENTS,
  judge,
  paidMonths,
  toCsv,
  toggle,
  type Judgement,
} from "./grid";

const EXAMPLES = [
  { label: "毎月続く", value: "oooooo ------" },
  { label: "9月だけ空く", value: "ooo-oo ------" },
  { label: "9月でやめた", value: "oooo-- ------" },
  { label: "11月がまだ", value: "ooooo- ------" },
  { label: "9月に値上げ", value: "ooo--- ---ooo" },
];

const CELL =
  "flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg border text-xs";

interface Rule {
  ok: boolean;
  name: string;
  seen: string;
}

/** 決まりに合うかどうかを、実際の月と並べる */
function Rules({ rules }: { rules: Rule[] }) {
  return (
    <ul className="mt-1.5 space-y-1 text-sm text-muted-foreground">
      {rules.map(({ ok, name, seen }) => {
        const Icon = ok ? Check : X;
        return (
          <li key={name} className="flex items-start gap-1.5">
            <Icon
              size={16}
              role="img"
              aria-label={ok ? "合う" : "合わない"}
              className="mt-0.5 shrink-0 text-foreground"
            />
            <span className="w-32 shrink-0">{name}</span>
            <span className="min-w-0 text-foreground">{seen}</span>
          </li>
        );
      })}
    </ul>
  );
}

const rulesOf = ({ last, run, long, ongoing }: Judgement): Rule[] => {
  const to = MONTHS[last];
  const from = MONTHS[last - run + 1];
  return [
    {
      ok: long,
      name: "3か月以上続く",
      seen: `${run > 1 ? `${from}月から` : ""}${to}月の${run}か月`,
    },
    { ok: ongoing, name: "いまも続いている", seen: `最後は${to}月` },
  ];
};

/** 支払い1つ分。月のマスと、判定を並べる */
function Payment({
  shop,
  price,
  children,
  result,
}: {
  shop: string;
  price: string;
  children: ReactNode;
  result: ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-3 lg:grid-cols-2 lg:gap-5">
      <div className="space-y-2">
        <p className="flex gap-2 text-sm font-bold text-foreground">
          <span>{shop}</span>
          <span>{price}</span>
        </p>
        {children}
      </div>
      <div role="status" className="min-h-19">
        {result}
      </div>
    </div>
  );
}

/** 払った月を切り替え、毎月の支払いとして数えるかを、実物のRustで確かめる */
export default function MonthGrid() {
  const [paid, setPaid] = useState(EXAMPLES[0].value);
  const result = useReport(toCsv(paid));

  const answer = (shop: string, yen?: number) => {
    if (!result)
      return <p className="text-sm text-muted-foreground">{LOADING}</p>;
    if (!result.ok) return <Verdict ok={false}>{result.message}</Verdict>;
    const found = result.report.recurring.find(
      (item) => item.shop === shop && (yen === undefined || item.yen === yen),
    );
    return found ? (
      <Verdict ok>毎月の支払い（{found.months}か月）</Verdict>
    ) : (
      <p className="flex items-start gap-1.5 text-sm font-bold text-muted-foreground">
        <CircleMinus size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
        毎月の支払いではない
      </p>
    );
  };

  return (
    <LabFrame
      title="どの月に払っていれば、毎月の支払いか"
      hint="月を押すと、払った・払っていないが切り替わります。判定は、明細アプリのRustのコードが出します。"
    >
      <Choices items={EXAMPLES} value={paid} onPick={setPaid} />
      <div className="space-y-2">
        {PAYMENTS.map(({ shop, yen }, at) => {
          const months = paidMonths(paid, at);
          const judgement = judge(months);
          return (
            <Payment
              key={yen}
              shop={shop}
              price={`${yen}円`}
              result={
                <>
                  {answer(shop, yen)}
                  {judgement ? (
                    <Rules rules={rulesOf(judgement)} />
                  ) : (
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      この金額では払っていない
                    </p>
                  )}
                </>
              }
            >
              <div
                role="group"
                aria-label={`${shop}に${yen}円を払った月`}
                className="grid grid-cols-6 gap-1"
              >
                {MONTHS.map((month, i) => {
                  const counted =
                    judgement !== null &&
                    i <= judgement.last &&
                    i > judgement.last - judgement.run;
                  const Icon = months[i] ? Check : Minus;
                  return (
                    <button
                      key={month}
                      type="button"
                      aria-pressed={months[i]}
                      onClick={() => setPaid(toggle(paid, at, i))}
                      className={`${CELL} transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                        counted
                          ? "border-primary bg-primary/10 font-bold text-foreground"
                          : months[i]
                            ? "border-border bg-background text-foreground"
                            : "border-dashed border-muted-foreground/50 text-muted-foreground"
                      }`}
                    >
                      {month}月
                      <Icon size={16} aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </Payment>
          );
        })}
        <Payment
          shop={MARKET.shop}
          price="毎月違う金額"
          result={
            <>
              {answer(MARKET.shop)}
              <Rules
                rules={[
                  {
                    ok: false,
                    name: "同じ金額",
                    seen: "1か月ごとに別の支払い",
                  },
                ]}
              />
            </>
          }
        >
          <ol
            aria-label={`${MARKET.shop}に払った金額`}
            className="grid grid-cols-6 gap-1"
          >
            {MONTHS.map((month, i) => (
              <li
                key={month}
                className={`${CELL} border-border bg-background text-foreground`}
              >
                <span>{month}月</span>
                <span className="tabular-nums">{MARKET.yens[i]}</span>
              </li>
            ))}
          </ol>
        </Payment>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        色の付いたマスが、続いていると数えた月です。スーパーみどりの支払いが11月にもあるので、この明細の最後の月は11月です。
      </p>
    </LabFrame>
  );
}
