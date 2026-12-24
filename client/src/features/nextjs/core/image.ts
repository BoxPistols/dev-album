import { LabError } from "./problems";
import type { LabAsset } from "./types";

/** next/imageが作る<img>の属性と、模擬環境が作る絵 */

/** Next.js 16.5.3の既定の幅 */
export const DEVICE_SIZES = [640, 750, 828, 1080, 1200, 1920, 2048, 3840];
export const IMAGE_SIZES = [32, 48, 64, 96, 128, 256, 384];

export interface RemotePattern {
  protocol?: string;
  hostname: string;
  pathname?: string;
}

export interface ImageConfig {
  remotePatterns: readonly RemotePattern[];
}

export interface StaticImage {
  src: string;
  width: number;
  height: number;
}

export interface ImageProps {
  src: string | StaticImage | { default: StaticImage };
  alt?: string;
  width?: number | string;
  height?: number | string;
  fill?: boolean;
  sizes?: string;
  quality?: number | string;
  priority?: boolean;
  preload?: boolean;
  loading?: "lazy" | "eager";
  unoptimized?: boolean;
  placeholder?: string;
  blurDataURL?: string;
  style?: Record<string, unknown>;
  [rest: string]: unknown;
}

export const imageUrl = (src: string, width: number, quality: number) =>
  `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=${quality}`;

/** どの幅の画像を用意するか。sizesがあれば画面の幅ごと、無ければ1倍と2倍の画面の分 */
export function widthsFor(
  width: number | undefined,
  sizes: string | undefined,
): { widths: number[]; kind: "w" | "x" } {
  const all = [...IMAGE_SIZES, ...DEVICE_SIZES];
  if (sizes) {
    const percents = [...sizes.matchAll(/(^|\s)(1?\d?\d)vw/g)].map((m) =>
      Number(m[2]),
    );
    if (percents.length === 0) return { widths: all, kind: "w" };
    const smallest = DEVICE_SIZES[0] * (Math.min(...percents) / 100);
    return { widths: all.filter((w) => w >= smallest), kind: "w" };
  }
  if (width === undefined) return { widths: DEVICE_SIZES, kind: "w" };
  const pick = (w: number) => all.find((size) => size >= w) ?? all[all.length - 1];
  return { widths: [...new Set([pick(width), pick(width * 2)])], kind: "x" };
}

/**
 * Next.jsが使うpicomatchと同じ読み方で、全体が合うかを調べる。
 * `*`は1つの区切りの中、`/**`はいくつの区切りでも。`{a,b}`の書き方は扱わない。
 */
function matchesGlob(glob: string, text: string): boolean {
  if (glob === "**") return true;
  const source = glob.replace(/\/\*\*(\/|$)|\*+|\?|[.+^${}()|[\]\\]/g, (found, after: string | undefined, at: number) => {
    if (after !== undefined) return after ? "/(?:.*/)?" : "(?:/.*)?";
    if (found === "?") return "[^/]";
    if (!found.startsWith("*")) return `\\${found}`;
    // 区切りがまるごと*のときは、空の名前には合わない
    const isWhole = glob[at - 1] === "/" && /^(\/|$)/.test(glob.slice(at + found.length));
    return isWhole ? "[^/]+" : "[^/]*";
  });
  return new RegExp(`^${source}${glob.endsWith("*") ? "/?" : ""}$`).test(text);
}

function matchesPattern(url: URL, { protocol, hostname, pathname = "**" }: RemotePattern): boolean {
  if (protocol && protocol.replace(/:$/, "") !== url.protocol.replace(/:$/, "")) return false;
  return matchesGlob(hostname, url.hostname) && matchesGlob(pathname, url.pathname);
}

