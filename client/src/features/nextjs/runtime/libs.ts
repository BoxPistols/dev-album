import type * as ReactTypes from "react";
import type * as ReactDOMTypes from "react-dom";
import type * as ReactDOMClientTypes from "react-dom/client";
import type { WireBody } from "./protocol";

/** scripts/build-react19.mjsが書き出したファイルの中身。使う分だけを書いておく */

export type ReactLib = typeof ReactTypes;

export interface JsxRuntime {
  jsx: (type: unknown, props: object, key?: string) => ReactTypes.ReactElement;
  jsxs: JsxRuntime["jsx"];
  Fragment: unknown;
}

export interface ClientReferenceInfo {
  id: string;
  chunks: string[];
  name: string;
}

interface FlightOptions {
  onError?: (error: unknown) => string | undefined;
  signal?: AbortSignal;
}

export interface FlightServer {
  renderToReadableStream: (
    model: unknown,
    clientManifest: Record<string, ClientReferenceInfo>,
    options?: FlightOptions,
  ) => ReadableStream<Uint8Array>;
  registerClientReference: <T>(proxy: T, id: string, name: string) => T;
  registerServerReference: <T>(fn: T, id: string, name: string | null) => T;
  decodeReply: (body: string | FormData, manifest: object) => Promise<unknown[]>;
}

export interface FlightClient {
  createFromReadableStream: <T>(
    stream: ReadableStream<Uint8Array>,
    options?: { callServer?: CallServer },
  ) => Promise<T>;
  createServerReference: (id: string, callServer: CallServer) => unknown;
  encodeReply: (
    value: unknown,
    /** temporaryReferencesを渡すと、送れない物（関数や画面の要素）は、エラーにせず目印だけにする */
    options?: { temporaryReferences?: Map<string, unknown> },
  ) => Promise<string | FormData>;
}

export type CallServer = (id: string, args: unknown[]) => Promise<unknown>;

export interface FizzStream extends ReadableStream<Uint8Array> {
  allReady: Promise<void>;
}

interface FizzOptions {
  onError?: (error: unknown) => string | undefined;
  signal?: AbortSignal;
}

export interface FizzServer {
  renderToReadableStream: (
    node: unknown,
    options?: FizzOptions,
  ) => Promise<FizzStream>;
  prerender: (
    node: unknown,
    options?: FizzOptions,
  ) => Promise<{ prelude: ReadableStream<Uint8Array>; postponed: object | null }>;
  resume: (
    node: unknown,
    postponed: object,
    options?: FizzOptions,
  ) => Promise<FizzStream>;
}

export interface ServerLibs {
  bindModules: (load: (id: string) => unknown) => void;
  rsc: {
    React: ReactLib;
    JsxRuntime: JsxRuntime;
    ReactDOM: typeof ReactDOMTypes;
    Flight: FlightServer;
    flightPrerender: (
      model: unknown,
      clientManifest: Record<string, ClientReferenceInfo>,
      options?: FlightOptions,
    ) => Promise<{ prelude: ReadableStream<Uint8Array> }>;
  };
  ssr: {
    React: ReactLib;
    JsxRuntime: JsxRuntime;
    ReactDOM: typeof ReactDOMTypes;
    Fizz: FizzServer;
    FlightClient: FlightClient;
  };
}

export interface BrowserLibs {
  bindModules: (load: (id: string) => unknown) => void;
  browser: {
    React: ReactLib;
    JsxRuntime: JsxRuntime;
    ReactDOM: typeof ReactDOMTypes;
    ReactDOMClient: typeof ReactDOMClientTypes;
    FlightClient: FlightClient;
  };
}

export function toWire(body: string | FormData): WireBody {
  return typeof body === "string" ? body : { entries: [...body.entries()] };
}

export function fromWire(body: WireBody | undefined): string | FormData {
  if (body === undefined || typeof body === "string") return body ?? "";
  const form = new FormData();
  for (const [name, value] of body.entries) form.append(name, value);
  return form;
}
