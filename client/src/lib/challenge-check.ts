import { transform } from 'sucrase';

/** 必要な語。並べて書くと「どれか1つが入っていればよい」になる（git switchとgit checkoutなど） */
export type ChallengeKeyword = string | readonly string[];

export type ChallengeResult =
  | { status: 'correct' }
  /** 空欄（___）が残っている */
  | { status: 'blank'; remaining: number }
  /** 構文の誤りがあり、そのままでは動かない */
  | { status: 'syntax'; message: string }
  /** 元のコードがほとんど消えている（必要な語だけを並べた、など） */
  | { status: 'short' }
  /** 必要な語が足りない。totalが0のときは内訳を出せない */
  | { status: 'mismatch'; matched: number; total: number };

const BLANK = /\b___\b/g;

const collapse = (s: string) => s.replace(/\s+/g, ' ').trim();
const compact = (s: string) => s.replace(/\s+/g, '');
/** 引用符の種類をそろえる。'all'と"all"は、どちらの書き方でも同じに動く */
const unifyQuotes = (s: string) => s.replace(/["`]/g, "'");

function countBlanks(code: string): number {
  return code.match(BLANK)?.length ?? 0;
}

/**
 * 元のコードから変わった行だけを取り出す。
 * 書き換えた行が元のコードの別の行と同じになることがあるので、1行につき1回だけ打ち消す
 */
function changedLines(code: string, initialCode: string): string {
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
 * 語がコードに入っているか。空白の入れ方と引用符の種類では判定を変えない。
 * $を含む語は、引用符の種類で意味が変わる（シェルの変数、テンプレートリテラル）ので、書いたとおりに比べる
 */
function includesKeyword(code: string, keyword: ChallengeKeyword): boolean {
  if (typeof keyword !== 'string') return keyword.some((k) => includesKeyword(code, k));
  const target = compact(code);
  const wanted = compact(keyword);
  if (keyword.includes('$')) return target.includes(wanted);
  return unifyQuotes(target).includes(unifyQuotes(wanted));
}

/** 行全体がコメントの行を除き、空白も除いた長さ */
function bodyLength(code: string): number {
  const lines = code.split('\n').filter((line) => !/^\s*(#|\/\/)/.test(line));
  return compact(lines.join('\n')).length;
}

/**
 * 空欄を埋める問題で、元のコードがほとんど残っていないか。
 * 必要な語だけを並べると語の判定を通ってしまう（pandasの問題に「groupby sum mean」とだけ書く、など）
 */
function lostTemplate(code: string, answer: string, initialCode?: string): boolean {
  if (!initialCode || countBlanks(initialCode) === 0) return false;
  return bodyLength(code) < bodyLength(answer) * 0.5;
}

function matchKeywords(
  code: string,
  keywords: readonly ChallengeKeyword[],
  initialCode?: string,
): { matched: number; total: number } {
  const total = keywords.length;
  // 元のコードがあれば、変わった行だけを見る。書いてあった語を、書いた語と数え間違えないため
  const target = initialCode ? changedLines(code, initialCode) : code;
  return { matched: keywords.filter((kw) => includesKeyword(target, kw)).length, total };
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
  if (countBlanks(code) > 0 && countBlanks(answer) === 0) return false;
  if (!keywords || keywords.length === 0) return resemblesAnswer(code, answer);
  if (initialCode && collapse(code) === collapse(initialCode)) return false;
  if (lostTemplate(code, answer, initialCode)) return false;
  const { matched, total } = matchKeywords(code, keywords, initialCode);
  return matched === total;
}

/** 行と範囲のコメントを除く。文字列の中の//（URLなど）は残す */
export function stripJsonComments(source: string): string {
  return source.replace(/"(?:\\.|[^"\\\n])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (part) =>
    part.startsWith('"') ? part : '',
  );
}

/** JSON（コメント付きも含む）として書かれたコードか。[build]のように名前だけが入る括弧は、TOMLの見出し */
export function looksLikeJson(source: string): boolean {
  const body = stripJsonComments(source).trim();
  return /^[{[]/.test(body) && !/^\[\[?[A-Za-z_]/.test(body);
}

function jsonError(source: string): string | null {
  try {
    JSON.parse(stripJsonComments(source));
    return null;
  } catch (e: unknown) {
    return e instanceof Error ? e.message : String(e);
  }
}

function scriptError(source: string): string | null {
  try {
    transform(source, { transforms: ['jsx', 'typescript'], jsxRuntime: 'classic', production: false });
    return null;
  } catch (e: unknown) {
    return e instanceof Error ? e.message.split('\n')[0] : String(e);
  }
}

/** 実行できる形で書かれているかを確かめる種類。文章や端末のコマンドには当てない */
const SCRIPT_TYPES = new Set(['jsx', 'threejs', 'p5']);

/**
 * 構文の誤りを返す。無ければnull。
 * コードの断片を載せた問題では、模範解答そのものが単独では読めないことがある。
 * 模範解答が読めるときだけ、書かれたコードにも同じことを求める
 */
export function findSyntaxError(code: string, answer: string, previewType: string): string | null {
  if (SCRIPT_TYPES.has(previewType)) return scriptError(answer) === null ? scriptError(code) : null;
  if (previewType === 'config' && looksLikeJson(answer)) {
    return jsonError(answer) === null ? jsonError(code) : null;
  }
  return null;
}

interface ChallengeInput {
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
  const remaining = countBlanks(code);
  if (remaining > 0 && countBlanks(answer) === 0) return { status: 'blank', remaining };

  const syntaxError = findSyntaxError(code, answer, previewType);
  if (syntaxError) return { status: 'syntax', message: syntaxError };

  const passed = validator ? validator(code) : fuzzyCheck(code, answer, keywords, initialCode);
  if (passed) return { status: 'correct' };
  if (!validator && lostTemplate(code, answer, initialCode)) return { status: 'short' };
  if (validator || !keywords) return { status: 'mismatch', matched: 0, total: 0 };
  return { status: 'mismatch', ...matchKeywords(code, keywords, initialCode) };
}
