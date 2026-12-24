import type { ReactNode } from "react";
import type { JsxRuntime } from "../libs";

/** metadataとgenerateMetadataの結果を重ね、<head>に入れるタグにする */

type Title = string | { default?: string; template?: string; absolute?: string };

export interface Metadata {
  title?: Title | null;
  description?: string | null;
  keywords?: string | string[];
  authors?: { name?: string } | { name?: string }[];
  robots?: string | { index?: boolean; follow?: boolean };
  metadataBase?: URL | string | null;
  alternates?: { canonical?: string };
  openGraph?: {
    title?: Title;
    description?: string;
    type?: string;
    url?: string;
    siteName?: string;
    locale?: string;
    images?: OgImage | OgImage[];
  };
  twitter?: { card?: string; title?: Title; description?: string; images?: OgImage | OgImage[] };
  icons?: string | { icon?: string };
}

type OgImage = string | URL | { url: string | URL; width?: number; height?: number; alt?: string };

export interface ResolvedMetadata extends Omit<Metadata, "title"> {
  title?: string | null;
  /** 次の区切りの題に当てはめる形 */
  template?: string;
}

/** 親の結果に、子の内容を重ねる。openGraphなどは、中まで混ぜずに丸ごと置き換わる */
export function mergeMetadata(parent: ResolvedMetadata, own: Metadata): ResolvedMetadata {
  const { title, ...rest } = own;
  const given = Object.entries(rest).filter(([, value]) => value !== undefined);
  const merged: ResolvedMetadata = { ...parent, ...Object.fromEntries(given) };
  if (title === undefined) return merged;
  if (title === null) return { ...merged, title: null };
  const fill = (text: string) => (parent.template ? parent.template.replace("%s", text) : text);
  if (typeof title === "string") return { ...merged, title: fill(title), template: undefined };
  return {
    ...merged,
    title: title.absolute ?? (title.default !== undefined ? fill(title.default) : merged.title),
    template: title.template,
  };
}

const textOf = (title: Title | undefined) =>
  typeof title === "object" ? (title.absolute ?? title.default) : title;

export function metadataTags(meta: ResolvedMetadata, { jsx, Fragment }: JsxRuntime): ReactNode {
  const tags: ReactNode[] = [];
  const add = (type: string, props: object) => tags.push(jsx(type, props, `${tags.length}`));
  const named = (name: string, content: unknown) => {
    if (content !== undefined && content !== null && content !== "") add("meta", { name, content: String(content) });
  };
  const property = (name: string, content: unknown) => {
    if (content !== undefined && content !== null) add("meta", { property: name, content: String(content) });
  };
  const absolute = (url: string | URL) => new URL(url, meta.metadataBase ?? "http://localhost:3000").href;

  if (meta.title) add("title", { children: meta.title });
  named("description", meta.description);
  for (const { name } of [meta.authors ?? []].flat()) named("author", name);
  named("keywords", [meta.keywords ?? []].flat().join(","));
  if (meta.robots)
    named(
      "robots",
      typeof meta.robots === "string"
        ? meta.robots
        : [meta.robots.index === false ? "noindex" : "index", meta.robots.follow === false ? "nofollow" : "follow"].join(", "),
    );
  if (meta.alternates?.canonical) add("link", { rel: "canonical", href: absolute(meta.alternates.canonical) });
  const { openGraph: og, twitter } = meta;
  if (og) {
    property("og:title", textOf(og.title) ?? meta.title);
    property("og:description", og.description ?? meta.description);
    property("og:url", og.url && absolute(og.url));
    property("og:site_name", og.siteName);
    property("og:locale", og.locale);
    for (const image of [og.images ?? []].flat()) {
      const { url, width, height, alt } =
        typeof image === "string" || image instanceof URL ? { url: image } : image;
      property("og:image", absolute(url));
      property("og:image:width", width);
      property("og:image:height", height);
      property("og:image:alt", alt);
    }
    property("og:type", og.type);
  }
  if (twitter ?? og) {
    named("twitter:card", twitter?.card ?? (og?.images ? "summary_large_image" : "summary"));
    named("twitter:title", textOf(twitter?.title) ?? textOf(og?.title) ?? meta.title);
    named("twitter:description", twitter?.description ?? og?.description ?? meta.description);
  }
  const icon = typeof meta.icons === "string" ? meta.icons : meta.icons?.icon;
  if (icon) add("link", { rel: "icon", href: icon });
  return jsx(Fragment, { children: tags });
}
