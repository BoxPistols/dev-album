import { useMemo, useRef, useState, type ReactNode } from "react";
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
import {
  LOADING,
  LOAD_FAILED,
  analyzeFiles,
  decodeCsv,
  formatYen,
  useMeisai,
  type FileNote,
  type Report,
  type SourceFile,
  type Total,
} from "../core/meisai";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import { SAMPLE_FILE } from "./sample";
import sampleResult from "./sample-result.json";

const SAMPLE: Picked = { files: [SAMPLE_FILE], unread: [] };
const MAX_BYTES = 5 * 1024 * 1024;
const SHOP_LIMIT = 5;
const SKIPPED_LIMIT = 5;

interface Picked {
  files: SourceFile[];
  /** 読まなかったファイルと、その理由 */
  unread: FileNote[];
}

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
              {formatYen(item.yen)}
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
              {formatYen(yearly)}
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
                <span className="shrink-0 tabular-nums">
                  月{formatYen(item.yen)}
                </span>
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
              key={`${item.shop}-${item.since}-${item.before}-${item.after}`}
              className="flex justify-between gap-3 py-2 text-sm text-foreground"
            >
              <span className="min-w-0 break-words">
                {item.shop}
                <span className="block text-xs text-muted-foreground">
                  {item.since}から
                </span>
              </span>
              <span className="flex shrink-0 items-start gap-1 tabular-nums">
                {formatYen(item.before)}
                <ArrowRight
                  size={14}
                  role="img"
                  aria-label="から"
                  className="mt-0.5"
                />
                {formatYen(item.after)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/** 読めなかった明細と、読めずに飛ばした行 */
function Notes({ notes }: { notes: FileNote[] }) {
  const items = notes.filter((note) => note.message || note.skipped.length > 0);
  if (items.length === 0) return null;
  return (
    <ul className="space-y-1">
      {items.map(({ name, skipped, message }, i) => (
        <li
          key={i}
          className="flex items-start gap-1.5 text-sm text-foreground"
        >
          <AlertTriangle
            size={16}
            aria-hidden="true"
            className="mt-0.5 shrink-0"
          />
          <span className="min-w-0 break-words">
            {name}:{" "}
            {message ??
              `${skipped.length}行は日付・店名・金額を読めず、集計から外しました（${skipped.slice(0, SKIPPED_LIMIT).join("、")}行目${skipped.length > SKIPPED_LIMIT ? "など" : ""}）`}
          </span>
        </li>
      ))}
    </ul>
  );
}

async function readFiles(chosen: File[]): Promise<Picked> {
  const files: SourceFile[] = [];
  const unread: FileNote[] = [];
  for (const file of chosen) {
    const { name } = file;
    if (file.size > MAX_BYTES) {
      const message = "5MBまでのCSVを選んでください";
      unread.push({ name, skipped: [], message });
      continue;
    }
    try {
      files.push({ name, text: decodeCsv(await file.arrayBuffer()) });
    } catch {
      // クラウドに置いたままのファイルなど、選べても中身を読めないことがある
      const message =
        "開けませんでした。端末に保存してから、選び直してください";
      unread.push({ name, skipped: [], message });
    }
  }
  return { files, unread };
}

/** Rust（WebAssembly）で動く明細アプリ。明細はブラウザの外に出さない */
export default function MeisaiApp() {
  const [picked, setPicked] = useState(SAMPLE);
  const fileRef = useRef<HTMLInputElement>(null);
  // 続けて選んだとき、先に選んだ明細で上書きしない
  const latest = useRef(0);
  const state = useMeisai();
  const result = useMemo(() => {
    if (state === "ready") return analyzeFiles(picked.files);
    // 読み込みが終わったときに、下の本文をずらさない。サンプルなら、同じ結果を先に出しておける
    return state === "loading" && picked === SAMPLE ? sampleResult : null;
  }, [state, picked]);

  const pick = async (files: File[]) => {
    const id = ++latest.current;
    const next = await readFiles(files);
    if (id === latest.current) setPicked(next);
  };

  const showSample = () => {
    latest.current++;
    setPicked(SAMPLE);
  };

  const status = () => {
    if (state === "loading") return LOADING;
    if (!result) return LOAD_FAILED;
    const { files } = picked;
    if (files.length === 0) return "読めた明細はありません";
    const from = files.length === 1 ? files[0].name : `${files.length}つの明細`;
    return `${from}: ${result.report.count}件を集計しました`;
  };

  return (
    <div className="rounded-2xl border border-border bg-muted p-4 md:p-6 space-y-4 text-left">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className={PRIMARY_BUTTON}
        >
          <FileUp size={16} aria-hidden="true" />
          CSVを選ぶ（いくつでも）
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          multiple
          aria-label="明細のCSV"
          className="hidden"
          onChange={(event) => {
            const files = [...(event.target.files ?? [])];
            if (files.length > 0) void pick(files);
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

      <div role="status" className="space-y-2">
        <p className="break-words text-sm text-foreground">{status()}</p>
        {result && <Notes notes={[...result.notes, ...picked.unread]} />}
      </div>

      {result && result.report.count > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <RecurringPanel items={result.report.recurring} />
          <RaisePanel items={result.report.raises} />
          <Panel icon={CalendarDays} title="月ごとの合計">
            <Bars items={result.report.months} />
          </Panel>
          <Panel icon={Store} title="使った額が多い店">
            <Bars items={result.report.shops.slice(0, SHOP_LIMIT)} />
          </Panel>
        </div>
      )}
    </div>
  );
}
