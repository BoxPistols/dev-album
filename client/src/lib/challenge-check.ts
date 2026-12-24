import { transform } from 'sucrase';

/** 必要な語。並べて書くと「どれか1つが入っていればよい」になる（git switchとgit checkoutなど） */
export type ChallengeKeyword = string | readonly string[];

export type ChallengeResult =
  | { status: 'correct' }
  /** 元のコードのまま */
  | { status: 'untouched' }
  /** 空欄（___）が残っている */
  | { status: 'blank'; remaining: number }
  /** 構文の誤りがあり、そのままでは動かない。lineは、読むのが止まった行（1から） */
  | { status: 'syntax'; message: string; line?: number }
  /** 元のコードがほとんど消えている（必要な語だけを並べた、など） */
  | { status: 'short' }
  /** 必要な語が足りないか、書く行を取り違えている */
  | { status: 'mismatch' };

/** 空欄。見出しに使う「___1」のような番号付きも含む */
export const BLANK = /___\d*/g;

export const collapse = (s: string) => s.replace(/\s+/g, ' ').trim();
const compact = (s: string) => s.replace(/\s+/g, '');
/** 単語と単語のあいだの空白だけを残す。「npm ci」と「npmci」は別の物で、「a = b」と「a=b」は同じ物 */
const tighten = (s: string) => s.trim().replace(/\s+/g, (space, at: number, all: string) =>
  /\w/.test(all[at - 1]) && /\w/.test(all[at + space.length]) ? ' ' : '',
);
/** 単語の途中で切れない所に、語があるか。「npm ci」は「npm cii」には入っていない */
function hasPhrase(target: string, wanted: string): boolean {
  const cut = (at: number) => !(/\w/.test(target[at - 1] ?? '') && /\w/.test(target[at] ?? ''));
  for (let at = target.indexOf(wanted); at >= 0; at = target.indexOf(wanted, at + 1)) {
    if (cut(at) && cut(at + wanted.length)) return true;
  }
  return false;
}
/** 引用符の種類をそろえる。'all'と"all"は、どちらの書き方でも同じに動く */
const unifyQuotes = (s: string) => s.replace(/["`]/g, "'");

/** 行の先頭にある、説明の印。コードの行では空 */
export const noteMark = (row: string) => /^\s*(\/\/|#|\{?\/\*|<!--|--\s)/.exec(row)?.[1].trim() ?? '';

const blanksOf = (row: string) => row.match(BLANK)?.length ?? 0;

/**
 * 行ごとの、空欄の数。元の行を説明にして控えに残した物は、空欄に数えない。
 * 元のコードに、同じ印の説明で空欄のある行があれば（見出しや、#で始まる指示文を埋める問題）、数える
 */
export function blankCounts(code: string, initialCode = ''): number[] {
  const asked = new Set(initialCode.split('\n').filter((row) => blanksOf(row) > 0).map(noteMark));
  return code.split('\n').map((row) => {
    const mark = noteMark(row);
    return mark && initialCode && !asked.has(mark) ? 0 : blanksOf(row);
  });
}

const countBlanks = (code: string, initialCode?: string) =>
  blankCounts(code, initialCode).reduce((sum, count) => sum + count, 0);

/**
 * 元のコードから変わった行だけを取り出す。
 * 書き換えた行が元のコードの別の行と同じになることがあるので、1行につき1回だけ打ち消す
 */
export function changedLines(code: string, initialCode: string): string {
  const rest = new Map<string, number>();
  for (const line of initialCode.split('\n')) {
    const key = line.trim();
    rest.set(key, (rest.get(key) ?? 0) + 1);
  }
  return code
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => {
      if (!line) return false;
      const left = rest.get(line) ?? 0;
      if (left === 0) return true;
      rest.set(line, left - 1);
      return false;
    })
    .join('\n');
}

/**
 * 語がコードに入っているか。空白の入れ方と引用符の種類では判定を変えない。単語は、途中まで同じでも別の物とみなす。
 * $を含む語は、引用符の種類で意味が変わる（シェルの変数、テンプレートリテラル）ので、書いたとおりに比べる
 */
export function includesKeyword(code: string, keyword: ChallengeKeyword): boolean {
  if (typeof keyword !== 'string') return keyword.some((k) => includesKeyword(code, k));
  const target = tighten(code);
  const wanted = tighten(keyword);
  if (keyword.includes('$')) return hasPhrase(target, wanted);
  return hasPhrase(unifyQuotes(target), unifyQuotes(wanted));
}

/** 行全体がコメントの行を除き、空白も除いた長さ */
function bodyLength(code: string): number {
  const lines = code.split('\n').filter((line) => !/^\s*(#|\/\/)/.test(line));
  return compact(lines.join('\n')).length;
}

/** 元のコードを、ほとんど消しているか。元のコードが説明の行だけなら、説明も長さに数える */
function mostlyGone(code: string, initialCode: string): boolean {
  const measure = bodyLength(initialCode) > 0 ? bodyLength : (text: string) => compact(text).length;
  return measure(code) < measure(initialCode) * 0.5;
}

/**
 * 空欄を埋める問題で、元のコードがほとんど残っていないか。
 * 必要な語だけを並べると語の判定を通ってしまう（pandasの問題に「groupby sum mean」とだけ書く、など）
 */
function lostTemplate(code: string, answer: string, initialCode?: string): boolean {
  if (!initialCode || countBlanks(initialCode) === 0) return false;
  return bodyLength(code) < bodyLength(answer) * 0.5;
}

function hasAllKeywords(code: string, keywords: readonly ChallengeKeyword[], initialCode?: string): boolean {
  // 元のコードがあれば、変わった行だけを見る。書いてあった語を、書いた語と数え間違えないため
  const target = initialCode ? changedLines(code, initialCode) : code;
  return keywords.every((keyword) => includesKeyword(target, keyword));
}

/** 語の指定が無い問題の判定。模範解答の要点（型の宣言など）が、どれだけ入っているかを見る */
function resemblesAnswer(code: string, answer: string): boolean {
  const normalizedCode = collapse(code);
  const normalizedAnswer = collapse(answer);
  const importantPatterns = [
    /interface\s+\w+/g,
    /type\s+\w+/g,
    /:\s*(?:string|number|boolean|ReactNode)/g,
    /\w+\?:\s*\w+/g,
    /['"][\w]+['"]\s*\|/g,
    /as\s+const/g,
  ];

  const tokens = new Set<string>();
  for (const pattern of importantPatterns) {
    const matches = normalizedAnswer.match(pattern);
    if (matches) matches.forEach((m) => tokens.add(collapse(m)));
  }

  if (tokens.size === 0) {
    const answerLines = normalizedAnswer.split(/[;\n]/).map(collapse).filter(Boolean);
    const matchCount = answerLines.filter((line) => normalizedCode.includes(line)).length;
    return matchCount >= Math.ceil(answerLines.length * 0.5);
  }

  const matchCount = Array.from(tokens).filter((t) => normalizedCode.includes(t)).length;
  return matchCount >= Math.ceil(tokens.size * 0.8);
}

/**
 * 緩い判定。模範解答と一致するか、必要な語が入っていれば正解とみなす。
 * initialCodeを渡すと、変わった行だけを判定の対象にする
 */
export function fuzzyCheck(
  code: string,
  answer: string,
  keywords?: readonly ChallengeKeyword[],
  initialCode?: string,
): boolean {
  if (collapse(code) === collapse(answer)) return true;
  // 空欄が残っていれば不正解。同じ語を入れる空欄が2か所あると、1か所埋めただけで
  // 語の判定を通ってしまう（p5.jsマニュアルの点検で見つかった）
  if (countBlanks(code, initialCode) > 0 && countBlanks(answer) === 0) return false;
  if (!keywords || keywords.length === 0) return resemblesAnswer(code, answer);
  if (initialCode && collapse(code) === collapse(initialCode)) return false;
  if (lostTemplate(code, answer, initialCode)) return false;
  return hasAllKeywords(code, keywords, initialCode);
}

/** 行と範囲のコメントを除く。文字列の中の//（URLなど）は残す。誤りの行の番号がずれないように、改行は残す */
export function stripJsonComments(source: string): string {
  return source.replace(/"(?:\\.|[^"\\\n])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (part) =>
    part.startsWith('"') ? part : part.replace(/[^\n]/g, ''),
  );
}

/** JSON（コメント付きも含む）として書かれたコードか。[build]のように名前だけが入る括弧は、TOMLの見出し */
export function looksLikeJson(source: string): boolean {
  const body = stripJsonComments(source).trim();
  return /^[{[]/.test(body) && !/^\[\[?[A-Za-z_]/.test(body);
}

interface SyntaxFault {
  message: string;
  /** 読むのが止まった行（1から） */
  line?: number;
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message.split('\n')[0] : String(error));

function jsonError(source: string): SyntaxFault | null {
  try {
    JSON.parse(stripJsonComments(source));
    return null;
  } catch (e: unknown) {
    const message = messageOf(e);
    const at = /(?: in JSON)?(?: at position \d+)? \(line (\d+) column \d+\)$/.exec(message);
    return at ? { message: message.slice(0, at.index).trim(), line: Number(at[1]) } : { message };
  }
}

/**
 * 矢印関数を、中身がそのまま読まれる形に書き直す。行の数は変えない。書き直せなければnull。
 * Sucraseは、矢印関数の中で読めなくなると、関数の始まりまで戻って「=>が余計」と言う。
 * 矢印でなければ戻らないので、中の、ほんとうに止まった所が分かる
 */
function unwrapArrow(source: string, arrow: number): string | null {
  const params = /(?:\([^()]*(?:\([^()]*\)[^()]*)*\)(?:\s*:[^=;(){}]+)?|[\w$]+)\s*$/.exec(source.slice(0, arrow));
  if (!params) return null;
  const [before, after] = [source.slice(0, params.index), source.slice(arrow + 2)];
  const list = params[0];
  if (/^\s*\{/.test(after)) return `${before}function ${list.startsWith('(') ? list : `(${list})`}${after}`;
  // 値だけを返す関数は、値だけを残す
  return before.replace(/\basync\s*$/, '') + list.replace(/[^\n]/g, '') + after;
}

/**
 * タグの前に「!」を置く。行の数は変えない。置けなければnull。
 * 型を読む設定のSucraseは、「<」で始まる式を部品として読めないと、型の引数と考えて「<」から読み直し、中の誤りを捨てる。
 * 「!」の後ろでは読み直さないので、中の、ほんとうに止まった所が分かる
 */
function guardTag(source: string, offset: number): string | null {
  // 値を書く所にある「<」だけを見る。部品の中に並ぶタグは、読み直されない
  const starts = Array.from(source.slice(0, offset).matchAll(/(?:[(,=?:{&|[]|=>|\breturn)\s*<(?=[\w>])/g));
  const last = starts.at(-1);
  if (!last) return null;
  const at = last.index + last[0].length - 1;
  return `${source.slice(0, at)}!${source.slice(at)}`;
}

/** 書き直して読む回数の上限。教材のコードで入れ子になるのは、多くて数段 */
const RETRY_LIMIT = 30;

const read = (source: string) =>
  transform(source, { transforms: ['jsx', 'typescript'], jsxRuntime: 'classic', production: false });

/** 読めなくなる所を探す */
function scriptError(source: string): SyntaxFault | null {
  let found: SyntaxFault | null = null;
  let code: string | null = source;
  for (let i = 0; code !== null && i < RETRY_LIMIT; i++) {
    try {
      read(code);
      return found;
    } catch (e: unknown) {
      const message = messageOf(e);
      // Sucraseは、起きた場所を「(行:列)」で文の終わりに付ける
      const at = /\((\d+):(\d+)\)$/.exec(message);
      if (!at) return found ?? { message };
      const line = Number(at[1]);
      found = { message: message.slice(0, at.index).trim(), line };
      const above: string[] = code.split('\n').slice(0, line - 1);
      const offset: number = above.reduce((sum, row) => sum + row.length + 1, 0) + Number(at[2]) - 1;
      // 返り値の型を書いた関数では、型の前の「:」で止まる
      const arrow: string | undefined = /^(?::[^=;(){}]+)?=>/.exec(code.slice(offset))?.[0];
      code = arrow ? unwrapArrow(code, offset + arrow.length - 2) : guardTag(code, offset);
    }
  }
  return found;
}

/** 実行できる形で書かれているかを確かめる種類。文章や端末のコマンドには当てない */
const SCRIPT_TYPES = new Set(['jsx', 'threejs', 'p5']);

/** その種類のコードとして読めるか。JSONかどうかは、模範解答で決める */
export function isReadable(code: string, answer: string, previewType: string): boolean {
  if (!SCRIPT_TYPES.has(previewType)) return !looksLikeJson(answer) || jsonError(code) === null;
  try {
    read(code);
    return true;
  } catch {
    return false;
  }
}

/**
 * 構文の誤りを返す。無ければnull。
 * コードの断片を載せた問題では、模範解答そのものが単独では読めないことがある。
 * 模範解答が読めるときだけ、書かれたコードにも同じことを求める
 */
export function findSyntaxError(code: string, answer: string, previewType: string): SyntaxFault | null {
  if (!isReadable(answer, answer, previewType) || isReadable(code, answer, previewType)) return null;
  return SCRIPT_TYPES.has(previewType) ? scriptError(code) : jsonError(code);
}

export interface ChallengeInput {
  code: string;
  answer: string;
  previewType: string;
  keywords?: readonly ChallengeKeyword[];
  initialCode?: string;
  validator?: (input: string) => boolean;
}

/** 「チェックする」を押したときの判定。不正解のときは、次に何を直せばよいかを選べる形で返す */
export function checkChallenge({
  code,
  answer,
  previewType,
  keywords,
  initialCode,
  validator,
}: ChallengeInput): ChallengeResult {
  const remaining = countBlanks(code, initialCode);
  if (remaining > 0 && countBlanks(answer) === 0) return { status: 'blank', remaining };
  if (initialCode && collapse(code) === collapse(initialCode)) return { status: 'untouched' };

  const fault = findSyntaxError(code, answer, previewType);
  const passed = !fault && (validator ? validator(code) : fuzzyCheck(code, answer, keywords, initialCode));
  if (passed) return { status: 'correct' };
  if (initialCode && mostlyGone(code, initialCode)) return { status: 'short' };
  return fault ? { status: 'syntax', ...fault } : { status: 'mismatch' };
}
