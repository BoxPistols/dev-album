// 教材のテストで、プレビューの枠を実際に動かすための道具。
// /vendor/のファイルをその場で読み込ませる以外は、画面で使うHTMLをそのままjsdomで動かす。
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { JSDOM, VirtualConsole } from "jsdom";
import { compileApp, locate, type SfcCompiler } from "../core/compile";
import { explain, lineOfName } from "../core/explain";
import { buildVuePreviewHtml, VENDOR } from "../core/preview-html";
import type {
  Check,
  CheckResult,
  CheckStep,
  CompiledApp,
  FrameMessage,
  Problem,
  RouteState,
  Snapshot,
  VueFile,
} from "../core/types";

/**
 * vitestはスタックの組み立てを差し替えていて、sourceURLで付けた名前（App.vueなど）が出ない。
 * 枠の中のErrorにだけ、ブラウザと同じ形の組み立てを付ける。
 */
const BROWSER_STACK = `Error.prepareStackTrace = (error, frames) =>
  String(error) + frames.map((frame) =>
    "\\n    at " + frame.getScriptNameOrSourceURL() + ":" +
    frame.getLineNumber() + ":" + frame.getColumnNumber()).join("");`;

const vendorDir = resolve(process.cwd(), "client/public/vendor");
export const readVendor = (file: string) =>
  readFileSync(resolve(vendorDir, file), "utf8");

let compiler: SfcCompiler | null = null;
export function vendoredCompiler(): SfcCompiler {
  compiler ??= new Function(
    `${readVendor(VENDOR.compiler.file)};return VueCompilerSfc;`,
  )() as SfcCompiler;
  return compiler;
}

export interface FrameRun {
  mounted: boolean;
  first: Snapshot;
  latest: () => Snapshot;
  logs: string[];
  problems: Problem[];
  routes: RouteState[];
  results: CheckResult[];
  links: string[];
  document: Document;
  act: (step: CheckStep) => Promise<void>;
  go: (direction: "back" | "forward") => Promise<void>;
  close: () => void;
}

interface FrameWindow extends Window {
  __vuePreviewAct: (step: CheckStep) => Promise<void>;
  __vuePreviewGo: (direction: "back" | "forward") => void;
}

const pause = (ms: number) =>
  new Promise<void>((done) => void setTimeout(done, ms));

const EMPTY: Snapshot = { text: "", html: "", clicks: 0, inputs: 0 };

export async function runApp(
  app: CompiledApp,
  files: readonly VueFile[],
  checks?: readonly Check[],
): Promise<FrameRun> {
  const html = buildVuePreviewHtml(app, {
    id: "test",
    isDark: false,
    checks,
  }).replace(
    /<script src="\/vendor\/([^"]+)"><\/script>/g,
    (_, file: string) =>
      `<script>${readVendor(file).replace(/<\/script/gi, "<\\/script")}</script>`,
  );
  const logs: string[] = [];
  const problems: Problem[] = [];
  const routes: RouteState[] = [];
  const results: CheckResult[] = [];
  const links: string[] = [];
  const snapshots: Snapshot[] = [];
  let mounted = false;

  let finish = () => {};
  const finished = new Promise<void>((done) => {
    finish = done;
  });
  const addRuntime = (
    message: string,
    kind: Problem["kind"],
    file?: string,
    line?: number,
  ) => {
    const place = locate(app, file, line);
    problems.push({
      ...explain(message, kind),
      ...place,
      line:
        place.line ??
        files
          .map(({ code }) => lineOfName(code, message))
          .find((found) => found !== undefined),
    });
  };
  const receive = (message: FrameMessage) => {
    switch (message.type) {
      case "mounted":
        mounted = true;
        snapshots.push(message.snapshot);
        finish();
        break;
      case "snapshot":
        snapshots.push(message.snapshot);
        break;
      case "failed":
      case "error":
        addRuntime(
          message.error.message,
          "runtime",
          message.error.file,
          message.error.line,
        );
        if (message.type === "failed") finish();
        break;
      case "warning":
        addRuntime(message.message, "warning");
        break;
      case "log":
        logs.push(message.text);
        break;
      case "route":
        routes.push(message.route);
        break;
      case "link":
        links.push(message.href);
        break;
      case "checked":
        results.push(...message.results);
        finish();
        break;
    }
  };

  const dom = new JSDOM(html, {
    runScripts: "dangerously",
    pretendToBeVisual: true,
    url: "https://preview.test/",
    virtualConsole: new VirtualConsole(),
    beforeParse(window) {
      window.eval(BROWSER_STACK);
      window.addEventListener("message", (event) => {
        const { message } = (event.data ?? {}) as { message?: FrameMessage };
        if (message) receive(message);
      });
    },
  });
  const frame = dom.window as FrameWindow;
  await Promise.race([finished, pause(15_000)]);
  return {
    mounted,
    first: snapshots[0] ?? EMPTY,
    latest: () => snapshots.at(-1) ?? EMPTY,
    logs,
    problems,
    routes,
    results,
    links,
    document: dom.window.document,
    act: async (step) => {
      await frame.__vuePreviewAct(step);
      // 画面の様子は、変わってから少し待って届く
      await pause(50);
    },
    go: async (direction) => {
      frame.__vuePreviewGo(direction);
      await pause(50);
    },
    close: () => dom.window.close(),
  };
}

export async function runFiles(
  files: readonly VueFile[],
  options: { nuxt?: boolean; checks?: readonly Check[] } = {},
): Promise<FrameRun> {
  const result = compileApp(files, vendoredCompiler(), options);
  if (!result.ok) {
    throw new Error(
      `${result.problem.file}:${result.problem.line} ${result.problem.title} / ${result.problem.message}`,
    );
  }
  return runApp(result.app, files, options.checks);
}
