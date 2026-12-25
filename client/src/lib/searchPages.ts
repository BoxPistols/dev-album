import type { ManualInfo, PageInfo } from "./navigation";

export interface PageSearchHit<T extends PageInfo = PageInfo> {
  page: T;
  matchedKeywords: string[];
}

/** 語が一致した場所。小さいほど結果の上に並べる。題名の英単語の途中は、IN_KEYWORDと同じに扱う */
const IN_TITLE = 0;
const IN_KEYWORD = 1;
const IN_MANUAL_NAME = 2;

/** 題名の一致より上に並べるページ。講座名だけの入力での講座の最初のページ、入力の全体が題名と同じページ、入力の語を続けた言い方を持つページ */
const MANUAL_TOP = -3;
const WHOLE_TITLE = -2;
const IN_PHRASE = -1;

/** 語と語をつなぐ記号だけの語。「:=」や「?」はコードの検索に使うので含めない */
const SEPARATOR_WORD = /^[/&・—–-]+$/;

/** 講座名を作る部品。英字・数字・日本語の境目でも切り、「API設計」のように空白を入れない書き方もそろえる */
const NAME_PART = /[a-z.]+|\d+|[^\sa-z.\d/&・—–-]+/g;

/** 比べる前に、全角の英数字・半角のカナと中点・大文字の違いをなくす */
function normalizeText(text: string): string {
  return text.normalize("NFKC").toLowerCase();
}

/** 「Vue3」のように英字と数字を続けた語を探すときは、「Vue 3」の空白を詰めた形でも比べる */
function writingsOf(text: string, word: string): string[] {
  return /[a-z]\d/.test(word)
    ? [text, text.replace(/([a-z]) (?=\d)/gi, "$1")]
    : [text];
}

function includesWord(text: string, word: string): boolean {
  return writingsOf(text, word).some((t) => t.includes(word));
}

/** 入力を検索語に分ける。空の語と、つなぎの記号だけの語は捨てる（記号しか無ければ記号で探す） */
export function tokenizeQuery(query: string): string[] {
  const words = normalizeText(query)
    .split(/\s+/)
    .filter((w) => w.length > 0);
  const terms = words.filter((w) => !SEPARATOR_WORD.test(w));
  return terms.length > 0 ? terms : words;
}

/** 講座名を部品に分ける。「入門」は多くの講座名に付くので、講座の区別には使わない */
function toNameParts(text: string): string[] {
  return normalizeText(text).replace(/入門/g, " ").match(NAME_PART) ?? [];
}

/** 部品の並びから、つなぐと名前と同じになる所を取り出す。「ClaudeCode」のように空白を抜いた名前にも当てるため */
function findNameRun(parts: readonly string[], name: string): string[] {
  const target = toNameParts(name).join("");
  for (let start = 0; start < parts.length; start++) {
    let joined = "";
    for (let end = start; end < parts.length; end++) {
      joined += parts[end];
      if (joined === target) return parts.slice(start, end + 1);
      if (!target.startsWith(joined)) break;
    }
  }
  return [];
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
  const queryParts = words.flatMap(toNameParts);
  const named = new Map<string, NamedManual>();
  for (const manual of manuals) {
    // IDは検索結果の左に出るので、名前として扱う
    const runs = [manual.shortTitle, manual.title, manual.id]
      .map((name) => findNameRun(queryParts, name))
      .filter((run) => run.length > 0);
    if (runs.length === 0) continue;
    named.set(manual.id, {
      parts: new Set(runs.flat()),
      isWholeQuery: runs.some((run) => run.length === queryParts.length),
    });
  }
  return named;
}

/** 英単語の途中でなく、頭から一致するか。「UX」で「Linux」を上に並べないため。「useEffect」の「Effect」は頭とみなす */
function matchesFromWordStart(text: string, word: string): boolean {
  const cased = text.normalize("NFKC");
  const lower = cased.toLowerCase();
  for (let i = lower.indexOf(word); i !== -1; i = lower.indexOf(word, i + 1)) {
    const pair = cased.slice(i - 1, i + 1);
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
  // 「API」と「キー」を別々に探すと「スキーマ」にも当たるので、続けた形でも比べる
  const phrase = words.length > 1 ? words.join("") : null;

  const hits = pagesToSearch.flatMap((page) => {
    const title = normalizeText(page.title);
    const keywords = index[page.path] ?? [];
    const keywordTexts = keywords.map(normalizeText);
    const manual = namedManuals.get(page.manualId);
    const isManualName = (w: string) =>
      manual !== undefined && toNameParts(w).every((p) => manual.parts.has(p));

    const matches: { word: string; place: number }[] = [];
    for (const word of words) {
      if (
        writingsOf(page.title.normalize("NFKC"), word).some((t) =>
          matchesFromWordStart(t, word),
        )
      )
        matches.push({ word, place: IN_TITLE });
      else if (
        includesWord(title, word) ||
        keywordTexts.some((text) => includesWord(text, word))
      )
        matches.push({ word, place: IN_KEYWORD });
      else if (isManualName(word))
        matches.push({ word, place: IN_MANUAL_NAME });
      else return [];
    }

    // 講座名に語を足した入力では、足した語だけで順位とリンク先を決める
    const added = matches.filter(({ word }) => !isManualName(word));
    const ranked = added.length > 0 ? added : matches;
    const worst = Math.max(...ranked.map(({ place }) => place));
    const isManualTop =
      manual?.isWholeQuery === true && page.path === `/${page.manualId}`;
    const isWholeTitle =
      tokenizeQuery(page.title).join(" ") === words.join(" ");
    const hasPhrase =
      phrase !== null &&
      [title, ...keywordTexts].some((text) =>
        text.replace(/\s/g, "").includes(phrase),
      );
    // 講座名だけで見つけたページは先頭から読めるように、リンク先に#を付けない
    const linkWords =
      isManualTop || worst === IN_MANUAL_NAME
        ? []
        : ranked.map(({ word }) => word);
    const matchedKeywords = keywords.filter((_, i) =>
      linkWords.some((w) => includesWord(keywordTexts[i], w)),
    );
    let rank = hasPhrase ? IN_PHRASE : worst;
    if (isWholeTitle) rank = WHOLE_TITLE;
    if (isManualTop) rank = MANUAL_TOP;
    return [
      {
        hit: { page, matchedKeywords },
        rank,
        isNamed: manual !== undefined,
        total: matches.reduce((sum, { place }) => sum + place, 0),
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
