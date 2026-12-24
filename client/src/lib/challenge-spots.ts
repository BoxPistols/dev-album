import {
  BLANK,
  changedLines,
  collapse,
  includesKeyword,
  noteMark,
  type ChallengeKeyword,
} from "./challenge-check";

/** 書き換える行。行の番号は、どれも0から数える */
export interface Spot {
  /** 元のコードの何行目か */
  line: number;
  /** 行の中で書き換える部分。空欄（___）があれば空欄、無ければ模範解答と違う所。[はじめ, 終わり) */
  parts: [start: number, end: number][];
  /** この行の模範解答。分からなければ空 */
  answer: string;
  /** この行に要る語が、keywordsの何番目か */
  keywords: number[];
}

/** todo: まだ書き換えていない / edited: 書き換えた / ok: 合っている / wrong: 合っていない / gone: 行が消えている */
export type SpotState = "todo" | "edited" | "ok" | "wrong" | "gone";

export interface PlacedSpot {
  spot: Spot;
  /** いまのコードの何行目から何行目までか。[はじめ, 終わり) */
  start: number;
  end: number;
  /** その範囲のコード */
  text: string;
}

const BLANK_IN = /___/;
const lines = (code: string) => code.split("\n");
const blanksIn = (row: string) =>
  Array.from(row.matchAll(BLANK), (m): [number, number] => [
    m.index,
    m.index + m[0].length,
  ]);

