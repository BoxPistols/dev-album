import type { CompiledModule } from "../core/types";
import type { JsxRuntime, ReactLib } from "./libs";

/** 変換したファイルを動かし、importどうしをつなぐ。サーバーとブラウザの両方で使う */

export type ModuleExports = Record<string, unknown>;

export interface ComponentInfo {
  file: string;
  name: string;
}

export interface JsxSource {
  fileName: string;
  lineNumber: number;
}

export interface LayerOptions {
  React: ReactLib;
  JsxRuntime: JsxRuntime;
  /** プロジェクトの外の部品（next/linkなど）。fromは、読み込んでいるファイル */
  external: (spec: string, from: string) => ModuleExports | undefined;
  /** ファイルを動かすときに渡す名前（fetch、processなど） */
  globals: (file: string) => Record<string, unknown>;
  /** ファイルの中身を動かさずに、代わりの物を返す（境目のファイル） */
  replace?: (module: CompiledModule) => ModuleExports | undefined;
  /** 動かしたあとに、exportした物へ手を加える */
  finish?: (module: CompiledModule, exports: ModuleExports) => void;
  /** 部品を呼び出すときに、記録などを挟む */
  wrap: (component: Component, info: ComponentInfo) => Component;
  onMissingKey: (source: JsxSource) => void;
  /** 要素を作るたびに呼ばれる */
  onElement?: (type: unknown, props: object, source: JsxSource) => void;
}

export type Component = (props: object, ref?: unknown) => unknown;

const FRAME = /nextlab:\/\/(.+?\.(?:tsx|ts|jsx|js|mjs)):(\d+)/;
/** new Functionが足す行の数 */
const HEADER_LINES = 2;

/** エラーの起きたファイルと行。学習者のファイルが出てこなければnull */
export function whereOf(error: unknown): { file: string; line: number } | null {
  const stack = error instanceof Object && "stack" in error ? error.stack : "";
  const at = FRAME.exec(String(stack));
  return at && { file: at[1], line: Math.max(1, Number(at[2]) - HEADER_LINES) };
}

export class Layer {
  private modules = new Map<string, CompiledModule>();
  private loaded = new Map<string, { exports: ModuleExports }>();
  private components = new WeakMap<object, ComponentInfo>();
  private wrapped = new WeakMap<object, Component>();
  private keyless = new WeakMap<object, JsxSource>();
  private reported = new Set<string>();

  constructor(private options: LayerOptions) {}

  get files(): ReadonlyMap<string, CompiledModule> {
    return this.modules;
  }

  /** ファイルの見分け。代わりの物を返しているファイルは、その形（指示とexportの名前）だけを比べる */
  private shapeOf(module: CompiledModule | undefined): string {
    if (!module) return "";
    const { code, deps, directive, exports } = module;
    return JSON.stringify(this.options.replace?.(module) ? [directive, exports] : [code, deps]);
  }

  /**
   * ファイルを入れ替える。変わったファイルと、それを読み込んでいるファイルだけを動かし直す。
   * これまでに動かしたファイルが変わっていればtrueを返す。
   */
  update(modules: readonly CompiledModule[]): boolean {
    const next = new Map(modules.map((m) => [m.path, m]));
    const changed = new Set<string>();
    for (const path of new Set([...this.modules.keys(), ...next.keys()]))
      if (this.shapeOf(this.modules.get(path)) !== this.shapeOf(next.get(path)))
        changed.add(path);
    for (let grew = true; grew; ) {
      grew = false;
      for (const { path, deps } of next.values()) {
        if (changed.has(path)) continue;
        if (Object.values(deps).some((dep) => changed.has(dep))) {
          changed.add(path);
          grew = true;
        }
      }
    }
    const wasLoaded = [...changed].filter((path) => this.loaded.delete(path));
    this.modules = next;
    this.reported.clear();
    return wasLoaded.length > 0;
  }

  /** 知らせたkeyの付け忘れを忘れ、まだ直っていなければもう一度知らせる */
  forgetReported(): void {
    this.reported.clear();
  }

  has(path: string): boolean {
    return this.modules.has(path);
  }

  infoOf(component: unknown): ComponentInfo | undefined {
    return typeof component === "function"
      ? this.components.get(component)
      : undefined;
  }

