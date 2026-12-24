import { drawAsset, readImageUrl } from "../../core/image";
import type { LabAsset } from "../../core/types";

/**
 * 模擬環境には画像のサーバーが無いので、画像のURLを、その場で作った絵に差し替える。
 * 元のURLは覚えておき、HTMLを見せるときに戻す。
 */
export function watchImages(doc: Document, assets: Record<string, LabAsset>) {
  const originals = new WeakMap<Element, Record<string, string>>();

  const drawn = (url: string): string | null => {
    const found = readImageUrl(url);
    const asset = found && assets[found.src];
    return asset ? drawAsset(asset, found.width) : null;
  };

  /** 用意の無い画像は変えない。同じ値を書き直すと、書き換えの知らせが終わらなくなる */
  const swap = (image: Element) => {
    const saved = originals.get(image) ?? {};
    const change = (name: "src" | "srcset", toDrawn: (value: string) => string) => {
      const value = image.getAttribute(name);
      if (!value || value.startsWith("data:")) return;
      const made = toDrawn(value);
      if (made === value) return;
      saved[name] = value;
      image.setAttribute(name, made);
    };
    change("srcset", (value) =>
      value
        .split(", ")
        .map((part) => {
          const [url, size] = part.split(" ");
          return `${drawn(url) ?? url} ${size}`;
        })
        .join(", "),
    );
    change("src", (value) => drawn(value) ?? value);
    originals.set(image, saved);
  };

  const swapAll = (root: ParentNode) => root.querySelectorAll("img").forEach(swap);
  swapAll(doc);
  return {
    swapAll,
    /** 写しのHTMLに、元のURLを戻す */
    restore(copy: Element) {
      const real = doc.querySelectorAll("img");
      copy.querySelectorAll("img").forEach((image, i) => {
        const saved = real[i] && originals.get(real[i]);
        for (const [name, value] of Object.entries(saved ?? {})) image.setAttribute(name, value);
      });
    },
  };
}
