import type { CookieChange } from "../protocol";

/** Request・Responseと、next/serverのNextRequest・NextResponse */

export const ORIGIN = "http://localhost:3000";

interface CookieOptions {
  maxAge?: number;
  expires?: number | Date;
  [option: string]: unknown;
}

export type CookieArgs =
  | [name: string, value: string, options?: CookieOptions]
  | [cookie: { name: string; value: string } & CookieOptions];

/** 両方あるときは、maxAgeで決まる */
const isExpired = ({ maxAge, expires }: Pick<CookieOptions, "maxAge" | "expires">) =>
  typeof maxAge === "number"
    ? maxAge <= 0
    : expires !== undefined && new Date(expires).getTime() <= Date.now();

export function readCookieArgs(args: CookieArgs): CookieChange {
  const { name, value, ...options } =
    typeof args[0] === "string"
      ? { name: args[0], value: String(args[1]), ...args[2] }
      : args[0];
  return { name, value: isExpired(options) ? null : String(value) };
}

/** cookies()とrequest.cookiesの、読むほうの道具 */
export const cookieReader = (jar: Map<string, string>) => ({
  get: (name: string) => {
    const value = jar.get(name);
    return value === undefined ? undefined : { name, value };
  },
  getAll: (name?: string) =>
    [...jar]
      .filter(([key]) => name === undefined || key === name)
      .map(([key, value]) => ({ name: key, value })),
  has: (name: string) => jar.has(name),
  get size() {
    return jar.size;
  },
  [Symbol.iterator]: () =>
    [...jar].map(([name, value]) => [name, { name, value }] as const)[
      Symbol.iterator
    ](),
  toString: () => [...jar].map(([k, v]) => `${k}=${v}`).join("; "),
});

/** `a=1; Path=/; Max-Age=0`の形を読む */
function parseSetCookie(text: string): CookieChange {
  const [pair, ...rest] = text.split(";").map((part) => part.trim());
  const at = pair.indexOf("=");
  const read = (pattern: RegExp) => rest.map((part) => pattern.exec(part)?.[1]).find(Boolean);
  const maxAge = read(/^max-age=(-?\d+)$/i);
  const expires = read(/^expires=(.+)$/i);
  const isGone = isExpired({
    maxAge: maxAge === undefined ? undefined : Number(maxAge),
    expires: expires === undefined ? undefined : new Date(expires),
  });
  return { name: pair.slice(0, at), value: isGone ? null : decodeURIComponent(pair.slice(at + 1)) };
}

/** ブラウザのResponseはSet-Cookieを捨てるので、別に取っておく */
export class LabResponse extends Response {
  readonly setCookies: CookieChange[] = [];

  constructor(body?: BodyInit | null, init: ResponseInit = {}) {
    const headers = new Headers();
    const kept: string[] = [];
    const given =
      init.headers instanceof Headers
        ? [...init.headers]
        : Array.isArray(init.headers)
          ? init.headers
          : Object.entries(init.headers ?? {});
    for (const [name, value] of given) {
      if (name.toLowerCase() === "set-cookie") kept.push(value);
      else headers.append(name, value);
    }
    super(body, { ...init, headers });
    this.setCookies.push(...kept.map(parseSetCookie));
  }

  static json(data: unknown, init: ResponseInit = {}): LabResponse {
    const response = new this(JSON.stringify(data), init);
    if (!response.headers.has("content-type"))
      response.headers.set("content-type", "application/json");
    return response;
  }

  static redirect(url: string | URL, status = 302): LabResponse {
    return new this(null, { status, headers: { Location: String(url) } });
  }
}

export interface ProxyResult {
  type: "next" | "rewrite";
  url?: string;
  requestHeaders?: Headers;
}

interface NextInit extends ResponseInit {
  request?: { headers?: Headers };
}

export class NextResponse extends LabResponse {
  /** proxyが、続きをどうするか */
  proxy?: ProxyResult;

  readonly cookies = {
    set: (...args: CookieArgs) => {
      this.setCookies.push(readCookieArgs(args));
      return this.cookies;
    },
    delete: (name: string | { name: string }) => {
      this.setCookies.push({
        name: typeof name === "string" ? name : name.name,
        value: null,
      });
      return this.cookies;
    },
    get: (name: string) => {
      const found = this.setCookies.findLast((c) => c.name === name);
      return found?.value == null ? undefined : { name, value: found.value };
    },
  };

  static redirect(url: string | URL, init: number | ResponseInit = 307): NextResponse {
    const { status = 307, headers } =
      typeof init === "number" ? { status: init } : init;
    const response = new NextResponse(null, { status, headers });
    response.headers.set("Location", String(url));
    return response;
  }

  static next(init: NextInit = {}): NextResponse {
    const response = new NextResponse(null, init);
    response.proxy = { type: "next", requestHeaders: init.request?.headers };
    return response;
  }

  static rewrite(url: string | URL, init: NextInit = {}): NextResponse {
    const response = new NextResponse(null, init);
    response.proxy = {
      type: "rewrite",
      url: String(url),
      requestHeaders: init.request?.headers,
    };
    return response;
  }
}

class NextUrl extends URL {
  clone(): NextUrl {
    return new NextUrl(this.href);
  }
}

interface RequestInput {
  url: string;
  method: string;
  headers: Headers;
  cookies: Map<string, string>;
  body?: string | FormData;
}

/** ブラウザのRequestはCookieの見出しを捨てるので、見出しは自分で持つ */
export class NextRequest extends Request {
  readonly nextUrl: NextUrl;
  readonly cookies: ReturnType<typeof cookieReader>;
  private readonly given: Headers;

  constructor({ url, method, headers, cookies, body }: RequestInput) {
    const full = new URL(url, ORIGIN);
    const hasBody = body !== undefined && body !== "" && !/^(GET|HEAD)$/.test(method);
    // formData()とclone()は、もとのRequestが持つ見出しを見る
    super(full, { method, headers, body: hasBody ? body : undefined });
    this.nextUrl = new NextUrl(full.href);
    this.cookies = cookieReader(cookies);
    this.given = headers;
  }

  override get headers(): Headers {
    return this.given;
  }
}
