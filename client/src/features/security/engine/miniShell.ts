// 演習用の小さなシェル。
// OSコマンドインジェクションを「; や $( ) が本当に区切りや置換として解釈される」形で
// 体験させるために、コマンドラインを字句解析して仮想のコマンドを実行する。
// 実際のOSには一切触れない。コマンドは下のCOMMANDSにあるものだけが動く。

import { FsError, type VirtualFs } from "./virtualFs";

export interface ShellResult {
  stdout: string;
  stderr: string;
  code: number;
}

export interface ShellCommand {
  /** 展開後の引数。argv[0]がコマンド名 */
  argv: string[];
  stdout: string;
  stderr: string;
  code: number;
  /** $( ) やバッククォートの中で実行されたか */
  substituted?: boolean;
}

export interface ShellRun extends ShellResult {
  /** シェルが実行した個々のコマンド。画面で「何個のコマンドとして解釈されたか」を見せる */
  commands: ShellCommand[];
}

export interface ShellEnv {
  fs: VirtualFs;
  env: Record<string, string>;
  user: string;
  hostname: string;
  /** curlが呼ぶ。サーバーからの外向き通信を模す */
  httpGet?: (url: string) => { status: number; body: string };
}

type Operator = ";" | "&&" | "||" | "|" | "&";

interface Word {
  /** 引用符と展開を処理する前の部品 */
  parts: WordPart[];
}

type WordPart =
  | { kind: "text"; value: string }
  | { kind: "variable"; name: string }
  | { kind: "substitution"; command: string };

interface ParsedCommand {
  words: Word[];
  redirect?: Word;
  /** >> のとき、上書きせずに追記する */
  append?: boolean;
}

interface ParsedLine {
  commands: ParsedCommand[];
  operators: Operator[];
}

export class ShellSyntaxError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ShellSyntaxError";
  }
}

