import type { ReactNode } from "react";
import { LabError } from "../../core/problems";
import {
  segmentKey,
  type Params,
  type RouteMatch,
  type Segment,
  type SpecialFile,
} from "../../core/routes";
import type { JsxRuntime, ReactLib } from "../libs";
import type { Layer, ModuleExports } from "../modules";
import type { PayloadSegment, RoutePayload } from "../protocol";
import type { Recorder, Scope } from "./context";
import { runIn, track } from "./context";
import { asPageProps } from "./data";
import { addMetadata, metadataTags, type Metadata, type ResolvedMetadata } from "./metadata";

/** URLに合ったファイルを、layoutからpageまで順に重ねる */

export interface TreeDeps {
  React: ReactLib;
  JsxRuntime: JsxRuntime;
  layer: Layer;
  recorder: Recorder;
  /** ブラウザ側の部品（Outlet）への参照 */
  outlet: { Outlet: unknown; TemplateChildren: unknown };
  params: (scope: Scope, params: Params) => Promise<Params>;
  searchParams: (scope: Scope) => Promise<object>;
  /** そのファイルが使うフォントのCSS */
  fontCss: (file: string) => string | undefined;
}

/** not-found.tsxなどが無いときに、Next.jsが出す文 */
const DEFAULT_PAGES = {
  401: "You're not authorized to access this page.",
  403: "This page could not be accessed.",
  404: "This page could not be found.",
} as const;

