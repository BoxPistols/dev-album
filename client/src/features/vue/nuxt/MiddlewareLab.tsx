import { useState } from "react";
import {
  CheckCircle2,
  CornerDownRight,
  FileCode2,
  Navigation,
  Repeat,
} from "lucide-react";
import { CHOICE_ROW } from "@/features/course/ui/buttons";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import InlineCode from "../ui/InlineCode";
import LabMissions from "../ui/LabMissions";
import {
  PAGES,
  traceNavigation,
  type GuardOptions,
  type TraceStep,
} from "./middleware";

const TARGETS = PAGES.map(({ path, label }) => ({
  label,
  value: path,
}));

const ICONS: Record<TraceStep["kind"], typeof Navigation> = {
  start: Navigation,
  middleware: FileCode2,
  arrived: CheckCircle2,
  loop: Repeat,
};

const codeOf = ({ global, skipsLogin }: GuardOptions) =>
  [
    `// app/middleware/auth${global ? ".global" : ""}.ts`,
    "export default defineNuxtRouteMiddleware((to) => {",
    skipsLogin ? "  if (to.path === '/login') return" : "  // （行なし）",
    "  if (!loggedIn.value) return navigateTo('/login')",
    "})",
  ].join("\n");

const summaryOf = (steps: readonly TraceStep[]) => {
  const last = steps[steps.length - 1];
  return last.kind === "loop"
    ? "/loginへの送り直しが続き、ページは出ません"
    : `${last.path}のページが出ました`;
};

function StepItem({ step }: { step: TraceStep }) {
  const Icon = ICONS[step.kind];
  return (
    <li className="flex items-start gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm leading-relaxed text-foreground">
      <Icon
        size={16}
        aria-hidden="true"
        className={`mt-1 shrink-0 ${step.redirected || step.kind === "loop" ? "text-amber-700 dark:text-amber-300" : "text-primary"}`}
      />
      <p className="min-w-0 break-words">
        {step.file && (
          <code className="block font-mono text-xs font-bold">{step.file}</code>
        )}
        {step.text}
        {step.redirected && (
          <span className="flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-300">
            <CornerDownRight size={14} aria-hidden="true" />
            行き先が変わる
          </span>
        )}
      </p>
    </li>
  );
}

/** ページを選ぶと、表示されるまでに通るミドルウェアが順番に並ぶ */
export default function MiddlewareLab() {
  const [target, setTarget] = useState("/");
  const [options, setOptions] = useState<GuardOptions>({
    loggedIn: false,
    global: false,
    skipsLogin: true,
  });
  const steps = traceNavigation(target, options);
  const last = steps[steps.length - 1];
  const checks: { key: keyof GuardOptions; label: string }[] = [
    { key: "loggedIn", label: "ログインしている" },
    { key: "global", label: "auth.tsを、auth.global.tsに変える" },
    { key: "skipsLogin", label: "「/loginなら何もしない」の行を残す" },
  ];

  return (
    <LabFrame
      title="模擬: ページが出るまでの通り道"
      hint="開くページと、ログインの状態を選ぶと、ページが出るまでに通るミドルウェアが上から順に並びます。"
    >
      <LabMissions
        missions={[
          {
            id: "redirect",
            text: "ログインせずに、ダッシュボードを開く。`auth.ts`が`/login`へ送る",
            done: target === "/dashboard" && last.path === "/login",
          },
          {
            id: "pass",
            text: "「ログインしている」にチェックを付ける。同じページが、そのまま開く",
            done: target === "/dashboard" && options.loggedIn,
          },
          {
            id: "global",
            text: "チェックを外してトップを開き、`auth.global.ts`に変える。`definePageMeta`の無いトップでも走る",
            done: target === "/" && options.global && !options.loggedIn,
          },
          {
            id: "loop",
            text: "さらに「`/login`なら何もしない」の行を外す。送り先でも同じ判定になり、終わらなくなる",
            done: last.kind === "loop",
          },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Choices
            label="開くページ"
            showLabel
            items={TARGETS}
            value={target}
            onPick={setTarget}
          />
          <div className="space-y-2">
            {checks.map(({ key, label }) => (
              <label key={key} className={CHOICE_ROW}>
                <input
                  type="checkbox"
                  checked={options[key]}
                  onChange={(event) =>
                    setOptions({ ...options, [key]: event.target.checked })
                  }
                  className="size-4 shrink-0 accent-primary focus:outline-none"
                />
                {label}
              </label>
            ))}
          </div>
        </div>
        <div className="min-w-0 lg:row-span-2">
          <p role="status" className="mb-1 text-sm font-bold text-foreground">
            {summaryOf(steps)}
          </p>
          <div
            tabIndex={0}
            role="region"
            aria-label="通った順番"
            className="h-80 lg:h-96 overflow-y-auto rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ol className="space-y-1.5">
              {steps.map((step) => (
                <StepItem key={step.id} step={step} />
              ))}
            </ol>
          </div>
        </div>
        <pre
          tabIndex={0}
          role="region"
          aria-label="いまのミドルウェアのコード"
          className="min-w-0 self-start overflow-x-auto rounded-xl border border-border bg-card p-3 font-mono text-xs leading-relaxed text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {codeOf(options)}
        </pre>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        <InlineCode text="模擬です。`auth`はダッシュボードにだけ付けてあり、送り直しは3回で打ち切ります。本物のNuxtでは、最初に開いたときはサーバーでも走り、ブラウザで表示するときにもう1度走ります。" />
      </p>
    </LabFrame>
  );
}
