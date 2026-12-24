import type { Problem } from "@/features/nextjs/core/types";
import type { FromPage, ToPage } from "../runtime/protocol";
import type { ApiMode, Files, LabApi, PageConfig, ReactLabState, ReactSample, SentRequest, VisitVia } from "../types";
import { buildProject, explain, type Project } from "./project";

/** 練習枠の進行役。コードの変換、画面の開き直し、履歴、APIの返事を受け持つ */

/** 1つの画面の中で、これより多く通信したら、止まらない書き方とみなす */
const REQUEST_LIMIT = 25;

export interface Page {
  send: (message: ToPage) => void;
  close: () => void;
}

export interface SessionDeps {
  openPage: (
    config: PageConfig,
    libs: { router: boolean; tailwind: boolean },
    receive: (message: FromPage | { type: "crashed" }) => void,
  ) => Page;
  baseCss: string;
  /** 待ち時間に掛ける数。テストで短くする */
  speed?: number;
}

const LOOP_PROBLEM: Problem = {
  phase: "browser",
  code: "request-loop",
  message: `fetch was called more than ${REQUEST_LIMIT} times`,
  hint: "通信が止まらないので、返事を止めました。通信をuseEffectの中に書き、2つ目の引数に[]を渡すと、はじめの1回だけ動きます。部品にasyncを付けているときは、外します。",
};

const CRASHED: Problem = {
  phase: "browser",
  code: "load-failed",
  message: "Failed to load the runtime",
  hint: "画面を動かすためのファイルを読み込めませんでした。通信を確かめて、「はじめから」を押します。",
};

const firstModes = (apis: readonly LabApi[] = []) => Object.fromEntries(apis.map(({ url, modes }) => [url, modes[0].id]));

export function initialState(sample: ReactSample): ReactLabState {
  return {
    files: sample.files,
    loading: true,
    url: sample.url ?? "/",
    canGoBack: false,
    canGoForward: false,
    text: "",
    html: "",
    seen: [],
    visits: [],
    before: "",
    clicks: [],
    requests: [],
    modes: firstModes(sample.apis),
    problems: [],
    outside: null,
  };
}

/** 履歴の1つ。文書（読み込み直すまでの1つの画面）が同じなら、戻る・進むで読み込み直さない */
interface Entry {
  url: string;
  document: number;
}

/** URL欄に書いた物を、/から始まる形にそろえる。http://localhost:5173/worksのように書いてもよい */
export const normalize = (url: string): string => {
  const text = url.trim().replace(/^(https?:\/\/[^/]*|localhost(:\d*)?(?=\/|$))/i, "");
  return text.startsWith("/") ? text : `/${text}`;
};

export class LabSession {
  private state: ReactLabState;
  private listeners = new Set<(state: ReactLabState) => void>();
  private project: Project | null = null;
  /** いまのコードが組み立てられないときの間違い。画面は前のコードで動くので、開き直してもこれを知らせ続ける */
  private broken: readonly Problem[] = [];
  private page: Page | null = null;
  private entries: Entry[];
  private index = 0;
  private document = 0;
  private counts = new Map<string, number>();
  private timers = new Set<ReturnType<typeof setTimeout>>();

  constructor(
    private sample: ReactSample,
    private deps: SessionDeps,
  ) {
    this.state = initialState(sample);
    this.entries = [{ url: this.state.url, document: 0 }];
  }

  getState = (): ReactLabState => this.state;

