import type { ManualInfo, PageInfo } from "./navigation";

export interface PageSearchHit<T extends PageInfo = PageInfo> {
  page: T;
  matchedKeywords: string[];
}

/** 語が一致した場所。小さいほど結果の上に並べる。題名の英単語の途中は、IN_KEYWORDと同じに扱う */
const IN_TITLE = 0;
const IN_KEYWORD = 1;
const IN_MANUAL_NAME = 2;

/** 語と語をつなぐ記号だけの語。「:=」や「?」はコードの検索に使うので含めない */
const SEPARATOR_WORD = /^[/／&＆・—–-]+$/;

/** 講座名を作る部品。英字・数字・日本語の境目でも切り、「API設計」のように空白を入れない書き方もそろえる */
const NAME_PART = /[a-z.]+|\d+|[^\sa-z.\d/／&＆・—–-]+/g;

/** 入力を検索語に分ける。空の語と、つなぎの記号だけの語は捨てる（記号しか無ければ記号で探す） */
export function tokenizeQuery(query: string): string[] {
  const words = query
    .toLowerCase()
    .split(/[\s　]+/)
    .filter((w) => w.length > 0);
  const terms = words.filter((w) => !SEPARATOR_WORD.test(w));
  return terms.length > 0 ? terms : words;
}

/** 講座名を部品に分ける。「入門」は多くの講座名に付くので、講座の区別には使わない */
function toNameParts(text: string): string[] {
  return text.toLowerCase().replace(/入門/g, " ").match(NAME_PART) ?? [];
}

interface NamedManual {
  /** 入力に入っていた名前の部品 */
  parts: Set<string>;
  /** 入力が講座名だけでできている */
  isWholeQuery: boolean;
}

/** 入力に名前が丸ごと入っている講座を探す。名前の一部（「TypeScript」など）で講座の全ページが並ばないようにする */
function findNamedManuals(
  manuals: readonly ManualInfo[],
  words: readonly string[],
): Map<string, NamedManual> {
  const query = words.flatMap(toNameParts).join(" ");
  const named = new Map<string, NamedManual>();
  for (const manual of manuals) {
    // IDは検索結果の左に出るので、名前として扱う
    const names = [manual.shortTitle, manual.title, manual.id]
      .map(toNameParts)
      .filter((parts) => ` ${query} `.includes(` ${parts.join(" ")} `));
    if (names.length === 0) continue;
    named.set(manual.id, {
      parts: new Set(names.flat()),
      isWholeQuery: names.some((parts) => parts.join(" ") === query),
    });
  }
  return named;
}

/** 英単語の途中でなく、頭から一致するか。「UX」で「Linux」を上に並べないため。「useEffect」の「Effect」は頭とみなす */
function matchesFromWordStart(text: string, word: string): boolean {
  const lower = text.toLowerCase();
  for (let i = lower.indexOf(word); i !== -1; i = lower.indexOf(word, i + 1)) {
    const pair = text.slice(i - 1, i + 1);
    if (!/^[A-Za-z\d]{2}$/.test(pair) || /^[a-z][A-Z]$/.test(pair)) return true;
  }
  return false;
}

/** ページをタイトル・キーワード・講座名で探し、全部の語を満たすページだけを返す（AND）。並び順はspecs/site-search.md */
export function searchPages<T extends PageInfo>(
  pagesToSearch: readonly T[],
  index: Record<string, readonly string[]>,
  query: string,
  manuals: readonly ManualInfo[],
): PageSearchHit<T>[] {
  const words = tokenizeQuery(query);
  if (words.length === 0) return [];
  const namedManuals = findNamedManuals(manuals, words);

  const hits = pagesToSearch.flatMap((page) => {
    const title = page.title.toLowerCase();
    const keywords = index[page.path] ?? [];
    const manual = namedManuals.get(page.manualId);
    const isManualName = (w: string) =>
      manual !== undefined && toNameParts(w).every((p) => manual.parts.has(p));

    const places: number[] = [];
    for (const w of words) {
      if (matchesFromWordStart(page.title, w)) places.push(IN_TITLE);
      else if (
        title.includes(w) ||
        keywords.some((kw) => kw.toLowerCase().includes(w))
      )
        places.push(IN_KEYWORD);
      else if (isManualName(w)) places.push(IN_MANUAL_NAME);
      else return [];
    }

    const worst = Math.max(...places);
    const isManualTop =
      manual?.isWholeQuery === true && page.path === `/${page.manualId}`;
    // 講座名で見つけたページは先頭から読めるように、講座名の語をリンク先の#に使わない
    const linkWords =
      isManualTop || worst === IN_MANUAL_NAME
        ? words.filter((w) => !isManualName(w))
        : words;
    const matchedKeywords = keywords.filter((kw) => {
      const lower = kw.toLowerCase();
      return linkWords.some((w) => lower.includes(w));
    });
    return [
      {
        hit: { page, matchedKeywords },
        rank: isManualTop ? -1 : worst,
        isNamed: manual !== undefined,
        total: places.reduce((sum, place) => sum + place, 0),
      },
    ];
  });

  return hits
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        Number(b.isNamed) - Number(a.isNamed) ||
        a.total - b.total,
    )
    .map(({ hit }) => hit);
}
