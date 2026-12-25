import type { PageConfig } from "../runtime/browser/index";
import type {
  FromPage,
  FromServer,
  PageRequest,
  ProjectConfig,
  ResponseHead,
  ToPage,
  ToServer,
} from "../runtime/protocol";
import { compileProject, filesWithBlank, placesOf, sentFiles } from "./compile";
import { makeProblem, type ProblemCode } from "./problems";
import type {
  ApiControl,
  CompiledApp,
  CompiledModule,
  LabState,
  LogEntry,
  MockApi,
  NextSample,
  Problem,
  RequestVia,
} from "./types";

/**
 * 見本1つぶんの進行役。サーバーのまねと画面のあいだを取り次ぎ、URLの履歴・Cookie・記録を持つ。
 * サーバーと画面の開き方は外から受け取るので、テストでも同じ物を動かせる。
 */

export interface Port<M> {
  send: (message: M) => void;
  close: () => void;
}

export interface SessionDeps {
  openServer: (receive: (message: FromServer) => void) => Port<ToServer>;
  openPage: (config: PageConfig, receive: (message: FromPage) => void) => Port<ToPage>;
  /** 模擬環境が足す見た目。あとからsetLookで変えられる */
  baseCss: string;
  /** 数字だけを確かめたいテストで、待ち時間を短くする倍率 */
  speed?: number;
}

const MAX_LOG = 400;
const MAX_REDIRECTS = 10;
const PING_EVERY = 1000;
const HANG_AFTER = 4000;

const EMPTY_DELIVERED: LabState["delivered"] = { html: [], clientFiles: [], browserRuns: {} };

export function initialState(sample: NextSample): LabState {
  return {
    url: sample.url ?? "/",
    status: 0,
    text: "",
    html: "",
    title: "",
    stale: true,
    loading: false,
    files: sample.files,
    places: {},
    log: [],
    visits: [],
    clicks: [],
    problems: [],
    delivered: EMPTY_DELIVERED,
    browserLog: [],
    cookies: {},
    build: null,
    built: null,
    clock: 0,
    restored: false,
    canGoBack: false,
    canGoForward: false,
  };
}

/** 外のAPIのうち、このURLに答える物を探す */
export function findApi(apis: readonly MockApi[], url: string): MockApi | undefined {
  const [path] = url.split("?");
  const matches = (pattern: string) =>
    new RegExp(
      `^${pattern
        .split("*")
        .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
        .join("[^/]+")}$`,
    ).test(path);
  return apis.find((api) => api.url === path) ?? apis.find((api) => matches(api.url));
}

/** ブラウザへ届ける分のファイル。サーバーの部品のコードは入れない */
export function modulesForBrowser(app: CompiledApp): CompiledModule[] {
  const places = placesOf(app);
  return app.modules.flatMap((module) => {
    if (module.directive === "server") return [{ ...module, code: "" }];
    const place = places[module.path];
    const isStyleModule = module.path.endsWith(".module.css");
    return place === "browser" || place === "both" || isStyleModule || module.path.endsWith(".css")
      ? [module]
      : [];
  });
}

/** 名前をURLとして正しい形にする。ドメインから書いた場合は、道だけを取り出す */
export function normalizeUrl(input: string): string {
  const text = input.trim().replace(/^https?:\/\/localhost(:\d+)?/, "").replace(/^localhost(:\d+)?/, "");
  const url = new URL(text.startsWith("/") ? text : `/${text}`, "http://localhost:3000");
  return `${url.pathname}${url.search}${url.hash}`;
}

interface HistoryEntry {
  id: string;
  url: string;
  /** どの文書の中の画面か */
  document: string;
}