/** 行の終わりにある説明。JSXとHTMLの説明は、タグのすぐ後ろにも書ける */
const TRAILING_NOTE =
  /(?:\s+(?:(?:\/\/|#\s).*|\/\*(?:(?!\*\/).)*\*\/)|\s*(?:\{\/\*(?:(?!\*\/).)*\*\/\}|<!--(?:(?!-->).)*-->))\s*$/;

/** 行の終わりの説明を除いた、コードの終わり */
export function codeEnd(row: string): number {
  const at = noteMark(row) ? -1 : row.search(TRAILING_NOTE);
  // 空欄の後ろだけを説明とみなす
  return at < 0 || BLANK_IN.test(row.slice(at)) ? row.trimEnd().length : at;
}
const codeOf = (row: string) => collapse(row.slice(0, codeEnd(row)));
/** 模範解答のうち、空でない最初の行 */
const firstRow = (answer: string) =>
  lines(answer).find((row) => row.trim()) ?? "";

/** 2つの行の近さ（0〜1）。前と後ろの、同じ文字が続く長さで見る */
function closeness(x: string, y: string): number {
  const longest = Math.max(x.length, y.length);
  if (longest === 0) return 1;
  const shortest = Math.min(x.length, y.length);
  let head = 0;
  while (head < shortest && x[head] === y[head]) head++;
  let tail = 0;
  while (
    tail < shortest - head &&
    x[x.length - 1 - tail] === y[y.length - 1 - tail]
  )
    tail++;
  return (head + tail) / longest;
}

/** 空白と引用符の種類をそろえる */
const plain = (text: string) => text.replace(/\s+/g, "").replace(/["`]/g, "'");

/** 空欄のほかの部分が、行に順番どおり残っているか（0〜1）。残りが短いほど、あてにしない */
function templateFit(before: string, after: string): number {
  const target = plain(after);
  let [at, kept, total] = [0, 0, 0];
  for (const literal of before.split(BLANK).map(plain)) {
    total += literal.length;
    const found = target.indexOf(literal, at);
    if (found < 0) continue;
    at = found + literal.length;
    kept += literal.length;
  }
  return total === 0 ? 0 : kept / (total + 2);
}

/** 書き換える行の、模範解答の最初の行。まだ分からなければ空 */
type Targets = ReadonlyMap<number, string>;

/** 書き換えた行を、離れた場所からも探すときに要る近さ */
const SURE = 1.3;

/** 元の行と今の行が、同じ行だといえる強さ。0以下なら別の行 */
function likeness(before: string, after: string, answer?: string): number {
  const [a, b] = [before.trim(), after.trim()];
  if (a === b) return a.length > 2 ? 3 : 1;
  if (!a || !b) return -1;
  // 説明だけの行と、コードの行は組にしない。行頭の空欄には、見出しの#が入ることがある
  const mark = noteMark(b);
  const open = a.startsWith("___");
  if (mark !== noteMark(a) && !open && !(answer && mark === noteMark(answer)))
    return -1;
  const [x, y] = [codeOf(before), codeOf(after)];
  if (answer === undefined) {
    const near = closeness(x, y);
    return near >= 0.5 ? near : -1;
  }
  if (x === y || (answer && codeOf(answer) === y)) return 3;
  // まるで違う書き方でも、ほかに当てはまる行が無ければ、書き換えた行とみなす
  return 0.1 + 2 * Math.max(templateFit(x, y), closeness(x, y));
}

/**
 * 元のコードの各行が、いまのコードの何行目にあたるかを返す。消えた行は-1。
 * 順番を変えずに、近い行どうしを組にする（同じ行の組を、いちばん多く残す）
 */
export function alignLines(
  before: readonly string[],
  after: readonly string[],
  targets: Targets = new Map(),
): number[] {
  const [rows, columns] = [before.length, after.length];
  const pairs = new Array<number>(rows).fill(-1);
  // 先頭と末尾の同じ行は、比べるまでもなく組になる
  let head = 0;
  while (head < rows && head < columns && before[head] === after[head])
    pairs[head] = head++;
  let tail = 0;
  while (
    tail < rows - head &&
    tail < columns - head &&
    before[rows - 1 - tail] === after[columns - 1 - tail]
  ) {
    pairs[rows - 1 - tail] = columns - 1 - tail;
    tail++;
  }
  const [height, width] = [rows - head - tail, columns - head - tail];
  if (height === 0 || width === 0) return pairs;

  const table = (h: number, w: number) =>
    Array.from({ length: h }, () => new Float64Array(w));
  const score = table(height + 1, width + 1);
  const like = table(height, width);
  for (let row = height - 1; row >= 0; row--)
    for (let column = width - 1; column >= 0; column--) {
      like[row][column] = likeness(
        before[head + row],
        after[head + column],
        targets.get(head + row),
      );
      score[row][column] = Math.max(
        score[row + 1][column],
        score[row][column + 1],
        score[row + 1][column + 1] + like[row][column],
      );
    }
  for (let row = 0, column = 0; row < height && column < width;) {
    const near = like[row][column];
    if (near > 0 && score[row][column] === score[row + 1][column + 1] + near)
      pairs[head + row++] = head + column++;
    else if (score[row][column] === score[row + 1][column]) row++;
    else column++;
  }
  return pairs;
}

/**
 * 書き換える行ごとに、いまのコードの範囲を返す。すぐ下に書き足した行も、その行の範囲に入れる。
 * 行が消えているときは、行があった場所を長さ0で返す
 */
function ranges(
  before: readonly string[],
  after: readonly string[],
  targets: Targets,
) {
  const pairs = alignLines(before, after, targets);
  const used = new Set(pairs);
  const placed = new Map(
    Array.from(targets.keys(), (line) => [line, pairs[line]]),
  );
  // 順番を入れ替えた行と、ほかの行の後ろへつないだ行を探す
  for (const [line, answer] of targets) {
    if (pairs[line] >= 0) continue;
    const near = after.map((row, i) =>
      used.has(i) ? -1 : likeness(before[line], row, answer),
    );
    const best = Math.max(...near);
    const code = codeOf(answer);
    const found =
      best >= SURE
        ? near.indexOf(best)
        : after.findIndex(
            (row) =>
              code && !before.includes(row) && codeOf(row).includes(code),
          );
    if (found < 0) continue;
    placed.set(line, found);
    used.add(found);
  }
  return Array.from(placed, ([line, start]) => {
    if (start < 0) {
      let previous = line - 1;
      while (previous >= 0 && pairs[previous] < 0) previous--;
      const at = previous < 0 ? 0 : pairs[previous] + 1;
      return { start: at, end: at };
    }
    let end = start + 1;
    for (
      let row = end;
      // 空欄のある行は、写して増やした行かもしれないので、続きに入れずに、その行を指す
      row < after.length &&
      !used.has(row) &&
      after[row].trim() &&
      !BLANK_IN.test(after[row]);
      row++
    )
      // 下に書き足しただけの説明は、続きに数えない
      if (noteMark(after[row]) === noteMark(after[start])) end = row + 1;
    return { start, end };
  });
}

const TOKEN = /0x\w+|\d+(?:\.\d+)?|\w+|\s+|[^\w\s]/g;

/** 括弧が、開いた数だけ閉じているか */
function balanced(tokens: readonly string[]): boolean {
  let depth = 0;
  for (const token of tokens) {
    if ("([{".includes(token)) depth++;
    else if (")]}".includes(token) && --depth < 0) return false;
  }
  return depth === 0;
}

/** 行の中で、模範解答と違う部分。単語や括弧の途中では切らない。書き足すだけなら、隣の値を返す */
function difference(before: string, after: string): [number, number] {
  const [a, b] = [before.match(TOKEN) ?? [], after.match(TOKEN) ?? []];
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (
    tail < a.length - head &&
    tail < b.length - head &&
    a[a.length - 1 - tail] === b[b.length - 1 - tail]
  )
    tail++;
  while (tail > 0 && !balanced(a.slice(head, a.length - tail))) tail--;
  while (head > 0 && !balanced(a.slice(head, a.length - tail))) head--;
  const size = (tokens: string[]) => tokens.join("").length;
  const start = size(a.slice(0, head));
  const end = before.length - size(a.slice(a.length - tail));
  if (start < end) return [start, end];
  const left = /[\w.]*$/.exec(before.slice(0, start))![0].length;
  const right = left > 0 ? 0 : /^[\w.]*/.exec(before.slice(start))![0].length;
  return [start - left, start + right];
}

/**
 * 書き換える行を探す。空欄（___）があれば、空欄のある行。
 * 空欄の無い問題では、書き換える行の書き出しをeditsに並べて示す
 */
export function findSpots(
  initialCode: string,
  answer: string,
  keywords: readonly ChallengeKeyword[] = [],
  edits: readonly string[] = [],
): Spot[] {
  const before = lines(initialCode);
  const targets = before.flatMap((text, line) => {
    const blanks = blanksIn(text);
    if (blanks.length > 0) return [{ line, blanks }];
    return edits.some((edit) => text.trim().startsWith(edit))
      ? [{ line, blanks }]
      : [];
  });
  const after = lines(answer);
  // 模範解答が、書き換える行だけの抜粋のときは、上から順に対応させる
  const answers =
    edits.length > 0 && after.length <= targets.length
      ? targets.map((_, i) => after[i] ?? "")
      : ranges(
          before,
          after,
          new Map(targets.map(({ line }) => [line, ""])),
        ).map(({ start, end }) => after.slice(start, end).join("\n"));

  return targets.map(({ line, blanks }, i) => {
    const text = before[line];
    const indent = text.length - text.trimStart().length;
    const code = text.slice(0, codeEnd(text));
    const changed =
      blanks.length > 0 ? null : difference(code.trim(), answers[i].trim());
    return {
      line,
      parts: changed ? [[indent + changed[0], indent + changed[1]]] : blanks,
      answer: answers[i],
      keywords: keywords.flatMap((keyword, index) =>
        includesKeyword(answers[i], keyword) ? [index] : [],
      ),
    };
  });
}

/** 書き換える行が、いまのコードのどこにあるか */
export function placeSpots(
  spots: readonly Spot[],
  initialCode: string,
  code: string,
): PlacedSpot[] {
  if (spots.length === 0) return [];
  const after = lines(code);
  return ranges(
    lines(initialCode),
    after,
    new Map(spots.map(({ line, answer }) => [line, firstRow(answer)])),
  ).map(({ start, end }, i) => ({
    spot: spots[i],
    start,
    end,
    text: after.slice(start, end).join("\n"),
  }));
}

/** 判定の前の状態。書き換えたかどうかだけを見る。行の終わりの説明を消しただけなら、まだ書き換えていない */
export function spotProgress(
  { spot, start, end, text }: PlacedSpot,
  initialCode: string,
): SpotState {
  if (end <= start) return "gone";
  const blank = BLANK_IN.test(text) && !BLANK_IN.test(spot.answer);
  const same =
    end === start + 1 && codeOf(text) === codeOf(lines(initialCode)[spot.line]);
  return blank || same ? "todo" : "edited";
}

/** 引用符は、どの種類でも同じ文字とみなす */
const sameChar = (a: string, b: string) =>
  a === b || ("\"'`".includes(a) && "\"'`".includes(b));

/** 行のatから、文字の並びwantedが続いていれば、その終わりを返す。あいだの空白は問わない。続いていなければ-1 */
function follow(row: string, at: number, wanted: string): number {
  let end = at;
  for (const char of wanted) {
    while (end < row.length && !row[end].trim()) end++;
    if (end >= row.length || !sameChar(row[end], char)) return -1;
    end++;
  }
  return end;
}

/** 空欄と空欄のあいだの文字の並びを、行のfromから先で探す。空白だけなら、次の空白 */
function seek(
  row: string,
  from: number,
  literal: string,
): [start: number, end: number] | null {
  const wanted = literal.replace(/\s+/g, "");
  for (let at = from; at < row.length; at++) {
    if (!row[at].trim()) {
      if (!wanted && literal && at > from) return [at, at + 1];
      continue;
    }
    const end = wanted ? follow(row, at, wanted) : -1;
    if (end >= 0) return [at, end];
  }
  return null;
}

/**
 * 行の中で、書き換える部分。空欄が残っていれば空欄、埋めたあとなら、そこに今入っている物。
 * 前後の文字まで変わっていて場所が決まらないときは、空の配列を返す
 */
export function spotParts(
  { spot, start, end, text }: PlacedSpot,
  initialCode: string,
): Spot["parts"] {
  if (end <= start) return [];
  const row = lines(text)[0];
  const blanks = blanksIn(row);
  if (blanks.length > 0) return blanks;

  const original = lines(initialCode)[spot.line];
  const literals = [...spot.parts, [codeEnd(original)]].map(([from], i) =>
    original.slice(i === 0 ? 0 : spot.parts[i - 1][1], from),
  );
  const tail = literals.pop()!.replace(/\s+/g, "");
  const code = row.slice(0, codeEnd(row));
  const parts: Spot["parts"] = [];
  let at = follow(code, 0, literals.shift()!.replace(/\s+/g, ""));
  if (at < 0) return [];
  const close = (stop: number) => {
    const value = code.slice(at, stop);
    const from = at + value.length - value.trimStart().length;
    parts.push([from, Math.max(from, at + value.trimEnd().length)]);
  };
  for (const literal of literals) {
    while (at < code.length && !code[at].trim()) at++;
    const found = seek(code, at, literal);
    if (!found) return [];
    close(found[0]);
    at = found[1];
  }
  // 最後の空欄の後ろは、行の終わりから数えて決める
  let [stop, left] = [code.length, tail.length];
  while (left > 0 && stop > at) {
    const char = code[--stop];
    if (!char.trim()) continue;
    if (!sameChar(char, tail[left - 1])) return [];
    left--;
  }
  if (left > 0) return [];
  close(stop);
  return parts;
}

/**
 * 「チェックする」を押したときの、行ごとの判定。合っているか分からない行は、書き換えたかどうかまでを返す。
 * 要る語が、ほかの書き換える行にだけあるときは、書く行を取り違えたとみなす
 */
export function judgeSpots(
  placed: readonly PlacedSpot[],
  initialCode: string,
  code: string,
  keywords: readonly ChallengeKeyword[] = [],
): SpotState[] {
  const before = lines(initialCode);
  const heads = new Set(
    placed.flatMap(({ start, end }) => (end > start ? [start] : [])),
  );
  // 書き換える行のほかに書き足したコード。上に足した変数や、下に書いた続き
  const added = changedLines(
    lines(code)
      .filter((_, row) => !heads.has(row))
      .join("\n"),
    initialCode,
  );
  /** 空欄の番号を除いた、元の行の形 */
  const formOf = ({ line }: Spot) =>
    plain(codeOf(before[line])).replace(BLANK, "___");

  return placed.map((at) => {
    const progress = spotProgress(at, initialCode);
    if (progress !== "edited") return progress;
    const { spot, text } = at;
    if (spot.answer && collapse(text) === collapse(spot.answer)) return "ok";
    const missing = spot.keywords.filter(
      (index) => !includesKeyword(text, keywords[index]),
    );
    if (missing.length === 0) return spot.keywords.length > 0 ? "ok" : "edited";

    const others = placed.filter((other) => other !== at);
    const row = plain(codeOf(text));
    // 形の違う行どうしを、行ごと入れ替えた物。順番を問わない行もあるので、間違いとは言い切れない
    const moved = others.some(
      ({ spot: other }) =>
        row === plain(codeOf(other.answer)) && formOf(other) !== formOf(spot),
    );
    // ほかの場所に書いてある語も、この行の間違いとは言い切れない
    const covered = missing.every(
      (index) =>
        includesKeyword(added, keywords[index]) ||
        others.some(
          (other) =>
            other.spot.keywords.includes(index) &&
            includesKeyword(other.text, keywords[index]),
        ),
    );
    if (moved || covered) return "edited";
    // 元の行を残して、下に書き足しただけのとき
    return codeOf(lines(text)[0]) === codeOf(before[spot.line])
      ? "todo"
      : "wrong";
  });
}

/** 書き換える行のほかで、元のコードと違う所。textは、そこにあった元の行 */
export interface Change {
  /** いまのコードの範囲。[はじめ, 終わり)。行が消えていれば、長さ0 */
  start: number;
  end: number;
  text: string;
}

/** 書き換える行のほかで、書き換わった行と、消えた行を集める */
export function changesAround(
  placed: readonly PlacedSpot[],
  initialCode: string,
  code: string,
): Change[] {
  const [before, after] = [lines(initialCode), lines(code)];
  const targets = new Map(
    placed.map(({ spot }) => [spot.line, firstRow(spot.answer)]),
  );
  const pairs = alignLines(before, after, targets);
  const used = new Set(pairs);
  let next = 0;
  return before.flatMap((text, line) => {
    const row = pairs[line];
    if (row >= 0) next = row + 1;
    if (targets.has(line) || !text.trim()) return [];
    if (row >= 0)
      return after[row] === text ? [] : [{ start: row, end: row + 1, text }];
    // 似ていない行に書き換わったのか、行ごと消えたのかは、ここでは決めない
    return [
      { start: next, end: next, text },
      ...(next < after.length && !used.has(next)
        ? [{ start: next, end: next + 1, text }]
        : []),
    ];
  });
}
