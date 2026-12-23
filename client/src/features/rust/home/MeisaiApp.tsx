import { useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  FileUp,
  FlaskConical,
  Lock,
  Repeat,
  Store,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import sampleCsv from "@tutorials/rust/meisai/docs/sample.csv?raw";
import {
  decodeCsv,
  useReport,
  type Report,
  type Total,
} from "../core/meisai";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "../ui/buttons";

const SAMPLE = { name: "サンプルの明細", text: sampleCsv };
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
  children: ReactNode;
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

/** 名前と金額を並べる。棒の長さで、いちばん大きい額との差を見せる */
function Bars({ items }: { items: Total[] }) {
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

function RecurringPanel({ items }: { items: Report["recurring"] }) {
  const yearly = items.reduce((sum, item) => sum + item.yen * 12, 0);
  return (
    <Panel icon={Repeat} title="毎月続いている支払い">
      {items.length === 0 ? (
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
            {items.map((item) => (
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
                <span className="shrink-0 tabular-nums">月{yen(item.yen)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}

function RaisePanel({ items }: { items: Report["raises"] }) {
  return (
    <Panel icon={TrendingUp} title="値上げ">
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">見つかりませんでした</p>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li
              key={`${item.shop}-${item.since}-${item.after}`}
              className="flex justify-between gap-3 py-2 text-sm text-foreground"
            >
              <span className="min-w-0 break-words">
                {item.shop}
                <span className="block text-xs text-muted-foreground">
                  {item.since}から
                </span>
              </span>
              <span className="flex shrink-0 items-start gap-1 tabular-nums">
                {yen(item.before)}
                <ArrowRight size={14} aria-label="から" className="mt-0.5" />
                {yen(item.after)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/** Rust（WebAssembly）で動く明細アプリ。明細はブラウザの外に出さない */
export default function MeisaiApp() {
  const [source, setSource] = useState(SAMPLE);
  const [tooLarge, setTooLarge] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  // 続けて選んだとき、先に選んだ明細で上書きしない
  const latest = useRef(0);
  const result = useReport(source.text);

  const pick = async (file: File) => {
    const id = ++latest.current;
    if (file.size > MAX_BYTES) {
      setTooLarge(file.name);
      return;
    }
    const text = decodeCsv(await file.arrayBuffer());
    if (id !== latest.current) return;
    setTooLarge("");
    setSource({ name: file.name, text });
  };

  const showSample = () => {
    latest.current++;
    setTooLarge("");
    setSource(SAMPLE);
  };

  const status = () => {
    if (tooLarge) return `${tooLarge}: 5MBまでのCSVを選んでください`;
    if (!result) return "読み込んでいます";
    if (!result.ok) return `${source.name}: ${result.message}`;
    return `${source.name}: ${result.report.count}件を集計しました`;
  };
  const report = !tooLarge && result?.ok ? result.report : null;

  return (
    <div className="rounded-2xl border border-border bg-muted p-4 md:p-6 space-y-4 text-left">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className={PRIMARY_BUTTON}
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
            const file = event.target.files?.[0];
            if (file) void pick(file);
            // 同じファイルを選び直しても反応するようにする
            event.target.value = "";
          }}
        />
        <button type="button" onClick={showSample} className={SECONDARY_BUTTON}>
          <FlaskConical size={16} aria-hidden="true" />
          サンプルに戻す
        </button>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock size={14} aria-hidden="true" />
          明細は送信も保存もしません
        </p>
      </div>

      <p role="status" className="text-sm text-foreground">
        {status()}
      </p>

      {report && (
        <>
          {report.skipped.length > 0 && (
            <p className="flex items-start gap-1.5 text-sm text-foreground">
              <AlertTriangle
                size={16}
                aria-hidden="true"
                className="mt-0.5 shrink-0"
              />
              {report.skipped.length}行は日付・店名・金額を読めず、集計から外しました（
              {report.skipped.slice(0, 5).join("、")}行目
              {report.skipped.length > 5 ? "など" : ""}）
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <RecurringPanel items={report.recurring} />
            <RaisePanel items={report.raises} />
            <Panel icon={CalendarDays} title="月ごとの合計">
              <Bars items={report.months} />
            </Panel>
            <Panel icon={Store} title="使った額が多い店">
              <Bars items={report.shops.slice(0, SHOP_LIMIT)} />
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
