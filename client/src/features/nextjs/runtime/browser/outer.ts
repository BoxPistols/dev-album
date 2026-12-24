/** 学習者のコードに、枠の外の代わりに見せる物。Reactの練習の枠（features/react-lab）でも使う */

interface Place {
  origin: string;
  /** いま表示しているページの、オリジンより後ろ */
  url: () => string;
  open: (href: string, replace: boolean) => void;
  reload: () => void;
}

/** locationの代わり。location.hrefを書き換えても、サイトのページはiframeの中で開かない */
function createLocation({ origin, url, open, reload }: Place) {
  const { host, hostname, port, protocol } = new URL(origin);
  const now = () => new URL(url(), origin);
  return {
    get href() {
      return now().href;
    },
    set href(href: string) {
      open(href, false);
    },
    get pathname() {
      return now().pathname;
    },
    get search() {
      return now().search;
    },
    get hash() {
      return now().hash;
    },
    origin,
    host,
    hostname,
    port,
    protocol,
    assign: (href: string) => open(String(href), false),
    replace: (href: string) => open(String(href), true),
    reload,
    toString: () => now().href,
  };
}

/**
 * 枠は親のページと別のオリジンで動くので、親の物に触るとSecurityErrorになる。
 * ふつうのページと同じように書けるように、親へ届く名前は、windowからたどっても、そのままの名前で書いても、どれも同じ代わりの物に見せる。
 * ownには、windowの物の代わりに使わせる物（fetchなど）を渡す
 */
export function createOuter(place: Place, own: Record<string, unknown>): Record<string, unknown> {
  const location = createLocation(place);
  const bound = new Map<PropertyKey, unknown>();
  const fakeWindow: object = new Proxy(window, {
    get(target, key) {
      if (Object.hasOwn(outer, key)) return outer[String(key)];
      const value: unknown = Reflect.get(target, key, target);
      // addEventListenerなどは、本物のwindowに対して呼ぶ
      if (typeof value !== "function" || value.prototype) return value;
      if (!bound.has(key)) bound.set(key, value.bind(target));
      return bound.get(key);
    },
    set(target, key, value) {
      if (key === "location") location.href = String(value);
      else Reflect.set(target, key, value, target);
      return true;
    },
  });
  const outer: Record<string, unknown> = {
    ...Object.fromEntries(["window", "self", "globalThis", "frames", "parent", "top"].map((name) => [name, fakeWindow])),
    opener: null,
    frameElement: null,
    location,
    ...own,
  };
  Object.defineProperty(document, "defaultView", { configurable: true, get: () => fakeWindow });
  return outer;
}