  subscribe(listener: (state: ReactLabState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private set(change: Partial<ReactLabState>): void {
    this.state = { ...this.state, ...change };
    this.listeners.forEach((listener) => listener(this.state));
  }

  /** 書き換えたコードを動かす。間違いがあるときは、前の画面を残して知らせる */
  setFiles(files: Files): void {
    const project = buildProject(files);
    if (project.problems.some(({ warning }) => !warning)) {
      this.broken = project.problems;
      this.set({ files, problems: project.problems, loading: false });
      return;
    }
    this.project = project;
    this.broken = [];
    this.set({ files });
    this.load();
  }

  open(url: string, via: VisitVia = "document"): void {
    this.entries = [...this.entries.slice(0, this.index + 1), { url: normalize(url), document: this.document }];
    this.index += 1;
    this.load(via);
  }

  reload(): void {
    this.load("document");
  }

  /** いまの履歴を置き換えて開く */
  private replace(url: string): void {
    this.entries[this.index] = { url: normalize(url), document: this.document };
    this.load("document");
  }

  back = (): void => this.go(-1);
  forward = (): void => this.go(1);

  private go(delta: number): void {
    const target = this.entries[this.index + delta];
    if (!target) return;
    if (target.document === this.document) {
      this.page?.send({ type: "go", delta });
      return;
    }
    this.index += delta;
    this.load("back");
  }

  setMode(api: string, mode: string): void {
    this.set({ modes: { ...this.state.modes, [api]: mode } });
    this.load();
  }

  setLook(css: string): void {
    this.deps.baseCss = css;
    this.page?.send({ type: "look", css });
  }

  close(): void {
    this.leave();
    this.listeners.clear();
  }

  private leave(): void {
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    this.page?.close();
    this.page = null;
    this.counts.clear();
  }

  /** いまのURLを、新しい文書として読み込む。それまでの部品の状態は消える */
  private load(via?: VisitVia): void {
    const { project } = this;
    if (!project) return;
    this.leave();
    this.document += 1;
    const id = this.document;
    this.entries[this.index].document = id;
    const { url } = this.entries[this.index];
    this.set({
      loading: true,
      url,
      ...this.ends(),
      text: "",
      html: "",
      seen: [],
      clicks: [],
      requests: [],
      problems: this.broken.length > 0 ? this.broken : project.problems,
      outside: null,
      ...(via && { visits: [...this.state.visits, { url, via }], before: this.state.text }),
    });
    this.page = this.deps.openPage(
      {
        modules: project.modules,
        entries: this.entries.map((entry) => entry.url),
        index: this.index,
        baseCss: this.deps.baseCss,
        tailwindCss: project.tailwind,
      },
      { router: project.usesRouter, tailwind: project.tailwind !== "" },
      (message) => id === this.document && this.receive(message),
    );
  }

  private ends = () => ({ canGoBack: this.index > 0, canGoForward: this.index < this.entries.length - 1 });

  private receive(message: FromPage | { type: "crashed" }): void {
    const { state } = this;
    switch (message.type) {
      case "screen": {
        const { text, html } = message;
        this.set({ loading: false, text, html, seen: text && state.seen.at(-1) !== text ? [...state.seen, text] : state.seen });
        break;
      }
      case "moved":
        this.moved(message);
        break;
      case "leave":
        if (message.replace) this.replace(message.url);
        else this.open(message.url);
        break;
      case "outside":
        this.set({ outside: message.url });
        break;
      case "click":
        this.set({ clicks: [...state.clicks, message.text], outside: null });
        break;
      case "request":
        this.request(message);
        break;
      case "problem":
        this.set({ loading: false, problems: [...state.problems, explain(message.problem)] });
        break;
      case "crashed":
        this.set({ loading: false, problems: [CRASHED] });
        break;
      default:
    }
  }

  private moved({ url, index, action }: Extract<FromPage, { type: "moved" }>): void {
    const entry = { url, document: this.document };
    if (action === "PUSH") this.entries = [...this.entries.slice(0, index), entry];
    else if (action === "REPLACE") this.entries[index] = entry;
    this.index = index;
    this.set({
      url,
      ...this.ends(),
      visits: [...this.state.visits, { url, via: action === "POP" ? "back" : "link" }],
      before: this.state.text,
      outside: null,
    });
  }

  private request({ id, method, url, body }: Extract<FromPage, { type: "request" }>): void {
    if (this.state.requests.length >= REQUEST_LIMIT) {
      if (!this.state.problems.includes(LOOP_PROBLEM)) this.set({ problems: [...this.state.problems, LOOP_PROBLEM] });
      return;
    }
    const api = this.sample.apis?.find((item) => url.startsWith(item.url));
    const count = (this.counts.get(api?.url ?? url) ?? 0) + 1;
    this.counts.set(api?.url ?? url, count);
    const parsed = parse(body);
    const sent: SentRequest = { id, method, url, body: parsed, ms: api?.delay ?? 0 };
    this.set({ requests: [...this.state.requests, sent] });
    const mode: ApiMode | undefined = api?.modes.find((item) => item.id === this.state.modes[api.url]);
    const answer = mode?.reply({ method, url, body: parsed, count }) ?? { status: 404, json: { message: "Not Found" } };
    const timer = setTimeout(
      () => {
        this.timers.delete(timer);
        const status = answer.offline ? ("offline" as const) : (answer.status ?? 200);
        this.set({ requests: this.state.requests.map((item) => (item.id === id ? { ...item, status } : item)) });
        this.page?.send(status === "offline" ? { type: "offline", id } : { type: "reply", id, status, json: answer.json ?? null });
      },
      sent.ms * (this.deps.speed ?? 1),
    );
    this.timers.add(timer);
  }
}

function parse(body: string | null): unknown {
  if (body === null) return undefined;
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
}