function findClosing(text: string, from: number): number {
  let depth = 1;
  for (let i = from; i < text.length; i++) {
    if (text[i] === "(") depth++;
    if (text[i] === ")") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

export function parseCommandLine(line: string): ParsedLine {
  const commands: ParsedCommand[] = [];
  const operators: Operator[] = [];
  let current: ParsedCommand = { words: [] };
  let word: Word | null = null;
  let expectRedirect = false;

  const pushText = (value: string) => {
    if (!word) word = { parts: [] };
    const last = word.parts[word.parts.length - 1];
    if (last?.kind === "text") last.value += value;
    else word.parts.push({ kind: "text", value });
  };
  const pushPart = (part: WordPart) => {
    if (!word) word = { parts: [] };
    word.parts.push(part);
  };
  const endWord = () => {
    if (!word) return;
    if (expectRedirect) {
      current.redirect = word;
      expectRedirect = false;
    } else {
      current.words.push(word);
    }
    word = null;
  };
  const endCommand = (operator?: Operator) => {
    endWord();
    if (current.words.length === 0) {
      if (operator && operator !== ";" && operator !== "&") {
        throw new ShellSyntaxError(`sh: 構文エラー: 予期しない ${operator}`);
      }
      if (operator === undefined) return;
      // 「;;」や先頭の「;」は空のコマンドとして読み飛ばす
      return;
    }
    commands.push(current);
    if (operator) operators.push(operator);
    current = { words: [] };
  };

  const readVariable = (i: number): [WordPart | null, number] => {
    // $( ... )
    if (line[i + 1] === "(") {
      const close = findClosing(line, i + 2);
      if (close === -1)
        throw new ShellSyntaxError("sh: 構文エラー: ) が閉じていません");
      return [
        { kind: "substitution", command: line.slice(i + 2, close) },
        close + 1,
      ];
    }
    if (line[i + 1] === "{") {
      const close = line.indexOf("}", i + 2);
      if (close === -1)
        throw new ShellSyntaxError("sh: 構文エラー: } が閉じていません");
      return [{ kind: "variable", name: line.slice(i + 2, close) }, close + 1];
    }
    const match = /^[A-Za-z_][A-Za-z0-9_]*/.exec(line.slice(i + 1));
    if (!match) return [null, i + 1];
    return [{ kind: "variable", name: match[0] }, i + 1 + match[0].length];
  };

  let i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (ch === "\\" && i + 1 < line.length) {
      pushText(line[i + 1]);
      i += 2;
    } else if (ch === "'") {
      const close = line.indexOf("'", i + 1);
      if (close === -1)
        throw new ShellSyntaxError("sh: 構文エラー: ' が閉じていません");
      pushText(line.slice(i + 1, close));
      i = close + 1;
    } else if (ch === '"') {
      i++;
      pushText("");
      let closed = false;
      while (i < line.length) {
        const c = line[i];
        if (c === '"') {
          closed = true;
          i++;
          break;
        }
        if (
          c === "\\" &&
          i + 1 < line.length &&
          '"\\$`'.includes(line[i + 1])
        ) {
          pushText(line[i + 1]);
          i += 2;
        } else if (c === "$") {
          const [part, next] = readVariable(i);
          if (part) pushPart(part);
          else pushText("$");
          i = next;
        } else if (c === "`") {
          const close = line.indexOf("`", i + 1);
          if (close === -1)
            throw new ShellSyntaxError("sh: 構文エラー: ` が閉じていません");
          pushPart({ kind: "substitution", command: line.slice(i + 1, close) });
          i = close + 1;
        } else {
          pushText(c);
          i++;
        }
      }
      if (!closed)
        throw new ShellSyntaxError('sh: 構文エラー: " が閉じていません');
    } else if (ch === "$") {
      const [part, next] = readVariable(i);
      if (part) pushPart(part);
      else pushText("$");
      i = next;
    } else if (ch === "`") {
      const close = line.indexOf("`", i + 1);
      if (close === -1)
        throw new ShellSyntaxError("sh: 構文エラー: ` が閉じていません");
      pushPart({ kind: "substitution", command: line.slice(i + 1, close) });
      i = close + 1;
    } else if (ch === " " || ch === "\t") {
      endWord();
      i++;
    } else if (ch === "\n" || ch === ";") {
      endCommand(";");
      i++;
    } else if (ch === "&" && line[i + 1] === "&") {
      endCommand("&&");
      i += 2;
    } else if (ch === "|" && line[i + 1] === "|") {
      endCommand("||");
      i += 2;
    } else if (ch === "|") {
      endCommand("|");
      i++;
    } else if (ch === "&") {
      endCommand("&");
      i++;
    } else if (ch === ">") {
      endWord();
      expectRedirect = true;
      current.append = line[i + 1] === ">";
      i += current.append ? 2 : 1;
    } else if (ch === "#" && !word) {
      break;
    } else {
      pushText(ch);
      i++;
    }
  }
  endCommand();
  // 末尾の演算子（「a &&」など）は相手のコマンドがない
  while (operators.length >= commands.length && operators.length > 0) {
    const last = operators[operators.length - 1];
    if (last === "&&" || last === "||" || last === "|") {
      throw new ShellSyntaxError(
        "sh: 構文エラー: コマンドが途中で終わっています",
      );
    }
    operators.pop();
  }
  return { commands, operators };
}

type CommandImpl = (
  args: string[],
  stdin: string,
  shell: ShellEnv,
) => { stdout?: string; stderr?: string; code?: number };

function fileError(
  name: string,
  error: unknown,
): { stderr: string; code: number } {
  if (error instanceof FsError) {
    return {
      stderr: `${name}: ${error.message.replace(/^[A-Z]+: /, "")}\n`,
      code: 1,
    };
  }
  throw error;
}

const HOST_PATTERN = /^[A-Za-z0-9.-]+$/;

const COMMANDS: Record<string, CommandImpl> = {
  echo: (args) => ({ stdout: `${args.join(" ")}\n` }),
  whoami: (_args, _stdin, shell) => ({ stdout: `${shell.user}\n` }),
  id: (_args, _stdin, shell) => ({
    stdout: `uid=1001(${shell.user}) gid=1001(${shell.user}) groups=1001(${shell.user})\n`,
  }),
  hostname: (_args, _stdin, shell) => ({ stdout: `${shell.hostname}\n` }),
  pwd: (_args, _stdin, shell) => ({ stdout: `${shell.fs.cwd}\n` }),
  uname: (args) => ({
    stdout: args.includes("-a")
      ? "Linux web-01 6.8.0-lab #1 SMP x86_64 GNU/Linux\n"
      : "Linux\n",
  }),
  env: (_args, _stdin, shell) => ({
    stdout: Object.entries(shell.env)
      .map(([key, value]) => `${key}=${value}\n`)
      .join(""),
  }),
  printenv: (args, _stdin, shell) => {
    if (args.length === 0) return COMMANDS.env(args, "", shell);
    const value = shell.env[args[0]];
    return value === undefined ? { code: 1 } : { stdout: `${value}\n` };
  },
  cat: (args, stdin, shell) => {
    const files = args.filter((a) => !a.startsWith("-"));
    if (files.length === 0) return { stdout: stdin };
    let stdout = "";
    for (const file of files) {
      try {
        stdout += shell.fs.readFile(file);
      } catch (error) {
        return { stdout, ...fileError("cat", error) };
      }
    }
    return { stdout };
  },
  head: (args, stdin, shell) => {
    const nIndex = args.indexOf("-n");
    const count = nIndex >= 0 ? Number(args[nIndex + 1]) : 10;
    // -nがあるときだけ、その次の数値を引数から外す
    const files = args.filter(
      (a, i) => !a.startsWith("-") && (nIndex < 0 || i !== nIndex + 1),
    );
    let text = stdin;
    if (files.length > 0) {
      try {
        text = shell.fs.readFile(files[0]);
      } catch (error) {
        return fileError("head", error);
      }
    }
    // 末尾の改行で空の行が増えないよう、先に外してから行に分ける
    const trimmed = text.endsWith("\n") ? text.slice(0, -1) : text;
    const lines = trimmed === "" ? [] : trimmed.split("\n").slice(0, count);
    return { stdout: lines.join("\n") + (lines.length > 0 ? "\n" : "") };
  },
  ls: (args, _stdin, shell) => {
    const all = args.some((a) => a.startsWith("-") && a.includes("a"));
    const targets = args.filter((a) => !a.startsWith("-"));
    const target = targets[0] ?? ".";
    try {
      if (!shell.fs.isDirectory(target)) {
        shell.fs.readFile(target);
        return { stdout: `${target}\n` };
      }
      const names = shell.fs
        .readdir(target)
        .filter((name) => all || !name.startsWith("."));
      return { stdout: names.map((n) => `${n}\n`).join("") };
    } catch (error) {
      return fileError("ls", error);
    }
  },
  grep: (args, stdin, shell) => {
    const rest = args.filter((a) => !a.startsWith("-"));
    const pattern = rest[0];
    if (pattern === undefined)
      return { stderr: "grep: パターンがありません\n", code: 2 };
    let text = stdin;
    if (rest[1]) {
      try {
        text = shell.fs.readFile(rest[1]);
      } catch (error) {
        return fileError("grep", error);
      }
    }
    const lower = args.includes("-i");
    const lines = text
      .split("\n")
      .filter((line) =>
        lower
          ? line.toLowerCase().includes(pattern.toLowerCase())
          : line.includes(pattern),
      );
    return {
      stdout: lines.map((l) => `${l}\n`).join(""),
      code: lines.length > 0 ? 0 : 1,
    };
  },
  wc: (args, stdin, shell) => {
    const files = args.filter((a) => !a.startsWith("-"));
    let text = stdin;
    if (files[0]) {
      try {
        text = shell.fs.readFile(files[0]);
      } catch (error) {
        return fileError("wc", error);
      }
    }
    // wc -lは改行の個数を数える
    const lines = text.split("\n").length - 1;
    return { stdout: `${lines}\n` };
  },
  ping: (args) => {
    const host = args.filter(
      (a, i) => !a.startsWith("-") && args[i - 1] !== "-c",
    )[0];
    if (!host) return { stderr: "ping: 宛先を指定してください\n", code: 2 };
    if (!HOST_PATTERN.test(host)) {
      return { stderr: `ping: ${host}: 名前を解決できません\n`, code: 2 };
    }
    return {
      stdout:
        `PING ${host} 56(84) bytes of data.\n` +
        `64 bytes from ${host}: icmp_seq=1 ttl=57 time=<所要時間> ms\n\n` +
        `--- ${host} ping statistics ---\n` +
        `1 packets transmitted, 1 received, 0% packet loss\n`,
    };
  },
  nslookup: (args) => {
    const host = args.filter((a) => !a.startsWith("-"))[0];
    if (!host) return { stderr: "nslookup: 名前を指定してください\n", code: 1 };
    if (!HOST_PATTERN.test(host)) {
      return { stdout: `** server can't find ${host}: NXDOMAIN\n`, code: 1 };
    }
    return {
      stdout: `Server:\t\t10.0.0.2\nAddress:\t10.0.0.2#53\n\nName:\t${host}\nAddress: 203.0.113.10\n`,
    };
  },
  curl: (args, _stdin, shell) => {
    const url = args.filter((a) => !a.startsWith("-"))[0];
    if (!url) return { stderr: "curl: URLを指定してください\n", code: 2 };
    if (!shell.httpGet)
      return { stderr: "curl: この環境では通信できません\n", code: 7 };
    try {
      const response = shell.httpGet(url);
      return { stdout: response.body };
    } catch (error) {
      return {
        stderr: `curl: ${error instanceof Error ? error.message : String(error)}\n`,
        code: 6,
      };
    }
  },
  rm: (args) => ({
    stderr: `rm: ${args.filter((a) => !a.startsWith("-"))[0] ?? ""}: 許可がありません（演習環境では削除できません）\n`,
    code: 1,
  }),
  sleep: () => ({}),
  true: () => ({}),
  false: () => ({ code: 1 }),
};

export const SHELL_COMMAND_NAMES = Object.keys(COMMANDS).sort();

const MAX_DEPTH = 4;

function expandWord(
  word: Word,
  shell: ShellEnv,
  trace: ShellCommand[],
  depth: number,
): string {
  let out = "";
  for (const part of word.parts) {
    if (part.kind === "text") out += part.value;
    else if (part.kind === "variable") out += shell.env[part.name] ?? "";
    else {
      if (depth >= MAX_DEPTH) {
        throw new ShellSyntaxError("sh: コマンド置換の入れ子が深すぎます");
      }
      const inner = runLine(part.command, shell, depth + 1);
      for (const command of inner.commands) {
        trace.push({ ...command, substituted: true });
      }
      out += inner.stdout.replace(/\n+$/, "");
    }
  }
  return out;
}

function runLine(line: string, shell: ShellEnv, depth: number): ShellRun {
  const trace: ShellCommand[] = [];
  let parsed: ParsedLine;
  try {
    parsed = parseCommandLine(line);
  } catch (error) {
    if (error instanceof ShellSyntaxError) {
      return {
        stdout: "",
        stderr: `${error.message}\n`,
        code: 2,
        commands: [],
      };
    }
    throw error;
  }
  let stdout = "";
  let stderr = "";
  let code = 0;
  let pipeInput = "";
  for (let i = 0; i < parsed.commands.length; i++) {
    const previous = i > 0 ? parsed.operators[i - 1] : undefined;
    if (previous === "&&" && code !== 0) continue;
    if (previous === "||" && code === 0) continue;
    const command = parsed.commands[i];
    let argv: string[];
    try {
      argv = command.words.map((word) => expandWord(word, shell, trace, depth));
    } catch (error) {
      if (error instanceof ShellSyntaxError) {
        stderr += `${error.message}\n`;
        code = 2;
        continue;
      }
      throw error;
    }
    const impl = COMMANDS[argv[0]];
    const result = impl
      ? impl(argv.slice(1), previous === "|" ? pipeInput : "", shell)
      : { stderr: `sh: ${argv[0]}: コマンドが見つかりません\n`, code: 127 };
    const out = result.stdout ?? "";
    const err = result.stderr ?? "";
    code = result.code ?? 0;
    trace.push({ argv, stdout: out, stderr: err, code });
    stderr += err;
    const next = parsed.operators[i];
    if (command.redirect) {
      const target = expandWord(command.redirect, shell, trace, depth);
      try {
        const before =
          command.append && shell.fs.exists(target)
            ? shell.fs.readFile(target)
            : "";
        shell.fs.writeFile(target, before + out);
      } catch (error) {
        if (!(error instanceof FsError)) throw error;
        stderr += `sh: ${target}: 書き込めません\n`;
        code = 1;
      }
      pipeInput = "";
    } else if (next === "|") {
      pipeInput = out;
    } else {
      stdout += out;
      pipeInput = "";
    }
  }
  return { stdout, stderr, code, commands: trace };
}

/** シェルを通して1行を実行する。区切り文字・置換・変数展開がすべて解釈される */
export function shellExec(line: string, shell: ShellEnv): ShellRun {
  return runLine(line, shell, 0);
}

/**
 * シェルを通さずに1つのコマンドを実行する。
 * 引数は配列のまま渡るので、; や $( ) を含んでいてもただの文字として扱われる
 */
export function shellExecFile(
  file: string,
  args: string[],
  shell: ShellEnv,
): ShellRun {
  const impl = COMMANDS[file];
  const result = impl
    ? impl(args, "", shell)
    : { stderr: `${file}: コマンドが見つかりません\n`, code: 127 };
  const command: ShellCommand = {
    argv: [file, ...args],
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
    code: result.code ?? 0,
  };
  return {
    stdout: command.stdout,
    stderr: command.stderr,
    code: command.code,
    commands: [command],
  };
}