export class LabSession {
  private state: LabState;
  private listeners = new Set<(state: LabState) => void>();
  private server: Port<ToServer> | null = null;
  private page: Port<ToPage> | null = null;
  private pageReady = false;
  private held: ToPage[] = [];
  private app: CompiledApp = { modules: [], problems: [] };
  /** 画面とサーバーを動かしているコード。書き換えて組み立てられなくなっても、直すまではこれで動く */
  private running: CompiledApp = this.app;
  /** いまの画面を開いたときのコード */
  private shown: CompiledApp | null = null;
  private config: Extract<FromServer, { type: "configured" }> | null = null;
  /** 設定が決まるのを待って、履歴のいまの場所を開くか */
  private waiting = false;
  /** サーバーへ送って、まだ設定の知らせが届いていないコードの数 */
  private configuring = 0;
  /** いまのサーバーへ送ったコードの数と、そのうち、まだ読み始めた知らせが届いていない数 */
  private projects = 0;
  private unread = 0;
  /** いまのサーバーの記録の番号に足す数。サーバーは、作り直すたびに番号を1から付ける */
  private logOffset = 0;
  /** ビルドしているファイルと、その番号。ビルドしていなければnull */
  private building: { id: number; files: LabState["files"] } | null = null;
  private history: HistoryEntry[] = [];
  private at = -1;
  /** いまの文書へ送った「戻る」「進む」の数 */
  private restores = 0;
  private document = "";
  private documentStarted = 0;
  private count = 0;
  private redirects = 0;
  /** まだ終わっていないリクエスト。値は、画面がその返事を待っているか */
  private pending = new Map<string, boolean>();
  private apiCounts = new Map<string, number>();
  private controls: Record<string, ApiControl>;
  private readonly started = performance.now();
  private timer: ReturnType<typeof setInterval> | undefined;
  private lastPong = 0;
  private closed = false;
  private baseCss: string;
  private notifying = false;

  constructor(
    readonly sample: NextSample,
    private deps: SessionDeps,
  ) {
    this.baseCss = deps.baseCss;
    this.state = initialState(sample);
    this.controls = Object.fromEntries(
      (sample.apis ?? []).map((api) => [api.url, { delay: api.delay, fail: false }]),
    );
  }

  // ---- 様子 ----
  readonly getState = (): LabState => this.state;

