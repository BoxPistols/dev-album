import { useRef, useState } from "react";
import { CloudDownload, FileCheck, FileUp, ShieldCheck } from "lucide-react";
import LabFrame from "@/features/course/ui/LabFrame";
import { PRIMARY_BUTTON } from "@/features/course/ui/buttons";
import { APP_FILES } from "./app-files";

const APP = "/apps/meisai/";

const STATEMENT = `日付,店名,金額
2026/08/03,動画見放題,1290
2026/09/03,動画見放題,1290
2026/10/03,動画見放題,1290
`;

type AppWindow = Window & typeof globalThis;

function Request({ name }: { name: string }) {
  return (
    <li className="flex flex-wrap justify-between gap-x-3 px-3 py-2 text-xs">
      <code className="break-all text-foreground">{name}</code>
      <span className="text-muted-foreground">{APP_FILES[name]}</span>
    </li>
  );
}

/** 公開する画面の実物に明細を読ませ、通信が増えないことを見る */
export default function NetworkWatch() {
  const frame = useRef<HTMLIFrameElement>(null);
  /** 画面が開いてから取りに行ったファイル */
  const [requests, setRequests] = useState<string[]>([]);
  /** 明細を選んだときに、通信が何件あったか */
  const [atPick, setAtPick] = useState<number | null>(null);

  const app = () => frame.current?.contentWindow as AppWindow | null;

  const watch = () => {
    const win = app();
    const input = win?.document.getElementById("files");
    if (!win || !input) return;
    const seen: string[] = [];
    setAtPick(null);
    const observer = new win.PerformanceObserver((list) => {
      for (const { name } of list.getEntries()) {
        seen.push(new URL(name).pathname.replace(APP, ""));
      }
      setRequests([...seen]);
    });
    observer.observe({ type: "navigation", buffered: true });
    observer.observe({ type: "resource", buffered: true });
    input.addEventListener("change", () => setAtPick(seen.length));
  };

  const pick = () => {
    const win = app();
    const input = win?.document.querySelector<HTMLInputElement>("#files");
    if (!win || !input) return;
    const picked = new win.DataTransfer();
    picked.items.add(new win.File([STATEMENT], "明細.csv"));
    input.files = picked.files;
    input.dispatchEvent(new win.Event("change", { bubbles: true }));
    // 集計の結果が見えるところまで、枠の中だけを送る
    win.scrollTo(0, input.offsetTop - 16);
  };

  // 画面は、サンプルを最後に取りに行く
  const ready = requests.includes("sample.csv");
  const before = requests.slice(0, atPick ?? undefined);
  const after = atPick === null ? [] : requests.slice(atPick);
  const Result = after.length === 0 ? ShieldCheck : CloudDownload;

  return (
    <LabFrame
      title="明細を選んでも、通信は増えない"
      hint="公開する画面の実物を、スマホの幅で開いています。「架空の明細を選ぶ」を押すと、通信の一覧が増えるかどうかが分かります。"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div>
          <iframe
            ref={frame}
            src={`${APP}index.html`}
            title="公開する画面（明細アプリ）"
            loading="lazy"
            onLoad={watch}
            className="mx-auto h-[30rem] w-full max-w-[22rem] rounded-2xl border-4 border-border bg-background"
          />
          <p className="mt-2 text-center text-xs text-muted-foreground">
            「値上げ」の欄は、次のページで足します
          </p>
        </div>
        <div className="min-w-0 space-y-4">
          <button
            type="button"
            onClick={pick}
            disabled={!ready}
            className={PRIMARY_BUTTON}
          >
            <FileUp size={16} aria-hidden="true" />
            架空の明細を選ぶ
          </button>
          <div>
            <p className="mb-2 text-sm font-bold text-foreground">
              この画面が取りに行ったファイル
            </p>
            <ol className="divide-y divide-border rounded-lg border border-border bg-card">
              {before.map((name, i) => (
                <Request key={i} name={name} />
              ))}
              {atPick !== null && (
                <li className="flex items-center gap-1.5 bg-primary/10 px-3 py-2 text-xs font-bold text-foreground">
                  <FileCheck
                    size={14}
                    aria-hidden="true"
                    className="shrink-0 text-primary"
                  />
                  ここで明細を選んだ
                </li>
              )}
              {after.map((name, i) => (
                <Request key={i} name={name} />
              ))}
            </ol>
          </div>
          <div role="status">
            {!ready && (
              <p className="text-sm text-muted-foreground">
                画面を準備しています
              </p>
            )}
            {atPick !== null && (
              <p className="flex items-start gap-1.5 text-sm font-bold text-foreground">
                <Result
                  size={16}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-primary"
                />
                明細を選んだあとの通信: {after.length}件
              </p>
            )}
          </div>
        </div>
      </div>
    </LabFrame>
  );
}
