import type {
  AnchorHTMLAttributes,
  ComponentType,
  ErrorInfo,
  FormHTMLAttributes,
  MouseEvent,
  ReactNode,
} from "react";
import { imageAttributes, type ImageConfig, type ImageProps } from "../core/image";
import { makeProblem } from "../core/problems";
import type { Params } from "../core/routes";
import type { Problem } from "../core/types";
import {
  digestOf,
  httpError,
  readHttpStatus,
  readRedirect,
  redirectError,
  reviveError,
  searchBailout,
} from "./errors";
import type { JsxRuntime, ReactLib } from "./libs";
import { asModule, type ModuleExports } from "./modules";
import type { Fallback, PayloadSegment, RoutePayload } from "./protocol";

/**
 * ブラウザで動く側の部品（画面の入れ替え、<Link>、useRouterなど）。
 * はじめのHTMLを作るときはサーバーのまねが、そのあとは画面のiframeが、同じ物を使う。
 */

export interface RouterState {
  url: string;
  params: Params;
  segs: PayloadSegment[];
  /** 前もって作っている画面か。URLの?より後ろは、開かれるまで決まらない */
  isPrerender?: boolean;
  /** どの移動で出す画面か。サーバーでは使わない */
  entry?: string;
}

export const stateOf = (payload: RoutePayload, prev?: RouterState): RouterState => ({
  url: payload.u,
  params: payload.p,
  segs: [...(prev?.segs.slice(0, payload.from) ?? []), ...payload.segs],
});

export interface Navigation {
  push: (href: string, options?: { scroll?: boolean }) => void;
  replace: (href: string, options?: { scroll?: boolean }) => void;
  refresh: () => void;
  back: () => void;
  forward: () => void;
  prefetch: (href: string) => void;
}

export interface ClientEnv {
  React: ReactLib;
  JsxRuntime: JsxRuntime;
  router: Navigation;
  /** 画面を取り直し、届いた画面への入れ替えと同時に、resetを呼ぶ。サーバーでは呼ばれない */
  retry?: (reset: () => void) => void;
  imageConfig: () => ImageConfig;
  /** はじめのHTMLで、not-foundかerrorに置き換えた場所 */
  fallback: () => Fallback | null;
  /** 状態を外から変える手段を受け取る。サーバーでは呼ばれない */
  onRouter?: (set: (next: RouterState) => void) => void;
  /** 画面が替わり終わった。サーバーでは呼ばれない */
  onShown?: (state: RouterState) => void;
  /** refreshで取り直している途中なら、新しい木を画面に渡し終えるまでの約束。サーバーでは呼ばれない */
  refreshing?: () => Promise<void> | null;
  onProblem: (problem: Problem) => void;
  /** 画面に入ったリンクの先を、前もって取りに行くか */
  prefetchLinks: () => boolean;
  /** 学習者の部品に、動いた記録を挟む */
  componentOf: (component: unknown) => unknown;
  isServer: boolean;
}

