import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  AlertTriangle,
  ArrowRight,
  FlaskConical,
  Loader2,
  MousePointerClick,
  Play,
  ScanSearch,
  ShieldCheck,
  Target,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { useSecurityLab, type SecurityLabApi } from "@/hooks/useSecurityLab";
import type { Actor, Scenario, VictimAction } from "../engine/types";
import LabBrowser, { ACTOR_LABEL, ActorIcon } from "./LabBrowser";
import ServerTrace from "./ServerTrace";
import { AttackerInbox, CookieJar, NetworkList } from "./NetworkPanel";
import { DefensePanel, MissionList } from "./DefensePanel";

type Tab = "server" | "network" | "inbox" | "cookies";

const TABS: { id: Tab; label: string }[] = [
  { id: "server", label: "サーバーの中" },
  { id: "network", label: "通信" },
  { id: "inbox", label: "攻撃者の受信" },
  { id: "cookies", label: "Cookie" },
];

const GUIDE: { icon: LucideIcon; title: string; where: string }[] = [
  {
    icon: MousePointerClick,
    title: "入力例を選んで送る",
    where: "模擬ブラウザ",
  },
  {
    icon: ScanSearch,
    title: "サーバーの中を見る",
    where: "「サーバーの中」のタブ",
  },
  { icon: Wrench, title: "コードを直す", where: "下のエディタ" },
  { icon: FlaskConical, title: "テストを実行", where: "エディタの下のボタン" },
];

