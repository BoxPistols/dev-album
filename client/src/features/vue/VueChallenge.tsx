import { useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import {
  CheckCircle2,
  History,
  Lightbulb,
  ListChecks,
  Loader2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { showAchievementToast } from "@/components/AchievementToast";
import CodeBlock from "@/components/CodeBlock";
import { MarkLink, isOpen, type LineMark } from "@/components/editor-marks";
import { progressMarks } from "@/components/review-marks";
import { isDarkTheme, useTheme } from "@/contexts/ThemeContext";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import LabFrame from "@/features/course/ui/LabFrame";
import {
  checkAchievements,
  incrementChallengePassCount,
} from "@/hooks/useAchievements";
import { useNearViewport } from "@/hooks/useNearViewport";
import {
  challengeId,
  readSolvedCode,
  recordSolved,
  useSolvedChallenges,
} from "@/hooks/useSolvedChallenges";
import { recordActivity } from "@/hooks/useStreak";
import { reasonsOf, type Reason } from "./core/check-results";
import { hasBlank, usesRouter } from "./core/compile";
import { VUE_PREVIEW_SANDBOX } from "./core/preview-html";
import { packFiles, unpackFiles } from "./core/solved-files";
import type { CheckResult, VueExercise, VueFile } from "./core/types";
import FilePane, { type FilePaneHandle } from "./ui/FilePane";
import InlineCode from "./ui/InlineCode";
import ResultPane from "./ui/ResultPane";
import StatusStrip from "./ui/StatusStrip";
import { useChecks } from "./ui/useChecks";
import { useVuePreview } from "./ui/useVuePreview";
import { TEXT_BUTTON } from "./VuePlayground";

function CheckList({
  exercise,
  results,
}: {
  exercise: VueExercise;
  results: readonly CheckResult[] | null;
}) {
  return (
    <ul className="space-y-1.5">
      {exercise.checks.map(({ name }, i) => {
        const result = results?.[i];
        const Icon = result?.ok ? CheckCircle2 : result ? XCircle : ListChecks;
        const tone = result?.ok
          ? "text-emerald-700 dark:text-emerald-300"
          : result
            ? "text-red-700 dark:text-red-300"
            : "text-muted-foreground";
        return (
          <li key={name} className="flex items-start gap-2 text-sm">
            <Icon
              size={18}
              role="img"
              aria-label={
                result ? (result.ok ? "合っている" : "合っていない") : "未確認"
              }
              className={`mt-0.5 shrink-0 ${tone}`}
            />
            <span className="min-w-0 break-words leading-relaxed text-foreground">
              <InlineCode text={name} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function ReasonNote({ name, detail }: Reason) {
  return (
    <p className="break-words text-muted-foreground">
      <InlineCode text={name ? `${name}: ${detail}` : detail} />
    </p>
  );
}

/** 合わなかった理由。はじめの1つだけを出し、残りは畳んで、伸びる高さを抑える */
function Reasons({ results }: { results: readonly CheckResult[] }) {
  const [first, ...rest] = reasonsOf(results);
  if (!first) return null;
  return (
    <>
      <ReasonNote {...first} />
      {rest.length > 0 && (
        <details>
          <summary className="min-h-11 cursor-pointer rounded-md py-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            ほかの項目の様子（{rest.length}）
          </summary>
          <div className="space-y-1">
            {rest.map((reason) => (
              <ReasonNote key={reason.detail} {...reason} />
            ))}
          </div>
        </details>
      )}
    </>
  );
}

/** ファイルごとの、書き換える行の印 */
function marksOf(
  exercise: VueExercise,
  files: readonly VueFile[],
  passed: boolean,
): Record<string, LineMark[]> {
  return Object.fromEntries(
    files.map(({ name, code }, i) => [
      name,
      progressMarks(
        exercise.files[i].code,
        exercise.answer[name] ?? "",
        code,
        passed,
      ),
    ]),
  );
}

/** 空欄（___）を埋める問題。書いた部品を実際に動かし、押したり入力したりした結果で確かめる */
export default function VueChallenge({ exercise }: { exercise: VueExercise }) {
  const holder = useRef<HTMLDivElement>(null);
  const near = useNearViewport(holder);
  const { theme } = useTheme();
  const [files, setFiles] = useState<readonly VueFile[]>(exercise.files);
  const [active, setActive] = useState(exercise.files[0].name);
  const [opened, setOpened] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const preview = useVuePreview({
    files,
    enabled: near,
    isDark: isDarkTheme(theme),
    nuxt: exercise.nuxt,
  });
  const [path] = useLocation();
  const id = challengeId(path, exercise.title);
  const solved = useSolvedChallenges().isSolved(id);
  const solvedFiles = solved
    ? unpackFiles(readSolvedCode(id), exercise.files)
    : null;
  const onPass = () => {
    // 同じ問題を何度解いても、数えるのは1回だけ
    if (recordSolved(id, packFiles(files))) incrementChallengePassCount();
    recordActivity();
    for (const achievement of checkAchievements()) {
      showAchievementToast(achievement);
    }
  };
  const checks = useChecks({
    files,
    checks: exercise.checks,
    nuxt: exercise.nuxt,
    onPass,
  });
  const { clear, results, running } = checks;
  const blank = hasBlank(files);
  const passed = results?.every(({ ok }) => ok) ?? false;
  const matched = results?.filter(({ ok }) => ok).length ?? 0;
  const pane = useRef<FilePaneHandle>(null);
  const marks = useMemo(
    () => marksOf(exercise, files, passed),
    [exercise, files, passed],
  );
  const todo = files.flatMap(({ name }) =>
    marks[name].filter(isOpen).map((mark) => ({ name, mark })),
  );

  const change = (name: string, code: string) => {
    setFiles((current) =>
      current.map((file) => (file.name === name ? { ...file, code } : file)),
    );
    clear();
  };
  const reset = () => {
    setFiles(exercise.files);
    setShowAnswer(false);
    setOpened(0);
    clear();
  };

  return (
    <div ref={holder}>
      <LabFrame
        title={exercise.title}
        hint={<InlineCode text={exercise.description} />}
      >
        <div className="grid gap-3 lg:grid-cols-2">
          <FilePane
            ref={pane}
            marks={marks}
            files={files}
            initial={exercise.files}
            active={active}
            onActivate={setActive}
            onChange={change}
            problem={blank ? undefined : preview.state.problems[0]}
            actions={
              <button type="button" onClick={reset} className={TEXT_BUTTON}>
                <RotateCcw size={14} aria-hidden="true" />
                はじめに戻す
              </button>
            }
          />
          <ResultPane
            preview={preview}
            title={exercise.title}
            initialView={exercise.view}
            routed={usesRouter(files)}
          />
        </div>
        <StatusStrip preview={preview} />

        <div className="space-y-3 rounded-xl border border-border bg-card p-3">
          <div className="flex min-h-6 flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-foreground">確かめること</p>
            {solved && (
              <span className="inline-flex items-center gap-1 rounded bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-900/30 dark:text-green-300">
                <CheckCircle2 size={14} aria-hidden="true" />
                解答済み
              </span>
            )}
          </div>
          <CheckList exercise={exercise} results={results} />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              // disabledにするとフォーカスが外れるので、押せないことだけを伝える
              aria-disabled={running || blank}
              onClick={() => {
                if (!running && !blank) checks.start();
              }}
              className={PRIMARY_BUTTON}
            >
              {running ? (
                <Loader2
                  size={16}
                  aria-hidden="true"
                  className="motion-safe:animate-spin"
                />
              ) : (
                <ListChecks size={16} aria-hidden="true" />
              )}
              答え合わせ
            </button>
            <button
              type="button"
              // 最後のヒントを開いてもボタンを残し、フォーカスの場所を保つ
              aria-disabled={opened === exercise.hints.length}
              onClick={() =>
                setOpened((n) => Math.min(n + 1, exercise.hints.length))
              }
              className={SECONDARY_BUTTON}
            >
              <Lightbulb size={16} aria-hidden="true" />
              ヒント（{opened}/{exercise.hints.length}）
            </button>
            <button
              type="button"
              aria-expanded={showAnswer}
              onClick={() => setShowAnswer((shown) => !shown)}
              className={SECONDARY_BUTTON}
            >
              {showAnswer ? "答えを閉じる" : "答えを見る"}
            </button>
            {solvedFiles && (
              <button
                type="button"
                onClick={() => {
                  setFiles(solvedFiles);
                  clear();
                }}
                className={SECONDARY_BUTTON}
              >
                <History size={16} aria-hidden="true" />
                前に解いたコードを開く
              </button>
            )}
          </div>
          {/* 合わなかった理由はボタンの下に出す。上の一覧に足すと、押したボタンが動いてしまう */}
          <div
            role="status"
            className="min-h-28 space-y-1 text-sm leading-relaxed text-foreground"
          >
            <p className={results ? "font-bold" : ""}>
              {running
                ? "書いたコードを動かして、確かめています"
                : results
                  ? passed
                    ? "正解。どの項目も、動かした結果が合っている"
                    : matched > 0
                      ? `${results.length}項目のうち${matched}項目が合っている`
                      : "まだ合っている項目が無い"
                  : blank
                    ? "空欄（___）をすべて書き換えると、答え合わせができます。残りは、次の行です"
                    : "書けたら「答え合わせ」を押します"}
            </p>
            {blank && !running && (
              <ul>
                {todo.map(({ name, mark }) => (
                  <li key={`${name}:${mark.start}`}>
                    <MarkLink
                      mark={mark}
                      file={files.length > 1 ? name : undefined}
                      onSelect={() => pane.current?.goTo(name, mark)}
                    />
                  </li>
                ))}
              </ul>
            )}
            {results && <Reasons results={results} />}
          </div>
          {opened > 0 && (
            <ul className="space-y-1.5 text-sm leading-relaxed text-foreground">
              {exercise.hints.slice(0, opened).map((hint) => (
                <li key={hint} className="flex items-start gap-1.5">
                  <Lightbulb
                    size={14}
                    aria-hidden="true"
                    className="mt-1 shrink-0 text-amber-700 dark:text-amber-300"
                  />
                  <span className="min-w-0 break-words">
                    <InlineCode text={hint} />
                  </span>
                </li>
              ))}
            </ul>
          )}
          {showAnswer &&
            Object.entries(exercise.answer).map(([name, code]) => (
              <CodeBlock
                key={name}
                language="html"
                title={`答えの例 — ${name}`}
                code={code}
              />
            ))}
        </div>
        {exercise.note && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            <InlineCode text={exercise.note} />
          </p>
        )}
      </LabFrame>
      {checks.frame && (
        <iframe
          key={checks.frame.id}
          ref={checks.register}
          srcDoc={checks.frame.html}
          sandbox={VUE_PREVIEW_SANDBOX}
          title="答え合わせ用の枠"
          aria-hidden="true"
          tabIndex={-1}
          className="invisible absolute h-px w-px"
        />
      )}
    </div>
  );
}
