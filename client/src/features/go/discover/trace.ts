import discoverSource from "@tutorials/go/koshin/discover.go?raw";

/** フィードによく使われる場所。Goのコードから読み取る */
export const COMMON_PATHS = [
  ...(
    /commonPaths = \[\]string\{(.+)\}/.exec(discoverSource)?.[1] ?? ""
  ).matchAll(/"([^"]+)"/g),
].map(([, path]) => path);

export interface Example {
  label: string;
  /** 画面で入れるURL */
  address: string;
  /** 入れたURLが、フィードそのものか */
  isFeed?: boolean;
  /** ページの<link>に書いてある、フィードのURL */
  link?: string;
  /** フィードがある場所 */
  found?: string;
}

const SITE = "https://site.example";

export const EXAMPLES: readonly Example[] = [
  {
    label: "ページにリンクがある",
    address: `${SITE}/`,
    link: `${SITE}/blog/feed.xml`,
    found: `${SITE}/blog/feed.xml`,
  },
  {
    label: "フィードのURLを入れた",
    address: `${SITE}/rss.xml`,
    isFeed: true,
  },
  {
    label: "リンクが無い",
    address: `${SITE}/`,
    found: `${SITE}/feed.xml`,
  },
  { label: "フィードが無い", address: `${SITE}/` },
];

export interface Attempt {
  /** 3つの探し方のうち、どれか（1〜3） */
  way: 1 | 2 | 3;
  url: string;
  ok: boolean;
  text: string;
}

/** Goのdiscoverと同じ順番で探したときの、取りに行った先と結果 */
export function traceDiscover(example: Example): Attempt[] {
  const { address, isFeed, link, found } = example;
  if (isFeed) {
    return [{ way: 1, url: address, ok: true, text: "フィードとして読めた" }];
  }
  const attempts: Attempt[] = [
    {
      way: 1,
      url: address,
      ok: false,
      text: "ふつうのページだった。中のリンクを調べる",
    },
  ];
  const candidates: { way: 2 | 3; url: string }[] = [
    ...(link ? [{ way: 2 as const, url: link }] : []),
    ...COMMON_PATHS.map((path) => ({ way: 3 as const, url: SITE + path })),
  ];
  for (const candidate of candidates) {
    const ok = candidate.url === found;
    attempts.push({
      ...candidate,
      ok,
      text: ok ? "フィードとして読めた" : "無かった",
    });
    if (ok) break;
  }
  return attempts;
}

export const WAYS = [
  "入れたURLが、フィードそのものか",
  "ページの中に、フィードへのリンクがあるか",
  "よく使われる場所にあるか",
] as const;