export function createTree(deps: TreeDeps) {
  const { React, JsxRuntime, layer, recorder, outlet } = deps;
  const { Fragment } = JsxRuntime;
  const jsx = (type: unknown, props: object, key?: string) =>
    JsxRuntime.jsx(layer.componentOf(type), props, key);

  /** そのファイルから読み込まれるCSSとフォントを、読み込む順に集める。フォントは動かすまで決まらないので、componentInのあとに呼ぶ */
  function cssOf(paths: readonly string[]): { path: string; css: string }[] {
    const found = new Map<string, string>();
    const seen = new Set<string>();
    const visit = (path: string) => {
      if (seen.has(path)) return;
      seen.add(path);
      const module = layer.files.get(path);
      if (!module) return;
      for (const dep of Object.values(module.deps)) visit(dep);
      const css = module.css ?? deps.fontCss(path);
      if (css !== undefined) found.set(path, css);
    };
    paths.forEach(visit);
    return [...found].map(([path, css]) => ({ path, css }));
  }

  function withStyles(node: ReactNode, files: readonly string[]): ReactNode {
    const sheets = cssOf(files);
    if (sheets.length === 0) return node;
    return jsx(Fragment, {
      children: [
        ...sheets.map(({ path, css }) =>
          jsx("style", { href: path, precedence: "next", children: css }, path),
        ),
        jsx(Fragment, { children: node }, "content"),
      ],
    });
  }

  function componentIn(path: string, route: string): unknown {
    const { default: component } = layer.load(path);
    const isReference = typeof component === "object" && component !== null && "$$typeof" in component;
    if (typeof component !== "function" && !isReference)
      throw Object.assign(new LabError("no-default-export", route), {
        where: { file: path },
      });
    return component;
  }

  function elementOf(segment: Segment, role: SpecialFile, route: string, props: object = {}): ReactNode {
    const file = segment.files[role];
    return file ? jsx(componentIn(file, `${route}/${role}`), props) : undefined;
  }

  function folderNode(segment: Segment, level: number, scope: Scope, params: Params, route: string): ReactNode {
    const { files } = segment;
    const errorView = files.error ? componentIn(files.error, `${route}/error`) : undefined;
    // いちばん外側だけは、ファイルが無くても既定の画面を持つ
    const fallbackFor = (status: keyof typeof DEFAULT_PAGES) =>
      level === 0 ? defaultPage(status) : undefined;
    const inner = jsx(outlet.Outlet, {
      level,
      notFound: elementOf(segment, "not-found", route) ?? fallbackFor(404),
      forbidden: elementOf(segment, "forbidden", route) ?? fallbackFor(403),
      unauthorized: elementOf(segment, "unauthorized", route) ?? fallbackFor(401),
      loading: elementOf(segment, "loading", route),
      error: errorView,
      template: files.template
        ? jsx(componentIn(files.template, `${route}/template`), {
            children: jsx(outlet.TemplateChildren, {}),
          })
        : undefined,
    });
    const own = Object.values(files);
    if (!files.layout) return withStyles(inner, own);
    const layout = componentIn(files.layout, `${route}/layout`);
    return withStyles(jsx(layout, { children: inner, params: deps.params(scope, params) }), own);
  }

  /** その区切りまでの、動的な値だけを渡す */
  function paramsUpTo(segments: readonly Segment[], index: number, params: Params): Params {
    const names = segments.slice(0, index + 1).map((s) => s.param);
    return Object.fromEntries(Object.entries(params).filter(([key]) => names.includes(key)));
  }

  const propsOf = (scope: Scope, params: Params) =>
    asPageProps({ params: deps.params(scope, params), searchParams: deps.searchParams(scope) });

  /** metadataを、上のlayoutから順に重ねる。generateMetadataが無ければ、その場で決まる */
  function metadataOf(files: readonly string[], scope: Scope, params: Params): ReactNode {
    const parts = files.map((file) => ({ file, exports: layer.load(file) }));
    const own = ({ file, exports }: { file: string; exports: ModuleExports }, parent: ResolvedMetadata) => {
      const make = exports.generateMetadata;
      if (typeof make !== "function") return (exports.metadata ?? {}) as Metadata;
      const inner: Scope = { ...scope, file, name: "generateMetadata" };
      const end = recorder.here(inner, { kind: "metadata" });
      const made = runIn(inner, () =>
        make(propsOf(inner, params), Promise.resolve(parent)),
      ) as Metadata | Promise<Metadata>;
      return Promise.resolve(made).finally(() => end());
    };
    if (!parts.some(({ exports }) => typeof exports.generateMetadata === "function")) {
      const done: ResolvedMetadata[] = [];
      for (const part of parts) addMetadata(done, files, own(part, done.at(-1) ?? {}) as Metadata);
      return metadataTags(done.at(-1) ?? {}, JsxRuntime);
    }
    const Meta = async () => {
      const done: ResolvedMetadata[] = [];
      for (const part of parts)
        addMetadata(done, files, await track(Promise.resolve(own(part, done.at(-1) ?? {})), scope));
      return metadataTags(done.at(-1) ?? {}, JsxRuntime);
    };
    return JsxRuntime.jsx(React.Suspense, { fallback: null, children: JsxRuntime.jsx(Meta, {}) });
  }

  /** fromは、ブラウザがすでに持っている区切りの目印。そろっている分は作り直さない */
  function pagePayload(match: RouteMatch, scope: Scope, url: string, from: readonly string[] = []): RoutePayload {
    const { route, params } = match;
    const { segments } = route;
    const keys = segments.map((segment) => segmentKey(segment, params));
    let start = 0;
    while (start < keys.length && keys[start] === from[start]) start++;
    const label = route.pattern === "/" ? "" : route.pattern;
    const segs: PayloadSegment[] = segments.slice(start).map((segment, i) => ({
      k: keys[start + i],
      n: segment.name,
      node: folderNode(segment, start + i, scope, paramsUpTo(segments, start + i, params), label),
    }));
    const Page = componentIn(route.file, `${label}/page`);
    const layouts = segments.flatMap((s) => s.files.layout ?? []);
    segs.push({
      k: `${keys.at(-1)}/page`,
      n: "",
      node: withStyles(
        jsx(Fragment, {
          children: [
            jsx(Page, propsOf(scope, params), "page"),
            jsx(Fragment, { children: metadataOf([...layouts, route.file], scope, params) }, "meta"),
          ],
        }),
        [route.file],
      ),
    });
    return { u: url, p: params, s: 200, from: start, segs };
  }

  /** どのページにも合わないURL。app/not-found.tsxか、Next.jsの既定の画面を出す */
  function missingPayload(root: Segment, scope: Scope, url: string, from: readonly string[] = []): RoutePayload {
    const key = segmentKey(root, {});
    const kept = from[0] === key;
    const custom = elementOf(root, "not-found", "/_not-found");
    const segs: PayloadSegment[] = kept ? [] : [{ k: key, n: "", node: folderNode({ ...root, files: { ...root.files, "not-found": undefined } }, 0, scope, {}, "/_not-found") }];
    segs.push({
      k: "/_not-found/page",
      n: "",
      node: withStyles(
        jsx(Fragment, {
          children: [
            jsx("meta", { name: "robots", content: "noindex" }, "robots"),
            jsx(Fragment, { children: custom ?? defaultPage(404) }, "page"),
          ],
        }),
        root.files["not-found"] ? [root.files["not-found"]] : [],
      ),
    });
    return { u: url, p: {}, s: 404, from: kept ? 1 : 0, segs };
  }

  function defaultPage(status: keyof typeof DEFAULT_PAGES): ReactNode {
    const text = DEFAULT_PAGES[status];
    return jsx(Fragment, {
      children: [
        jsx("title", { children: `${status}: ${text}` }, "title"),
        jsx("h1", { children: status }, "status"),
        jsx("p", { children: text }, "text"),
      ],
    });
  }

  return { pagePayload, missingPayload };
}

export type Tree = ReturnType<typeof createTree>;

/** 投げられたエラーを、どの区切りのOutletが受け止めるか。無ければ-1 */
export function boundaryLevel(
  segments: readonly Segment[],
  role: "error" | "not-found" | "forbidden" | "unauthorized",
  thrownBy: string | undefined,
): number {
  // layout自身が投げたときは、それより外側の区切りが受け止める
  const at = segments.findIndex((s) => s.files.layout && s.files.layout === thrownBy);
  const inside = at === -1 ? segments.length : at;
  for (let level = inside - 1; level >= 0; level--)
    if (segments[level].files[role]) return level;
  // errorのほかは、いちばん外側に既定の画面がある
  return role === "error" || inside === 0 ? -1 : 0;
}
