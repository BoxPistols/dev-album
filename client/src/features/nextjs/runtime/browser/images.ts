import { drawAsset, readImageUrl } from "../../core/image";
import type { LabAsset } from "../../core/types";

/** 作った絵の最後に、元のURLを付ける目印。絵の中身が同じでも、どの画像だったかが分かる */
const FROM = "#nextlab=";

/** 絵に付けておいた、元のURLに戻す */
const undrawn = (url: string): string => {
  const at = url.startsWith("data:") ? url.indexOf(FROM) : -1;
  return at === -1 ? url : decodeURIComponent(url.slice(at + FROM.length));
};

/** srcsetは、URLと幅の組の並び。URLだけを替える */
const mapUrls = (name: string, value: string, change: (url: string) => string): string =>
  name === "src"
    ? change(value)
    : value
        .split(", ")
        .map((part) => {
          const [url, ...size] = part.split(" ");
          return [change(url), ...size].join(" ");
        })
        .join(", ");

/**
 * 模擬環境には画像のサーバーが無いので、画像のURLを、その場で作った絵に差し替える。
 * 元のURLは絵のURLに付けておき、HTMLを見せるときに戻す。
 */
export function createImages(assets: Record<string, LabAsset>) {
  const drawn = (url: string): string => {
    const found = readImageUrl(url);
    const asset = found && assets[found.src];
    return asset ? `${drawAsset(asset, found.width)}${FROM}${encodeURIComponent(url)}` : url;
  };

  /** srcかsrcsetの値を、絵に替える。用意の無い画像と、もう替えた物は、そのまま返す */
  const toDrawn = (name: string, value: string): string => (value.startsWith("data:") ? value : mapUrls(name, value, drawn));

  const NAMES = ["srcset", "src"] as const;

  // Reactが<img>に書く値も、書き込まれる前に替える
  const { prototype } = HTMLImageElement;
  const { setAttribute } = Element.prototype;
  prototype.setAttribute = function (name, value) {
    setAttribute.call(this, name, /^src(set)?$/i.test(name) ? toDrawn(name.toLowerCase(), value) : value);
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

  return {
    /** サーバーから届いたHTMLを、書き出す前に替える */
    swapHtml: (html: string): string =>
      html
        .replace(/<link rel="preload" as="image"[^>]*>/g, "")
        .replace(/<img\b[^>]*>/g, (tag) =>
          tag.replace(/\s(src|srcset)="([^"]*)"/gi, (_, name: string, value: string) => {
            const made = toDrawn(name.toLowerCase(), value.replace(/&amp;/g, "&"));
            return ` ${name}="${made.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`;
          }),
        ),
    /** 写しのHTMLに、元のURLを戻す */
    restore(copy: Element) {
      copy.querySelectorAll("img").forEach((image) => {
        for (const name of NAMES) {
          const value = image.getAttribute(name);
          if (value) setAttribute.call(image, name, mapUrls(name, value, undrawn));
        }
      });
    },
  };
}
