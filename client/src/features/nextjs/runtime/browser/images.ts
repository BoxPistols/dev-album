import { drawAsset, readImageUrl } from "../../core/image";
import type { LabAsset } from "../../core/types";

/**
 * 模擬環境には画像のサーバーが無いので、画像のURLを、その場で作った絵に差し替える。
 * 元のURLは覚えておき、HTMLを見せるときに戻す。
 */
export function createImages(assets: Record<string, LabAsset>) {
  /** 作った絵から、元の属性の値へ */
  const originals = new Map<string, string>();

  const drawn = (url: string): string => {
    const found = readImageUrl(url);
    const asset = found && assets[found.src];
    return asset ? drawAsset(asset, found.width) : url;
  };

  /** srcかsrcsetの値を、絵に替える。用意の無い画像は、そのまま返す */
  const toDrawn = (name: string, value: string): string => {
    if (value.startsWith("data:")) return value;
    const made =
      name === "src"
        ? drawn(value)
        : value
            .split(", ")
            .map((part) => {
              const [url, size] = part.split(" ");
              return `${drawn(url)} ${size}`;
            })
            .join(", ");
    if (made !== value) originals.set(made, value);
    return made;
  };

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
          const original = originals.get(image.getAttribute(name) ?? "");
          if (original !== undefined) setAttribute.call(image, name, original);
        }
      });
    },
  };
}