/** 演習の使い方。ここで完結し、手元の準備が要らないことを最初に示す */
function LabGuide() {
  return (
    <div className="rounded-xl border border-border bg-card p-3 space-y-2">
      <p className="text-xs text-foreground">
        <span className="font-bold">インストール不要。</span>
        コードはこのページの中のエディタで書き換え、すべてブラウザの中の模擬環境で動きます
      </p>
      <ol
        className="grid grid-cols-2 lg:grid-cols-4 gap-2"
        aria-label="演習の手順"
      >
        {GUIDE.map(({ icon: Icon, title, where }, i) => (
          <li key={title} className="flex items-center gap-2 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon size={16} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-foreground">
                {i + 1}. {title}
              </span>
              <span className="block text-xs text-muted-foreground">
                {where}
              </span>
            </span>
            {i < GUIDE.length - 1 && (
              <ArrowRight
                size={14}
                aria-hidden="true"
                className="hidden lg:block ml-auto shrink-0 text-muted-foreground"
              />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function VictimActionCard({
  action,
  lab,
}: {
  action: VictimAction;
  lab: SecurityLabApi;
}) {
  const [input, setInput] = useState(action.input?.initial ?? "");
  return (
    <div className="rounded-lg border border-border bg-card p-3 space-y-2">
      <p className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
        <ActorIcon actor="victim" size={14} />
        {action.label}
      </p>
      {action.detail && (
        <p className="text-xs text-muted-foreground">{action.detail}</p>
      )}
      {action.input && (
        <label className="block space-y-1">
          <span className="text-xs text-foreground">{action.input.label}</span>
          {action.input.multiline ? (
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={5}
              spellCheck={false}
              className="w-full rounded-md border border-border bg-background px-2 py-1.5 font-mono text-xs text-foreground"
            />
          ) : (
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              spellCheck={false}
              className="w-full rounded-md border border-border bg-background px-2 py-1.5 font-mono text-xs text-foreground"
            />
          )}
        </label>
      )}
      <button
        type="button"
        disabled={lab.busy}
        onClick={() => void lab.victim(action.id, input)}
        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-sm text-foreground hover:border-primary disabled:opacity-60"
      >
        <Play size={13} aria-hidden="true" />
        被害者にこの行動をさせる
      </button>
    </div>
  );
}

/**
 * 演習1本ぶんの画面。広い画面では左に模擬ブラウザ、右にサーバーの中と通信を並べ、
 * 下にミッションとコードの修正を置く
 */
export default function SecurityLab({ scenario }: { scenario: Scenario }) {
  const lab = useSecurityLab(scenario);
  const [actor, setActor] = useState<Actor>(scenario.actors[0]);
  const [tab, setTab] = useState<Tab>("server");
  const [selected, setSelected] = useState<number | null>(null);

  const network = lab.state?.network ?? [];
  // 最後に見た通信のidを世界ごとに覚える。件数で比べると、上限で古いものが押し出されたときに新着を見落とす
  const seen = useRef({ generation: -1, lastId: 0 });
  // 新しい通信が起きたら、その操作で最初に起きた通信（リダイレクトの前の、送信そのもの）を表示する
  useEffect(() => {
    if (seen.current.generation !== lab.generation) {
      // 作り直した世界では通信のidを数え直すので、全部を新着として扱う
      seen.current = { generation: lab.generation, lastId: 0 };
    }
    const first = network.find((n) => n.id > seen.current.lastId);
    if (first) {
      setSelected(first.id);
      seen.current.lastId = network[network.length - 1].id;
    }
  }, [network, lab.generation]);
  const entry = network.find((n) => n.id === selected) ?? null;

  const attackDone = scenario.missions.filter(
    (m) => m.phase === "attack" && lab.achieved.includes(m.id),
  ).length;
  const attackTotal = scenario.missions.filter(
    (m) => m.phase === "attack",
  ).length;
  const inboxCount = lab.state?.attackerLog.length ?? 0;
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
  // 左右の矢印・Home・Endでタブを移り、移った先を選ぶ（WAI-ARIAのタブの操作）
  const onTabKeyDown = (event: KeyboardEvent) => {
    const index = TABS.findIndex((t) => t.id === tab);
    const moves: Record<string, number> = {
      ArrowRight: (index + 1) % TABS.length,
      ArrowLeft: (index - 1 + TABS.length) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const id = TABS[next].id;
    setTab(id);
    tabRefs.current[id]?.focus();
  };

  return (
    <section
      aria-label={`演習: ${scenario.title}`}
      className="not-prose my-8 rounded-2xl border border-border bg-muted p-3 sm:p-4 space-y-4"
    >
      <header className="space-y-1">
        <p className="text-xs text-muted-foreground">
          模擬環境の演習（通信はすべてこのページの中で完結します）
        </p>
        <h3 className="text-base font-semibold text-foreground">
          {scenario.title}
        </h3>
        <p className="text-sm text-foreground">{scenario.summary}</p>
        <p className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Target size={12} aria-hidden="true" />
            攻撃の確認 {attackDone}/{attackTotal}
          </span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck size={12} aria-hidden="true" />
            防御 {lab.defended ? "完了" : "未完了"}
          </span>
          {lab.busy && (
            <span className="inline-flex items-center gap-1" role="status">
              <Loader2 size={12} className="animate-spin" aria-hidden="true" />
              処理中
            </span>
          )}
        </p>
      </header>

      <LabGuide />

      {(lab.error || lab.compileError) && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-300 bg-card p-3 text-sm text-foreground dark:border-red-800"
        >
          <AlertTriangle
            size={16}
            className="mt-0.5 shrink-0 text-red-700 dark:text-red-300"
            aria-hidden="true"
          />
          <div>
            <p className="font-medium">
              {lab.compileError
                ? "サーバーのコードを読み込めませんでした"
                : "処理が止まりました"}
            </p>
            <p className="font-mono text-xs break-all">
              {lab.compileError ?? lab.error}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="space-y-2 min-w-0">
          {scenario.actors.length > 1 && (
            <div
              role="group"
              aria-label="操作するブラウザ"
              className="flex gap-1"
            >
              {scenario.actors.map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={actor === a}
                  onClick={() => setActor(a)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition-colors duration-150 ${
                    actor === a
                      ? "border-primary bg-card text-foreground font-medium"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <ActorIcon actor={a} size={14} />
                  {ACTOR_LABEL[a]}
                </button>
              ))}
            </div>
          )}
          <LabBrowser
            actor={actor}
            page={lab.pages[actor]}
            busy={lab.busy}
            examples={
              actor === "attacker" || scenario.actors.length === 1
                ? (scenario.examples ?? [])
                : []
            }
            onNavigate={(init) => void lab.navigate(actor, init)}
          />
          {scenario.victimActions && scenario.victimActions.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-foreground">
                被害者の行動
              </p>
              {scenario.victimActions.map((action) => (
                <VictimActionCard key={action.id} action={action} lab={lab} />
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 rounded-xl border border-border bg-card">
          <div
            role="tablist"
            aria-label="観察する場所"
            onKeyDown={onTabKeyDown}
            className="flex flex-wrap gap-1 border-b border-border p-2"
          >
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                ref={(element) => {
                  tabRefs.current[t.id] = element;
                }}
                id={`lab-tab-${scenario.id}-${t.id}`}
                aria-selected={tab === t.id}
                tabIndex={tab === t.id ? 0 : -1}
                aria-controls={`lab-panel-${scenario.id}`}
                onClick={() => setTab(t.id)}
                className={`rounded-md px-2.5 py-1 text-sm transition-colors duration-150 ${
                  tab === t.id
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.label}
                {t.id === "inbox" && inboxCount > 0 && ` (${inboxCount})`}
              </button>
            ))}
          </div>
          <div
            id={`lab-panel-${scenario.id}`}
            role="tabpanel"
            aria-labelledby={`lab-tab-${scenario.id}-${tab}`}
            className="max-h-[560px] overflow-auto p-3"
          >
            {tab === "server" && <ServerTrace entry={entry} />}
            {tab === "network" && (
              <NetworkList
                entries={network}
                selected={selected}
                onSelect={(id) => {
                  setSelected(id);
                  setTab("server");
                }}
              />
            )}
            {tab === "inbox" && lab.state && (
              <AttackerInbox state={lab.state} />
            )}
            {tab === "cookies" && lab.state && (
              <CookieJar state={lab.state} actors={scenario.actors} />
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="space-y-2 min-w-0">
          <h4 className="text-sm font-semibold text-foreground">ミッション</h4>
          <MissionList scenario={scenario} lab={lab} />
        </div>
        <div className="space-y-2 min-w-0">
          <h4 className="text-sm font-semibold text-foreground">
            コードを直す
          </h4>
          <DefensePanel scenario={scenario} lab={lab} />
        </div>
      </div>
    </section>
  );
}
