// 打たれた1行を、コマンドと言葉に分ける。

export interface Word {
  text: string;
  /** 引用符の外に*がある。ファイルの名前に広げる */
  glob: boolean;
}

export interface Step {
  words: Word[];
  /** echo … > ファイル */
  redirect?: { path: string; append: boolean };
  /** 前のコマンドがうまくいったときだけ動かす（&&） */
  onlyIfOk: boolean;
}

export type Parsed =
  { steps: Step[] } | { problem: "quote" | "syntax"; near: string };

/** スマホやワープロが変えてしまう引用符を、ふつうの引用符に戻す */
export const straightQuotes = (line: string) =>
  line.replace(/[“”„‟]/g, '"').replace(/[‘’‚‛]/g, "'");

type Token = { word: Word } | { op: string };

function tokenize(line: string): Token[] | null {
  const tokens: Token[] = [];
  let word: Word | null = null;
  const add = (text: string, glob = false) => {
    word ??= { text: "", glob: false };
    word.text += text;
    word.glob ||= glob;
  };
  const end = () => {
    if (word) tokens.push({ word });
    word = null;
  };
  let i = 0;
  while (i < line.length) {
    const char = line[i];
    if (char === "'" || char === '"') {
      const close = closing(line, i);
      if (close < 0) return null;
      const inside = line.slice(i + 1, close);
      add(char === '"' ? inside.replace(/\\(["\\$`])/g, "$1") : inside);
      i = close + 1;
      continue;
    }
    if (char === "\\" && i + 1 < line.length) {
      add(line[i + 1]);
      i += 2;
      continue;
    }
    if (/[ \t]/.test(char)) end();
    else if (char === "#" && !word) break;
    else if (/[;|&<>]/.test(char)) {
      end();
      const two = line.slice(i, i + 2);
      const op = ["&&", "||", ">>"].includes(two) ? two : char;
      tokens.push({ op });
      i += op.length;
      continue;
    } else add(char, char === "*");
    i++;
  }
  end();
  return tokens;
}

function closing(line: string, open: number): number {
  const quote = line[open];
  for (let i = open + 1; i < line.length; i++) {
    if (quote === '"' && line[i] === "\\") i++;
    else if (line[i] === quote) return i;
  }
  return -1;
}

export function readLine(line: string): Parsed {
  const tokens = tokenize(straightQuotes(line));
  if (!tokens) return { problem: "quote", near: "" };
  const steps: Step[] = [];
  let step: Step = { words: [], onlyIfOk: false };
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if ("word" in token) {
      step.words.push(token.word);
      continue;
    }
    const { op } = token;
    if (op === ">" || op === ">>") {
      const next = tokens[++i];
      if (!next || !("word" in next)) return { problem: "syntax", near: op };
      step.redirect = { path: next.word.text, append: op === ">>" };
    } else if (op === "&&" || op === ";") {
      if (step.words.length === 0) return { problem: "syntax", near: op };
      steps.push(step);
      step = { words: [], onlyIfOk: op === "&&" };
    } else return { problem: "syntax", near: op };
  }
  if (step.words.length > 0) steps.push(step);
  else if (step.onlyIfOk) return { problem: "syntax", near: "&&" };
  return { steps };
}
