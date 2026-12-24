/** <head>のタグから、検索結果とSNSのカードに使われる値を読む */

export interface SharePreview {
  title: string | null;
  description: string | null;
  /** SNSのカードの中身。og:やtwitter:のタグが無ければ、題と説明で補う */
  card: {
    title: string | null;
    description: string | null;
    image: string | null;
    siteName: string | null;
  };
  /** 読んだタグ。[名前, 値]の並び */
  tags: readonly (readonly [name: string, content: string])[];
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " " };

const decode = (text: string): string =>
  text.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (whole, dec?: string, hex?: string, name?: string) => {
    if (name) return ENTITIES[name] ?? whole;
    return String.fromCodePoint(dec ? Number(dec) : Number.parseInt(hex ?? "", 16));
  });

const attributesOf = (tag: string): Map<string, string> =>
  new Map([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, name, value]) => [name, decode(value)]));

const SHOWN = /^(description|robots|og:.+|twitter:.+)$/;

export function readShare(html: string, title: string): SharePreview {
  const tags = [...html.matchAll(/<meta\b[^>]*>/g)].flatMap(([tag]): [string, string][] => {
    const attributes = attributesOf(tag);
    const name = attributes.get("property") ?? attributes.get("name") ?? "";
    return SHOWN.test(name) ? [[name, attributes.get("content") ?? ""]] : [];
  });
  const find = (...names: string[]) => names.map((name) => tags.find(([key]) => key === name)?.[1]).find(Boolean) ?? null;
  const description = find("description");
  return {
    title: title || null,
    description,
    card: {
      title: find("og:title", "twitter:title") ?? (title || null),
      description: find("og:description", "twitter:description") ?? description,
      image: find("og:image", "twitter:image"),
      siteName: find("og:site_name"),
    },
    tags: title ? [["title", title], ...tags] : tags,
  };
}

/** 画像のURLから、public/の中の道だけを取り出す */
export function assetPathOf(url: string): string {
  try {
    return new URL(url, "http://localhost:3000").pathname;
  } catch {
    return url;
  }
}
