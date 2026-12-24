import { assetSvg, readImageUrl } from "../../core/image";
import type { LabAsset } from "../../core/types";

/** srcsetは、URLと幅の組の並び。URLだけを替える */
const mapUrls = (name: string, value: string, change: (url: string) => string): string =>
  name.endsWith("srcset")
    ? value
        .split(", ")
        .map((part) => {
          const [url, ...size] = part.split(" ");
          return [change(url), ...size].join(" ");
        })
        .join(", ")
    : change(value);

/**
 * 模擬環境には画像のサーバーが無いので、画像のURLを、その場で作った絵に差し替える。
 * 元のURLは覚えておき、HTMLを見せるときに戻す。
 */
export function createImages(assets: Record<string, LabAsset>) {
  /** 元のURLと、作った絵のURLの組。元のURLごとに作るので、絵の中身が同じでも、どの画像だったかが分かる */
  const made = new Map<string, string>();
  const originals = new Map<string, string>();

  /** data:のURLだと、Chromeは届いているとみなして、いつも最大の候補を選ぶ。blob:なら、sizesに合う候補を選ぶ */
  const drawn = (url: string): string => {
    const known = made.get(url);
    if (known) return known;
    const found = readImageUrl(url);
    const asset = found && assets[found.src];
    if (!asset) return url;
    const drawing = URL.createObjectURL(new Blob([assetSvg(asset, found.width)], { type: "image/svg+xml" }));
    made.set(url, drawing);
    originals.set(drawing, url);
    return drawing;
  };
  const undrawn = (url: string): string => originals.get(url) ?? url;

  /** 画像のURLが入る属性の値を、絵に替える。用意の無い画像と、もう替えた物は、そのまま返す */
  const toDrawn = (name: string, value: string): string => mapUrls(name.toLowerCase(), value, drawn);

  const NAMES = ["srcset", "src"] as const;

  // Reactが<img>に書く値も、書き込まれる前に替える
  const { prototype } = HTMLImageElement;
  const { setAttribute } = Element.prototype;
  prototype.setAttribute = function (name, value) {
    setAttribute.call(this, name, /^src(set)?$/i.test(name) ? toDrawn(name, value) : value);
  };
  for (const name of NAMES)
    Object.defineProperty(prototype, name, {
      configurable: true,
      get(this: HTMLImageElement) {
        return this.getAttribute(name) ?? "";
      },
      set(this: HTMLImageElement, value: string) {
        this.setAttribute(name, value);
      },
    });

  // Reactが足す、先読みの<link>も同じ
  HTMLLinkElement.prototype.setAttribute = function (name, value) {
    setAttribute.call(this, name, /^(href|imagesrcset)$/i.test(name) ? toDrawn(name, value) : value);
  };

  /** 前の区切りの終わりで、途中まで届いているタグ */
  let rest = "";

  return {
    /** サーバーから届いたHTMLを、書き出す前に替える。区切りはタグの途中にも来るので、閉じていないタグは次に回す */
    swapHtml(received: string): string {
      const text = rest + received;
      rest = /<(?:i|im|img\b[^>]*|l|li|lin|link\b[^>]*)?$/.exec(text)?.[0] ?? "";
      return text
        .slice(0, text.length - rest.length)
        .replace(/<link rel="preload" as="image"[^>]*>/g, "")
        .replace(/<img\b[^>]*>/g, (tag) =>
          tag.replace(/\s(src|srcset)="([^"]*)"/gi, (_, name: string, value: string) => {
            const url = toDrawn(name, value.replace(/&amp;/g, "&"));
            return ` ${name}="${url.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`;
          }),
        );
    },
    /** 写しのHTMLに、元のURLを戻す */
    restore(copy: Element) {
      copy.querySelectorAll("img, link").forEach((node) => {
        for (const name of [...NAMES, "href", "imagesrcset"]) {
          const value = node.getAttribute(name);
          if (value) setAttribute.call(node, name, mapUrls(name, value, undrawn));
        }
      });
    },
  };
}
