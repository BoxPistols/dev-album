import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  FileUp,
  FlaskConical,
  Lock,
  Repeat,
  Store,
  type LucideIcon,
} from "lucide-react";
import {
  SAMPLE_CSV,
  analyze,
  decodeCsv,
  type MeisaiResult,
  type MeisaiTotal,
} from "./meisai";

const SAMPLE_NAME = "サンプルの明細";
const MAX_BYTES = 5 * 1024 * 1024;
const SHOP_LIMIT = 5;

const yen = (value: number) => `${value.toLocaleString("ja-JP")}円`;

function Panel({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h3 className="flex items-center gap-2 mb-3 text-sm font-bold text-foreground">
        <Icon size={16} aria-hidden="true" className="text-primary" />
        {title}
      </h3>
      {children}
    </section>
  );
}

function Bars({ items }: { items: MeisaiTotal[] }) {
  const max = Math.max(1, ...items.map((item) => item.yen));
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.name}>
          <div className="flex justify-between gap-3 text-sm">
            <span className="min-w-0 break-words text-foreground">
              {item.name}
            </span>
            <span className="shrink-0 tabular-nums text-foreground">
              {yen(item.yen)}
            </span>
          </div>
          <div aria-hidden="true" className="mt-1 h-2 rounded-full bg-muted">
            <div
              className="h-2 rounded-full bg-primary"
              style={{ width: `${Math.max(0, (item.yen / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Rust（WebAssembly）で動く明細アプリ。明細はブラウザの外に出さない */
export default function MeisaiApp() {
  const [name, setName] = useState(SAMPLE_NAME);
  const [result, setResult] = useState<MeisaiResult | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  // 続けて選んだとき、先に選んだ明細の結果で上書きしない
  const latest = useRef(0);

  const show = async (label: string, read: () => Promise<string>) => {
    const id = ++latest.current;
    let next: MeisaiResult;
    try {
      next = await analyze(await read());
    } catch {
      next = {
        ok: false,
        message: "読み込めませんでした。もう一度選んでください",
      };
    }
    if (id !== latest.current) return;
    setName(label);
    setResult(next);
  };

  useEffect(() => {
    void show(SAMPLE_NAME, async () => SAMPLE_CSV);
    return () => {
      latest.current++;
    };
  }, []);

  const pick = (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_BYTES) {
      latest.current++;
      setName(file.name);
      setResult({ ok: false, message: "5MBまでのCSVを選んでください" });
      return;
    }
    void show(file.name, async () => decodeCsv(await file.arrayBuffer()));
  };

  const yearly = result?.ok
    ? result.recurring.reduce((sum, item) => sum + item.yen * 12, 0)
    : 0;

  return (
    <div className="rounded-2xl border border-border bg-muted p-4 md:p-6 space-y-4 text-left">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-2 min-h-11 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <FileUp size={16} aria-hidden="true" />
          CSVを選ぶ
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          aria-label="明細のCSV"
          className="hidden"
          onChange={(event) => {
            pick(event.target.files?.[0]);
            // 同じファイルを選び直しても反応するようにする
            event.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => void show(SAMPLE_NAME, async () => SAMPLE_CSV)}
          className="inline-flex items-center gap-2 min-h-11 px-4 rounded-lg border border-border bg-card text-foreground text-sm font-medium hover:bg-background transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <FlaskConical size={16} aria-hidden="true" />
          サンプルに戻す
        </button>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock size={14} aria-hidden="true" />
          明細は送信も保存もしません
        </p>
      </div>

      <p role="status" className="text-sm text-foreground">
        {result === null
          ? "読み込んでいます"
          : result.ok
            ? `${name}: ${result.count}件を集計しました`
            : `${name}: ${result.message}`}
      </p>

      {result?.ok && (
        <>
          {result.skipped.length > 0 && (
            <p className="flex items-start gap-1.5 text-sm text-foreground">
              <AlertTriangle
                size={16}
                aria-hidden="true"
                className="mt-0.5 shrink-0"
              />
              {result.skipped.length}行は日付・店名・金額を読めず、集計から外しました（
              {result.skipped.slice(0, 5).join("、")}行目
              {result.skipped.length > 5 ? "など" : ""}）
            </p>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Panel icon={Repeat} title="毎月続いている支払い">
              {result.recurring.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  同じ店・同じ金額が3か月続く支払いはありません
                </p>
              ) : (
                <>
                  <p className="mb-3 text-sm text-muted-foreground">
                    1年続けると
                    <strong className="block text-2xl tabular-nums text-foreground">
                      {yen(yearly)}
                    </strong>
                  </p>
                  <ul className="divide-y divide-border">
                    {result.recurring.map((item) => (
                      <li
                        key={`${item.shop}-${item.yen}`}
                        className="flex justify-between gap-3 py-2 text-sm text-foreground"
                      >
                        <span className="min-w-0 break-words">
                          {item.shop}
                          <span className="block text-xs text-muted-foreground">
                            {item.months}か月連続
                          </span>
                        </span>
                        <span className="shrink-0 tabular-nums">
                          月{yen(item.yen)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Panel>
            <Panel icon={CalendarDays} title="月ごとの合計">
              <Bars items={result.months} />
            </Panel>
            <Panel icon={Store} title="使った額が多い店">
              <Bars items={result.shops.slice(0, SHOP_LIMIT)} />
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
