import { locate } from "./compile";
import { explain, lineOfName } from "./explain";
import type {
  CompiledApp,
  FrameError,
  FrameMessage,
  LogEntry,
  Problem,
  RouteState,
  Snapshot,
  VueFile,
} from "./types";

/** 変換できたコードを動かす、枠1つ分 */
export interface Frame {
  id: string;
  html: string;
  app: CompiledApp;
  files: readonly VueFile[];
}

/** 枠1つから届いた様子 */
interface FrameReport {
  problems: Problem[];
  logs: LogEntry[];
  route: RouteState | null;
}

export interface PreviewState {
  /** 見せている枠。新しいコードが動くと分かるまで、前の枠を残す */
  shown: Frame | null;
  /** 裏で立ち上げている枠 */
  pending: Frame | null;
  pendingReport: FrameReport;
  /** 見せている枠が、いまのコードより前のものか */
  stale: boolean;
  problems: Problem[];
  logs: LogEntry[];
  route: RouteState | null;
  first: Snapshot;
  snapshot: Snapshot;
  /** 押されたリンクの行き先。枠の外へは移らない */
  link: string | null;
}

export type PreviewAction =
  | { type: "start"; frame: Frame }
  | { type: "compile-failed"; problem: Problem }
  /** 空欄（___）のあるコードに戻った。前の結果は、いまのコードのものではないので消す */
  | { type: "blank" }
  | { type: "message"; id: string; message: FrameMessage };

const EMPTY_SNAPSHOT: Snapshot = { text: "", html: "", clicks: 0, inputs: 0 };
const EMPTY_REPORT: FrameReport = { problems: [], logs: [], route: null };

export const INITIAL_PREVIEW: PreviewState = {
  shown: null,
  pending: null,
  pendingReport: EMPTY_REPORT,
  stale: false,
  problems: [],
  logs: [],
  route: null,
  first: EMPTY_SNAPSHOT,
  snapshot: EMPTY_SNAPSHOT,
  link: null,
};

/** 残しておく記録の数。止まらない繰り返しで、画面が重くならないようにする */
const MAX_LOGS = 50;
const MAX_PROBLEMS = 5;

/** 枠から届いた間違いに、日本語の説明と、書いたファイルの行を付ける */
export function problemFrom(
  frame: Pick<Frame, "app" | "files">,
  kind: Problem["kind"],
  { message, file, line: generatedLine }: FrameError,
): Problem {
  const place = locate(frame.app, file, generatedLine);
  if (place.line) return { ...explain(message, kind), ...place };
  // Vueの注意には場所が付かないので、名前を手がかりに探す
  for (const { name, code } of frame.files) {
    const line = lineOfName(code, message);
    if (line) return { ...explain(message, kind), file: name, line };
  }
  return { ...explain(message, kind), ...place };
}

/** URL欄に見せるパス。ブラウザと同じように、日本語をパーセント符号から戻す */
export function readablePath(path: string): string {
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}

function addToReport<T extends FrameReport>(
  report: T,
  frame: Frame,
  message: FrameMessage,
): T {
  const addProblem = (problem: Problem): T => {
    const known = report.problems.some(
      (other) =>
        other.message === problem.message && other.line === problem.line,
    );
    if (known) return report;
    // 止まった間違いを、注意より先に見せる
    const problems =
      problem.kind === "warning"
        ? [...report.problems, problem]
        : [problem, ...report.problems];
    return { ...report, problems: problems.slice(0, MAX_PROBLEMS) };
  };
  switch (message.type) {
    case "error": {
      return addProblem(problemFrom(frame, "runtime", message.error));
    }
    case "warning":
      return addProblem(problemFrom(frame, "warning", message));
    case "log": {
      const id = (report.logs.at(-1)?.id ?? 0) + 1;
      const entry: LogEntry = { id, level: message.level, text: message.text };
      return { ...report, logs: [...report.logs, entry].slice(-MAX_LOGS) };
    }
    case "route":
      return { ...report, route: message.route };
    default:
      return report;
  }
}

function fromPending(
  state: PreviewState,
  frame: Frame,
  message: FrameMessage,
): PreviewState {
  if (message.type === "mounted") {
    return {
      ...INITIAL_PREVIEW,
      ...state.pendingReport,
      shown: frame,
      first: message.snapshot,
      snapshot: message.snapshot,
    };
  }
  if (message.type === "failed") {
    return {
      ...state,
      pending: null,
      stale: state.shown !== null,
      problems: [
        problemFrom(frame, "runtime", message.error),
        ...state.pendingReport.problems,
      ].slice(0, MAX_PROBLEMS),
    };
  }
  return {
    ...state,
    pendingReport: addToReport(state.pendingReport, frame, message),
  };
}

export function previewReducer(
  state: PreviewState,
  action: PreviewAction,
): PreviewState {
  switch (action.type) {
    case "start":
      return {
        ...state,
        pending: action.frame,
        pendingReport: EMPTY_REPORT,
      };
    case "compile-failed":
      return {
        ...state,
        pending: null,
        stale: state.shown !== null,
        problems: [action.problem],
      };
    case "blank":
      return state === INITIAL_PREVIEW ? state : INITIAL_PREVIEW;
    case "message": {
      const { id, message } = action;
      if (state.pending?.id === id) {
        return fromPending(state, state.pending, message);
      }
      if (state.shown?.id !== id) return state;
      if (message.type === "snapshot") {
        return { ...state, snapshot: message.snapshot };
      }
      if (message.type === "link") return { ...state, link: message.href };
      // いまのコードの間違いと混ざらないよう、前の枠の間違いは足さない
      if (state.stale && message.type !== "log" && message.type !== "route") {
        return state;
      }
      return addToReport(state, state.shown, message);
    }
  }
}