  load(path: string): ModuleExports {
    const done = this.loaded.get(path);
    if (done) return done.exports;
    const module = this.modules.get(path);
    if (!module) throw new Error(`Module not found: ${path}`);
    const replaced = this.options.replace?.(module);
    const holder = { exports: replaced ?? {} };
    this.loaded.set(path, holder);
    if (replaced) return replaced;
    try {
      this.run(module, holder);
    } catch (error) {
      this.loaded.delete(path);
      throw error;
    }
    return holder.exports;
  }

  private run(module: CompiledModule, holder: { exports: ModuleExports }): void {
    const { path } = module;
    if (path.endsWith(".css") && !module.code) return;
    const scope: Record<string, unknown> = {
      ...this.options.globals(path),
      module: holder,
      exports: holder.exports,
      require: (spec: string) => this.require(module, spec),
      $components: (named: Record<string, () => unknown>) => {
        for (const [name, read] of Object.entries(named))
          this.name(read(), { file: path, name });
      },
    };
    const names = Object.keys(scope);
    // 渡す名前（locationなど）と同じ名前の変数を、ファイルのいちばん上に書けるように、内側の関数に入れる
    const run = new Function(
      ...names,
      `(function () {${module.code}\n})();\n//# sourceURL=nextlab://${path}`,
    );
    run(...names.map((name) => scope[name]));
    const base = path.split("/").pop()?.replace(/\.\w+$/, "") ?? path;
    this.name(holder.exports.default, { file: path, name: base });
    this.options.finish?.(module, holder.exports);
  }

  /** 部品に、記録に出す名前を付ける。先に付いた名前を優先する */
  name(value: unknown, info: ComponentInfo): void {
    if (typeof value === "function" && !this.components.has(value))
      this.components.set(value, info);
  }

  private require(from: CompiledModule, spec: string): unknown {
    if (spec === "react/jsx-dev-runtime" || spec === "react/jsx-runtime")
      return this.jsxRuntime;
    const path = from.deps[spec];
    if (path) return this.load(path);
    const external = this.options.external(spec, from.path);
    if (external) return external;
    throw new Error(`Module not found: Can't resolve '${spec}'`);
  }

  /** 部品を呼び出す形にする。同じ部品には、いつも同じ物を返す（状態を保つため） */
  componentOf(type: unknown): unknown {
    if (typeof type !== "function") return type;
    const info = this.components.get(type);
    // クラスの部品は、呼び出し方が違うのでそのまま使う
    if (!info || type.prototype?.isReactComponent) return type;
    let made = this.wrapped.get(type);
    if (!made) {
      made = this.options.wrap(type as Component, info);
      this.wrapped.set(type, made);
    }
    return made;
  }

  element(type: unknown, props: object): unknown {
    return this.options.JsxRuntime.jsx(this.componentOf(type), props);
  }

  /** 開発用のjsxDEVと同じ形。行番号を覚え、keyの付け忘れを調べる */
  private readonly jsxRuntime = {
    Fragment: undefined as unknown,
    jsxDEV: (
      type: unknown,
      props: { children?: unknown },
      key: string | undefined,
      isStatic: boolean,
      source: JsxSource,
    ) => {
      const { JsxRuntime, onElement } = this.options;
      if (!isStatic && Array.isArray(props.children))
        this.checkKeys(props.children);
      onElement?.(type, props, source);
      const element = JsxRuntime.jsx(this.componentOf(type), props, key);
      if (key === undefined) this.keyless.set(element, source);
      return element;
    },
  };

  private checkKeys(children: readonly unknown[]): void {
    for (const child of children) {
      const source =
        typeof child === "object" && child !== null
          ? this.keyless.get(child)
          : undefined;
      if (!source) continue;
      const at = `${source.fileName}:${source.lineNumber}`;
      if (this.reported.has(at)) continue;
      this.reported.add(at);
      this.options.onMissingKey(source);
    }
  }

  /** React本体が決まってから、Fragmentを入れる */
  init(): this {
    this.jsxRuntime.Fragment = this.options.JsxRuntime.Fragment;
    return this;
  }
}

/** importで受け取るときの形にそろえる */
export const asModule = (exports: ModuleExports): ModuleExports => ({
  ...exports,
  __esModule: true,
});

/** サーバーでは待ち始めたときの様子へ戻すが、ブラウザでは1つの画面しか動かないので、そのまま待つ */
export const PLAIN_AWAIT = {
  $save: () => null,
  $box: (value: unknown) => value,
  $resume: (_: null, value: unknown) => value,
};