/** <Image>のpropsから、<img>の属性を作る。書き方の誤りは、Next.jsと同じ内容で知らせる */
export function imageAttributes(
  props: ImageProps,
  config: ImageConfig,
): Record<string, unknown> {
  const {
    src: given,
    alt,
    width: rawWidth,
    height: rawHeight,
    fill,
    sizes,
    quality: rawQuality,
    priority,
    preload,
    loading,
    unoptimized,
    placeholder: _placeholder,
    blurDataURL: _blur,
    style,
    ...rest
  } = props;
  const stat =
    typeof given === "object" && given
      ? "default" in given
        ? given.default
        : given
      : null;
  const src = stat ? stat.src : String(given ?? "");
  if (!src) throw new LabError("image-size", '"" is missing required "src"');
  const width = Number(rawWidth ?? stat?.width) || undefined;
  const height = Number(rawHeight ?? stat?.height) || undefined;
  if (!fill) {
    if (!width)
      throw new LabError("image-size", `"${src}" is missing required "width"`);
    if (!height)
      throw new LabError("image-size", `"${src}" is missing required "height"`);
  }
  if (/^https?:/.test(src)) {
    const url = new URL(src);
    if (!config.remotePatterns.some((p) => matchesPattern(url, p)))
      throw new LabError(
        "image-host",
        `Invalid src prop (${src}) on \`next/image\`, hostname "${url.hostname}" is not configured under images in your \`next.config.js\``,
      );
  }
  const quality = Number(rawQuality ?? 75);
  const { widths, kind } = widthsFor(fill ? undefined : width, sizes);
  const first = priority || preload;
  return {
    ...rest,
    alt,
    loading: first ? undefined : (loading ?? "lazy"),
    fetchPriority: first ? "high" : rest.fetchPriority,
    decoding: "async",
    "data-nimg": fill ? "fill" : "1",
    ...(fill ? {} : { width, height }),
    style: {
      ...(fill && {
        position: "absolute",
        height: "100%",
        width: "100%",
        inset: 0,
      }),
      color: "transparent",
      ...style,
    },
    ...(unoptimized
      ? { src }
      : {
          sizes: kind === "w" ? (sizes ?? "100vw") : undefined,
          srcSet: widths
            .map(
              (w, i) =>
                `${imageUrl(src, w, quality)} ${kind === "w" ? w : i + 1}${kind}`,
            )
            .join(", "),
          src: imageUrl(src, widths[widths.length - 1], quality),
        }),
  };
}

const escapeXml = (text: string) =>
  text.replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** 画像の代わりに置く絵のURL */
export const drawAsset = (asset: LabAsset, delivered?: number): string =>
  `data:image/svg+xml,${encodeURIComponent(assetSvg(asset, delivered))}`;

/** 画像の代わりに置く絵。どの幅で届いたか、何KBくらいかを中に書く */
export function assetSvg(asset: LabAsset, delivered?: number): string {
  const width = Math.min(delivered ?? asset.width, asset.width);
  const height = Math.round((asset.height * width) / asset.width);
  const kb = estimateKb(asset, delivered);
  // 小さく並べても読める大きさ。いちばん長い行（13文字ほど）が、幅に収まるところまで大きくする
  const size = Math.max(10, Math.round(width / 12));
  const lines = [
    asset.label,
    `${width}×${height}`,
    delivered === undefined ? `${kb}KB（元のまま）` : `${kb}KB（WebP）`,
  ];
  const texts = lines
    .map(
      (line, i) =>
        `<text x="50%" y="${50 + (i - 1) * 18}%" text-anchor="middle" dominant-baseline="middle">${escapeXml(line)}</text>`,
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="${asset.color ?? "#334155"}"/><g font-family="sans-serif" font-size="${size}" fill="#fff">${texts}</g></svg>`;
}

/** 届く大きさの目安。面積に比例させ、WebPへの変換で7割になるものとする */
export function estimateKb(asset: LabAsset, delivered?: number): number {
  if (delivered === undefined) return asset.kb;
  const ratio = Math.min(1, delivered / asset.width);
  return Math.max(1, Math.round(asset.kb * ratio * ratio * 0.7));
}

/** srcやsrcsetのURLから、どの画像のどの幅かを読む */
export function readImageUrl(
  url: string,
): { src: string; width?: number } | null {
  if (url.startsWith("/_next/image?")) {
    const query = new URLSearchParams(url.slice(url.indexOf("?")));
    const src = query.get("url");
    return src ? { src, width: Number(query.get("w")) } : null;
  }
  return /^(https?:\/)?\//.test(url) ? { src: url } : null;
}