  readonly subscribe = (listener: (state: LabState) => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private set(patch: Partial<LabState>): void {
    this.state = { ...this.state, ...patch };
    if (this.notifying) return;
    // 記録は一度にたくさん届くので、まとめて知らせる
    this.notifying = true;
    queueMicrotask(() => {
      this.notifying = false;
      if (!this.closed) for (const listener of this.listeners) listener(this.state);
    });
  }

  private get now(): number {
    return Math.round(performance.now() - this.started);
  }

  private addProblem(problem: Problem): void {
    const { problems } = this.state;
    const same = problems.some(
      (p) => p.code === problem.code && p.file === problem.file && p.line === problem.line && p.message === problem.message,
    );
    if (!same) this.set({ problems: [...problems, problem] });
  }

  /** 画面を作り直すリクエストを送るときと、履歴で戻る・進むとき、前の画面で起きた間違いを片付ける。作り直した画面でも起きれば、返事といっしょにまた届く */
  private forgetProblems(via: RequestVia): void {
    if (via !== "navigation" && via !== "action") return;
    const { problems } = this.state;
    const rest = problems.filter(
      (problem) =>
        this.app.problems.includes(problem) || (via === "action" && (problem.warning === true || problem.phase === "browser")),
    );
    if (rest.length < problems.length) this.set({ problems: rest });
  }

  // ---- 始める・書き換える ----
  start(): void {
    this.setFiles(this.sample.files);
  }

  /** ファイルを入れ替える。next devでは画面も読み込み直し、next buildでは組み立て直すまで変えない */
  setFiles(files: Readonly<Record<string, string>>): void {
    this.set({ files });
    if (filesWithBlank(files).length > 0) {
      this.set({ problems: [] });
      return;
    }
    if (this.sample.mode === "production" && (this.state.build || this.building)) return;
    if (!this.compile(files)) return;
    this.push();
    if (this.sample.mode === "production") this.startBuild();
    else this.load(this.state.url, { replace: this.at >= 0 });
  }

  /** 変換して、組み立ての誤りが無ければtrue */
  private compile(files: Readonly<Record<string, string>>): boolean {
    this.app = compileProject(withAssets(files, this.sample));
    const { modules, problems } = this.app;
    // 読み取れないファイルや、見つからないimportがあると、どちらで動くかを決められない。画面は前のコードで動くので、印も前のままにする
    const unread = problems.some(({ code }) => code === "syntax" || code === "jsx-close" || code === "module-not-found");
    this.set({ problems, stale: true, ...(!unread && { places: placesOf(this.app) }) });
    if (modules.length === 0 || problems.some((problem) => !problem.warning)) return false;
    this.running = this.app;
    return true;
  }

  /** いまのファイルをサーバーへ送る */
  private push(): void {
    if (!this.server) this.openServer();
    const config: ProjectConfig = {
      modules: this.running.modules,
      mode: this.sample.mode ?? "dev",
      assets: this.sample.assets ?? {},
    };
    this.config = null;
    this.configuring++;
    this.projects++;
    this.unread++;
    this.send({ type: "project", config });
  }

  /**
   * ビルドし直す。まだ動かしていない書き換えがあれば、filesで渡す。
   * 前のビルドの途中なら、それをやめて始め直す。終わるまで待たせると、途中で直した間違いを、すぐに試せない
   */
  build(files: LabState["files"] = this.state.files): void {
    const interrupted = this.building !== null;
    this.building = null;
    this.set({ files, build: null, loading: this.isWaiting });
    if (!this.compile(files)) {
      // 組み立てられないコードでも、途中のビルドはやめる。前のコードを送り直すと、サーバーがやめる
      if (interrupted) this.push();
      return;
    }
    this.push();
    this.startBuild();
  }

  private startBuild(): void {
    const id = ++this.count;
    this.building = { id, files: this.state.files };
    this.set({ loading: true });
    this.send({ type: "build", id });
  }

  // ---- サーバー ----
  private openServer(): void {
    this.server = this.deps.openServer((message) => this.fromServer(message));
    this.projects = 0;
    this.unread = 0;
    this.logOffset = this.state.log.at(-1)?.id ?? 0;
    this.lastPong = performance.now();
    this.timer = setInterval(() => this.watch(), PING_EVERY);
    // 新しいサーバーの時計は進んでいないので、表示している分をはじめに渡す
    const { clock } = this.state;
    if (clock > 0) this.send({ type: "clock", seconds: clock });
  }

  private send(message: ToServer): void {
    this.server?.send(message);
  }

  /** 終わらない処理で返事が無くなったら、サーバーを作り直す */
  private watch(): void {
    if (this.pending.size === 0 && !this.waiting && !this.building && this.configuring === 0) {
      this.lastPong = performance.now();
      return;
    }
    this.send({ type: "ping", id: ++this.count });
    if (performance.now() - this.lastPong < HANG_AFTER) return;
    // まだ読み始めていない書き換えがあれば、止まったのは前のコード。新しいサーバーで、書き換えたコードを動かす
    if (this.unread > 0 && this.projects > 1) this.restart();
    else this.crash("server-hang");
  }

  private closeServer(): void {
    this.server?.close();
    clearInterval(this.timer);
    this.server = null;
    this.configuring = 0;
    const cut = [...this.pending.keys()];
    this.pending.clear();
    // もう返事は届かないので、画面で待っているfetchやServer Actionを終わらせる
    for (const id of cut) this.toPage({ type: "failed", id });
  }

  /** サーバーを止める。次に書き換えるか、開き直したときに、新しく始める */
  private crash(code: ProblemCode): void {
    this.waiting = false;
    this.building = null;
    this.addProblem(makeProblem(code));
    this.closeServer();
    this.set({ loading: false });
  }

  /** サーバーを作り直し、待っているページの読み込みとビルドを続ける */
  private restart(): void {
    this.closeServer();
    this.push();
    if (this.building) this.send({ type: "build", id: this.building.id });
    this.set({ loading: this.isWaiting });
  }

  /** 開き直す前のページや、始め直す前のビルドの返事か。ブラウザは、やめたリクエストのCookieも中身も使わない */
  private isStale(message: FromServer): boolean {
    switch (message.type) {
      case "head":
        return !this.pending.has(message.head.id);
      case "html":
      case "flight":
      case "delivered":
      case "end":
        return !this.pending.has(message.id);
      case "built":
        return message.id !== this.building?.id;
      default:
        return false;
    }
  }

  private get isWaiting(): boolean {
    return (this.waiting && this.server !== null) || this.building !== null || [...this.pending.values()].includes(true);
  }

  private fromServer(message: FromServer): void {
    if (this.closed || this.isStale(message)) return;
    switch (message.type) {
      case "reading":
        this.unread--;
        break;
      case "configured":
        // 続けて書き換えたときは、いちばん新しいコードの設定を待つ
        if (--this.configuring > 0) break;
        this.config = message;
        if (this.waiting) this.load(this.state.url, { replace: true });
        break;
      case "crashed":
        this.crash("load-failed");
        break;
      case "pong":
        this.lastPong = performance.now();
        break;
      case "log": {
        const { id, request } = message.entry;
        // 0は、どのリクエストの物でもない行
        const entry = { ...message.entry, id: id + this.logOffset, request: request && request + this.logOffset, at: this.now };
        this.set({ log: [...this.state.log, entry].slice(-MAX_LOG) });
        break;
      }
      case "logged": {
        const id = message.id + this.logOffset;
        this.set({ log: this.state.log.map((entry): LogEntry => (entry.id === id ? { ...entry, ...message.patch } : entry)) });
        break;
      }
      case "problem":
        // 組み立てられないコードの間は、前のコードで起きた間違いを、いまのコードの間違いに混ぜない
        if (this.running === this.app) this.addProblem(message.problem);
        break;
      case "api": {
        // 返事を待つ間にサーバーを作り直しても、番号は同じ所から始まる。頼んだサーバーにだけ返す
        const { server } = this;
        this.answerApi(message, (reply) => server?.send(reply));
        break;
      }
      case "built":
        this.set({ build: message.rows, built: this.building?.files ?? null, loading: false });
        this.building = null;
        if (message.ok) this.load(this.state.url, { replace: this.at >= 0 });
        break;
      case "delivered": {
        const { delivered } = this.state;
        const clientFiles = [...new Set([...delivered.clientFiles, ...sentFiles(this.running, message.files)])];
        if (clientFiles.length !== delivered.clientFiles.length) this.set({ delivered: { ...delivered, clientFiles } });
        break;
      }
      case "head":
        this.takeHead(message.head);
        break;
      case "html":
        if (message.id === this.document) this.takeHtml(message.text);
        this.toPage(message);
        break;
      case "flight":
        this.toPage(message);
        break;
      case "end":
        this.pending.delete(message.id);
        this.set({ loading: this.isWaiting });
        this.toPage(message);
        break;
    }
  }

  private takeHead(head: ResponseHead): void {
    if (head.cookies.length > 0) {
      const cookies = { ...this.state.cookies };
      for (const { name, value } of head.cookies)
        if (value === null) delete cookies[name];
        else cookies[name] = value;
      this.set({ cookies });
    }
    if (head.id !== this.document) {
      this.toPage({ type: "head", head });
      return;
    }
    // 開きかけていた画面の返事。設定が決まれば、履歴のいまの場所を開き直すので、移動先も状態コードも使わない
    if (this.waiting) {
      if (!head.location) this.toPage({ type: "head", head });
      return;
    }
    if (head.location) {
      if (++this.redirects > MAX_REDIRECTS) {
        this.addProblem({
          phase: "browser",
          code: "too-many-redirects",
          message: "ERR_TOO_MANY_REDIRECTS",
          hint: "移動した先でも、また移動させています。移動させないURL（ログインのページなど）を条件から外します。",
        });
        return;
      }
      this.load(head.location, { replace: true, redirected: true });
      return;
    }
    this.redirects = 0;
    this.set({
      status: head.status,
      visits: [...this.state.visits, { url: this.state.url, via: "document", status: head.status }],
    });
    this.toPage({ type: "head", head });
  }

  private takeHtml(text: string): void {
    const { delivered } = this.state;
    const at = Math.round(performance.now() - this.documentStarted);
    this.set({ delivered: { ...delivered, html: [...delivered.html, { at, text }] } });
  }

  // ---- 外のAPI ----
  private answerApi(
    { id, method, url, body }: { id: string; method: string; url: string; body: unknown },
    reply: (message: { type: "reply"; id: string; status: number; json: unknown } | { type: "failed"; id: string }) => void,
  ): void {
    const api = findApi(this.sample.apis ?? [], url);
    if (!api) {
      reply({ type: "failed", id });
      this.addProblem(makeProblem("fetch-failed", url));
      return;
    }
    const { delay, fail } = this.controls[api.url];
    const count = (this.apiCounts.get(api.url) ?? 0) + 1;
    this.apiCounts.set(api.url, count);
    setTimeout(
      () => {
        if (this.closed) return;
        if (fail) {
          reply({ type: "reply", id, status: 500, json: { error: "Internal Server Error" } });
          return;
        }
        const query = Object.fromEntries(new URL(url).searchParams);
        const { status = 200, json } = api.reply(
          { method, url: url.split("?")[0], query, body: parseJson(body) },
          count,
        );
        reply({ type: "reply", id, status, json });
      },
      delay * (this.deps.speed ?? 1),
    );
  }

  setControl(url: string, control: Partial<ApiControl>): void {
    this.controls[url] = { ...this.controls[url], ...control };
  }

  /** キャッシュの期限を試すために、サーバーの時計を進める */
  advance(seconds: number): void {
    this.send({ type: "clock", seconds });
    this.set({ clock: this.state.clock + seconds });
  }

  // ---- 画面 ----
  /** 明るい・暗いテーマが変わったとき、動いている画面の見た目だけを替える */
  setLook(css: string): void {
    this.baseCss = css;
    this.toPage({ type: "look", css });
  }

  private toPage(message: ToPage): void {
    if (!this.page) return;
    if (this.pageReady) this.page.send(message);
    else this.held.push(message);
  }

  /** ページを丸ごと読み込む。indexを渡すと、履歴のその場所へ戻る */
  private load(url: string, options: { replace?: boolean; index?: number; redirected?: boolean } = {}): void {
    const id = `d${++this.count}`;
    const entry: HistoryEntry = { id, url, document: id };
    if (options.index !== undefined) {
      this.at = options.index;
      this.history[this.at] = entry;
    } else if (options.replace && this.at >= 0) this.history[this.at] = entry;
    else {
      this.history = [...this.history.slice(0, this.at + 1), entry];
      this.at = this.history.length - 1;
    }
    this.set({ url, stale: true, ...this.arrows() });
    if (!this.config) {
      // 設定を読み終えた知らせ（configured）が届いたら、そのとき履歴のいまの場所にある画面を開く。読み終える前に止まっていたら、始め直す
      if (!this.server && this.running.modules.length > 0) this.push();
      this.waiting = true;
      this.set({ loading: this.isWaiting });
      return;
    }
    this.waiting = false;
    for (const id of this.pending.keys()) this.send({ type: "abort", id });
    this.pending.clear();
    if (!options.redirected) this.redirects = 0;
    this.document = id;
    this.restores = 0;
    this.page?.close();
    this.pageReady = false;
    this.held = [];
    this.documentStarted = performance.now();
    this.shown = this.running;
    this.set({ restored: false, loading: true, delivered: EMPTY_DELIVERED, problems: this.app.problems });
    const page = this.deps.openPage(
      {
        document: id,
        entry: id,
        url,
        modules: modulesForBrowser(this.running),
        env: this.config.env,
        images: this.config.images,
        assets: this.sample.assets ?? {},
        prefetch: this.sample.mode === "production",
        baseCss: this.baseCss,
        tailwind: tailwindOf(this.running),
      },
      (message) => {
        if (this.page === page) this.fromPage(message);
      },
    );
    this.page = page;
    this.ask({ id, via: "document", method: "GET", url });
  }

  private ask(request: PageRequest): void {
    this.pending.set(request.id, request.via !== "prefetch");
    this.set({ loading: this.isWaiting });
    if (!this.server) {
      this.openServer();
      this.push();
    }
    this.send({
      type: "request",
      request: { headers: {}, ...request, cookies: { ...this.state.cookies } },
    });
  }

  private arrows(): Pick<LabState, "canGoBack" | "canGoForward"> {
    return { canGoBack: this.at > 0, canGoForward: this.at < this.history.length - 1 };
  }

  private fromPage(message: FromPage): void {
    if (this.closed) return;
    const { state } = this;
    switch (message.type) {
      case "ready": {
        this.pageReady = true;
        const { held } = this;
        this.held = [];
        for (const item of held) this.page?.send(item);
        break;
      }
      case "request":
        this.forgetProblems(message.request.via);
        this.ask(message.request);
        break;
      case "dropped":
        if (this.pending.has(message.id)) this.pending.set(message.id, false);
        this.set({ loading: this.isWaiting });
        break;
      case "api":
        this.note("fetch", `${message.method} ${message.url}`);
        this.answerApi(message, (reply) => this.toPage(reply));
        break;
      case "load":
        if (/^[a-z]+:/i.test(message.url)) this.note("console", `${message.url} は、この模擬環境の外のページです`);
        else this.load(message.url, { replace: message.replace });
        break;
      case "moved": {
        // 「戻る」「進む」を押したのと同時に、画面が移り終えていた分は数えない。画面も、このあとで戻る・進む。開き直す前の画面が動いた分も同じ
        if (message.restored < this.restores || this.waiting) break;
        const entry: HistoryEntry = { id: message.entry, url: message.url, document: this.document };
        if (message.replace) this.history[this.at] = entry;
        else {
          this.history = [...this.history.slice(0, this.at + 1), entry];
          this.at++;
        }
        this.set({
          url: message.url,
          restored: false,
          stale: true,
          status: message.status,
          visits: [...state.visits, { url: message.url, via: "navigation", status: message.status }],
          ...this.arrows(),
        });
        break;
      }
      case "history":
        this.go(message.delta);
        break;
      case "status":
        this.set({ status: message.status });
        break;
      case "hydrated":
        this.set({
          delivered: { ...state.delivered, hydratedAt: Math.round(performance.now() - this.documentStarted) },
        });
        break;
      case "ran": {
        const { browserRuns } = state.delivered;
        this.set({
          delivered: {
            ...state.delivered,
            browserRuns: { ...browserRuns, [message.file]: (browserRuns[message.file] ?? 0) + 1 },
          },
        });
        break;
      }
      case "snapshot": {
        const { html, text, title, entry } = message;
        // 移動のあとでも、前の画面を写した知らせが先に届く。書き換えたあとも、ビルドが終わるまでは前の画面が動いている
        const stale = entry !== this.history[this.at]?.id || this.shown !== this.app;
        this.set({ html, text, title, stale });
        break;
      }
      case "click": {
        const failing = Object.values(this.controls).some(({ fail }) => fail);
        this.set({ clicks: [...state.clicks, { text: message.text, hydrated: message.hydrated, failing }].slice(-100) });
        break;
      }
      case "problem":
        // ビルドが終わるまでは、サーバーが新しいコードで動いていても、画面は前のコードのまま
        if (this.shown === this.app) this.addProblem(message.problem);
        break;
      case "console":
        this.note("console", message.text);
        break;
      case "crashed":
        this.crash("load-failed");
        break;
    }
  }

  private note(kind: "console" | "fetch", text: string): void {
    this.set({ browserLog: [...this.state.browserLog, { at: this.now, kind, text }].slice(-100) });
  }

  // ---- 小さなブラウザの操作 ----
  open(url: string): void {
    this.load(normalizeUrl(url));
  }

  reload(): void {
    this.load(this.state.url, { replace: true });
  }

  private go(delta: number): void {
    const index = this.at + delta;
    const target = this.history[index];
    if (!target) return;
    if (target.document !== this.document) {
      this.load(target.url, { index });
      return;
    }
    this.forgetProblems("navigation");
    this.at = index;
    this.toPage({ type: "restore", id: ++this.restores, entry: target.id, url: target.url });
    this.set({ url: target.url, restored: true, stale: true, ...this.arrows() });
  }

  back(): void {
    this.go(-1);
  }

  forward(): void {
    this.go(1);
  }

  close(): void {
    this.closed = true;
    clearInterval(this.timer);
    this.server?.close();
    this.page?.close();
    this.listeners.clear();
  }
}

const TAILWIND = "/vendor/tailwindcss-browser-4.3.2.global.js";

/** globals.cssで@import "tailwindcss"と書いた見本だけ、Tailwindを読み込む */
function tailwindOf({ modules }: CompiledApp): PageConfig["tailwind"] {
  const css = modules.flatMap((module) => module.tailwind ?? []);
  return css.length > 0 ? { script: TAILWIND, css: css.join("\n") } : null;
}

function parseJson(body: unknown): unknown {
  if (typeof body !== "string") return body;
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
}

/** public/の画像を、importで読み込めるようにする */
function withAssets(files: Readonly<Record<string, string>>, { assets = {} }: NextSample): Record<string, string> {
  const added = Object.entries(assets).map(([src, { width, height }]) => [
    `public${src}.json`,
    JSON.stringify({ default: { src, width, height }, __esModule: true }),
  ]);
  return { ...files, ...Object.fromEntries(added) };
}