const pathOf = (url: string) => url.split(/[?#]/)[0];
const searchOf = (url: string) => /\?([^#]*)/.exec(url)?.[1] ?? "";

/** 相対の書き方（#top、?page=2、../）を、いまのURLから道に直す */
export function resolveHref(href: string, current: string): string {
  const url = new URL(href, new URL(current, "http://localhost:3000"));
  return url.origin === "http://localhost:3000"
    ? `${url.pathname}${url.search}${url.hash}`
    : url.href;
}

const isExternal = (href: string) => /^[a-z][\w+.-]*:/i.test(href);

type Href = string | { pathname?: string; query?: Record<string, string>; hash?: string };

function hrefText(href: Href): string {
  if (typeof href === "string") return href;
  const query = new URLSearchParams(href.query).toString();
  return `${href.pathname ?? ""}${query && `?${query}`}${href.hash ?? ""}`;
}

export function createClientParts(env: ClientEnv) {
  const { React, JsxRuntime } = env;
  const { jsx } = JsxRuntime;
  const h = (type: unknown, props: object, ...children: ReactNode[]) =>
    jsx(type, children.length === 0 ? props : { ...props, children: children.length === 1 ? children[0] : children });

  const RouterContext = React.createContext<RouterState | null>(null);
  const LevelContext = React.createContext(0);
  const TemplateContext = React.createContext<ReactNode>(null);

  const useRouterState = (): RouterState => {
    const state = React.useContext(RouterContext);
    if (!state) throw new Error("invariant expected app router to be mounted");
    return state;
  };

  /** URLが変わったら、受け止めたエラーを忘れて表示し直す境目 */
  abstract class Boundary<P extends { path: string }, T> extends React.Component<
    P,
    { caught: T | null; path: string }
  > {
    static getDerivedStateFromProps(
      props: { path: string },
      state: { path: string },
    ) {
      return props.path === state.path
        ? null
        : { caught: null, path: props.path };
    }
  }

  interface HttpProps {
    path: string;
    level: number;
    pages: Partial<Record<"404" | "403" | "401", ReactNode>>;
    children?: ReactNode;
  }

  class HttpBoundary extends Boundary<HttpProps, number> {
    constructor(props: HttpProps) {
      super(props);
      const initial = env.fallback();
      this.state = {
        path: props.path,
        caught:
          initial?.kind === "http" && initial.level === props.level
            ? initial.status
            : null,
      };
    }
    static getDerivedStateFromError(error: unknown) {
      const status = readHttpStatus(digestOf(error));
      if (status === null) throw error;
      return { caught: status };
    }
    render() {
      const { caught } = this.state;
      const { pages, children } = this.props;
      if (caught === null) return children;
      const page = pages[String(caught) as keyof typeof pages];
      if (page === undefined) throw httpError(caught as 404);
      return h(React.Fragment, {}, h("meta", { name: "robots", content: "noindex" }), page);
    }
  }

  class RedirectBoundary extends Boundary<
    { path: string; children?: ReactNode },
    string
  > {
    state = { path: this.props.path, caught: null as string | null };
    static getDerivedStateFromError(error: unknown) {
      const digest = digestOf(error);
      if (!readRedirect(digest)) throw error;
      return { caught: digest };
    }
    componentDidUpdate() {
      const target = readRedirect(this.state.caught ?? "");
      if (target) env.router[target.type](target.url);
    }
    componentDidMount() {
      this.componentDidUpdate();
    }
    render() {
      return this.state.caught ? null : this.props.children;
    }
  }

  interface ErrorViewProps {
    error: Error & { digest?: string };
    reset: () => void;
    retry: () => void;
    unstable_retry: () => void;
  }

  interface ErrorProps {
    path: string;
    level: number;
    view: ComponentType<ErrorViewProps>;
    children?: ReactNode;
  }

  class ErrorBoundary extends Boundary<ErrorProps, Error> {
    constructor(props: ErrorProps) {
      super(props);
      const initial = env.fallback();
      this.state = {
        path: props.path,
        caught:
          initial?.kind === "error" && initial.level === props.level
            ? reviveError(Object.assign(new Error(), { digest: initial.digest }))
            : null,
      };
    }
    static getDerivedStateFromError(error: unknown) {
      const digest = digestOf(error);
      if (readRedirect(digest) || readHttpStatus(digest) !== null) throw error;
      return { caught: reviveError(error) };
    }
    componentDidCatch(_error: Error, _info: ErrorInfo) {}
    forget = () => this.setState({ caught: null });
    /** 取り直している途中なら、届くまでエラーの画面のまま待つ。先に忘れると、古い画面が同じエラーをもう一度投げる */
    reset = () => {
      const refreshing = env.refreshing?.();
      if (refreshing) void refreshing.then(() => React.startTransition(this.forget));
      else this.forget();
    };
    retry = () => env.retry?.(this.forget);
    render() {
      const { caught } = this.state;
      if (!caught) return this.props.children;
      return h(this.props.view, {
        error: caught,
        reset: this.reset,
        retry: this.retry,
        unstable_retry: this.retry,
      });
    }
  }

  /** error.tsxが無いときに、Next.jsが出す画面 */
  function DefaultError({ error }: ErrorViewProps) {
    return h(
      "html",
      { id: "__next_error__" },
      h("head", {}),
      h(
        "body",
        {},
        h("h1", {}, "This page couldn’t load"),
        // 番号（digest）が付くのは、サーバーの部品で起きたエラーだけ
        h("p", {}, error.digest ? "A server error occurred. Reload to try again." : "Reload to try again, or go back."),
        error.digest && h("p", {}, `ERROR ${error.digest}`),
      ),
    );
  }

  function Router({ initial }: { initial: RouterState }) {
    const [state, setState] = React.useState(initial);
    if (!env.isServer) env.onRouter?.(setState);
    React.useEffect(() => env.onShown?.(state), [state]);
    const { segs, url } = state;
    const path = pathOf(url);
    return h(
      RouterContext.Provider,
      { value: state },
      h(
        ErrorBoundary,
        { path, level: -1, view: DefaultError },
        h(
          RedirectBoundary,
          { path },
          h(
            HttpBoundary,
            { path, level: -1, pages: {} },
            h(LevelContext.Provider, { value: 0, key: segs[0].k }, segs[0].node),
          ),
        ),
      ),
    );
  }

  interface OutletProps {
    /** この区切りの番号。中には、次の番号の区切りを置く */
    level: number;
    error?: ComponentType<ErrorViewProps>;
    loading?: ReactNode;
    notFound?: ReactNode;
    forbidden?: ReactNode;
    unauthorized?: ReactNode;
    template?: ReactNode;
  }

  /** layoutのchildrenの中身。template → error → loading → not-foundの順に包む */
  function Outlet(props: OutletProps) {
    const { level, error, loading, template } = props;
    const { segs, url } = useRouterState();
    const seg = segs[level + 1];
    if (!seg) return null;
    const path = pathOf(url);
    let node = h(LevelContext.Provider, { value: level + 1 }, seg.node) as ReactNode;
    const pages = {
      ...(props.notFound !== undefined && { "404": props.notFound }),
      ...(props.forbidden !== undefined && { "403": props.forbidden }),
      ...(props.unauthorized !== undefined && { "401": props.unauthorized }),
    };
    if (Object.keys(pages).length > 0)
      node = h(HttpBoundary, { path, level, pages }, node);
    if (loading !== undefined)
      node = h(React.Suspense, { fallback: loading }, node);
    if (error) node = h(ErrorBoundary, { path, level, view: error }, node);
    if (template !== undefined)
      return h(TemplateContext.Provider, { value: node, key: seg.k }, template);
    return h(React.Fragment, { key: seg.k }, node);
  }

  /** template.tsxのchildrenの中身 */
  function TemplateChildren() {
    return React.useContext(TemplateContext);
  }

  interface LinkProps
    extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
    href: Href;
    replace?: boolean;
    scroll?: boolean;
    prefetch?: boolean | null | "auto";
    onNavigate?: (event: { preventDefault: () => void }) => void;
    children?: ReactNode;
  }

  function Link(props: LinkProps) {
    const { href, replace, scroll, prefetch, onNavigate, onClick, ...rest } = props;
    const { url } = useRouterState();
    const ref = React.useRef<HTMLAnchorElement>(null);
    const target = resolveHref(hrefText(href), url);
    const eager = prefetch !== false && env.prefetchLinks();
    React.useEffect(() => {
      if (!eager || !ref.current || isExternal(target)) return;
      if (typeof IntersectionObserver === "undefined") {
        env.router.prefetch(target);
        return;
      }
      const observer = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        env.router.prefetch(target);
      });
      observer.observe(ref.current);
      return () => observer.disconnect();
    }, [eager, target]);
    const child = rest.children;
    if (React.isValidElement(child) && child.type === "a")
      env.onProblem(makeProblem("link-child"));
    return h("a", {
      ...rest,
      ref,
      href: hrefText(href),
      onClick: (event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
        const modified =
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
        if (event.defaultPrevented || modified || rest.target === "_blank" || isExternal(target))
          return;
        event.preventDefault();
        let stopped = false;
        onNavigate?.({ preventDefault: () => (stopped = true) });
        if (!stopped) env.router[replace ? "replace" : "push"](target, { scroll });
      },
    });
  }

  function Image(props: ImageProps) {
    if (props.alt === undefined)
      env.onProblem(makeProblem("image-alt", String(props.src)));
    return h("img", imageAttributes(props, env.imageConfig()));
  }

  /** next/form。検索のような、GETのフォームをURLの移動にする */
  function Form({
    action,
    replace,
    scroll,
    ...rest
  }: Omit<FormHTMLAttributes<HTMLFormElement>, "action"> & {
    action: string | ((data: FormData) => void);
    replace?: boolean;
    scroll?: boolean;
  }) {
    if (typeof action === "function") return h("form", { ...rest, action });
    return h("form", {
      ...rest,
      action,
      onSubmit: (event: React.FormEvent<HTMLFormElement>) => {
        rest.onSubmit?.(event as never);
        if (event.defaultPrevented) return;
        event.preventDefault();
        const query = new URLSearchParams();
        for (const [key, value] of new FormData(event.currentTarget))
          query.append(key, String(value));
        env.router[replace ? "replace" : "push"](`${action}?${query}`, { scroll });
      },
    });
  }

  /** ssr: falseの部品は、ブラウザで動き始めてから表示する */
  function dynamic(
    load: () => Promise<{ default: ComponentType } | ComponentType>,
    options: { ssr?: boolean; loading?: ComponentType } = {},
  ) {
    const Lazy = React.lazy(async () => {
      const found = await load();
      const component = typeof found === "function" ? found : found.default;
      return { default: env.componentOf(component) as ComponentType };
    });
    return function Dynamic(props: object) {
      const [mounted, setMounted] = React.useState(options.ssr !== false);
      React.useEffect(() => setMounted(true), []);
      const wait = options.loading ? h(options.loading, {}) : null;
      return mounted
        ? h(React.Suspense, { fallback: wait }, h(Lazy, props))
        : wait;
    };
  }

  const segmentsBelow = (state: RouterState, level: number): string[] =>
    state.segs
      .slice(level + 1)
      .map((seg) => seg.n)
      .filter((name) => name && !/^\(.+\)$/.test(name))
      .map((name) => {
        const param = /^\[{1,2}(?:\.{3})?(\w+)\]{1,2}$/.exec(name)?.[1];
        return param ? [state.params[param]].flat().join("/") : name;
      });

  const navigation = asModule({
    useRouter: () => {
      useRouterState();
      return env.router;
    },
    usePathname: () => pathOf(useRouterState().url),
    useSearchParams: () => {
      const { url, isPrerender } = useRouterState();
      if (isPrerender) throw searchBailout();
      return React.useMemo(() => new URLSearchParams(searchOf(url)), [url]);
    },
    useParams: () => useRouterState().params,
    useSelectedLayoutSegments: () =>
      segmentsBelow(useRouterState(), React.useContext(LevelContext)),
    useSelectedLayoutSegment: () =>
      segmentsBelow(useRouterState(), React.useContext(LevelContext))[0] ?? null,
    redirect: (url: string, type: "push" | "replace" = "replace") => {
      throw redirectError(url, type, 307);
    },
    permanentRedirect: (url: string) => {
      throw redirectError(url, "replace", 308);
    },
    notFound: () => {
      throw httpError(404);
    },
    forbidden: () => {
      throw httpError(403);
    },
    unauthorized: () => {
      throw httpError(401);
    },
    RedirectType: { push: "push", replace: "replace" },
  });

  const modules: Record<string, ModuleExports> = {
    "next/navigation": navigation,
    "next/link": asModule({ default: Link }),
    "next/image": asModule({ default: Image }),
    "next/form": asModule({ default: Form }),
    "next/dynamic": asModule({ default: dynamic }),
    "next/script": asModule({ default: () => null }),
    "nextlab/outlet": { Outlet, TemplateChildren },
  };

  return { Router, modules, DefaultError };
}

export type ClientParts = ReturnType<typeof createClientParts>;
