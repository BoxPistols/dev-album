// OpenAPIの文書を書くのに使う範囲だけの、小さなYAMLの読み取り。
// 入れ子の「名前: 値」・「- 」の一覧・1行の[ ]と{ }・引用符・コメントを読む。
// 読めなかったときは、何行目がどう読めないかを返す

import { MAX_DEPTH, type JsonObject, type JsonValue } from "../engine/json";

export type YamlResult =
  | {
      ok: true;
      value: JsonValue;
      /** 値の場所（JSON Pointer）から、書いてある行へ */
      lines: Map<string, number>;
    }
  | { ok: false; line: number; reason: string };

interface Line {
  no: number;
  indent: number;
  text: string;
}

class YamlError extends Error {
  constructor(
    readonly line: number,
    readonly reason: string,
  ) {
    super(reason);
  }
}

/** JSON Pointerの1段ぶん。「/」と「~」を置き換える（RFC 6901） */
export const pointerToken = (key: string) =>
  key.replaceAll("~", "~0").replaceAll("/", "~1");

/** 引用符の外にある「 #」から後ろを落とす */
function stripComment(text: string): string {
  let quote = "";
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quote) {
      if (char === "\\" && quote === '"') i++;
      else if (char === quote) quote = "";
    } else if (
      (char === '"' || char === "'") &&
      (i === 0 || /[\s[{,:]/.test(text[i - 1]))
    ) {
      quote = char;
    } else if (char === "#" && (i === 0 || /\s/.test(text[i - 1]))) {
      return text.slice(0, i);
    }
  }
  return text;
}

function toLines(source: string): Line[] {
  return source.split("\n").flatMap((raw, i): Line[] => {
    const text = stripComment(raw).trimEnd();
    if (text.trim() === "" || text === "---") return [];
    const space = /^\s*/.exec(text)?.[0] ?? "";
    if (space.includes("\t")) {
      throw new YamlError(
        i + 1,
        "字下げにタブは使えません。半角スペースにします",
      );
    }
    if (space.includes("\u3000")) {
      throw new YamlError(
        i + 1,
        "字下げに全角スペースがあります。半角にします",
      );
    }
    return [{ no: i + 1, indent: space.length, text: text.trim() }];
  });
}

const SPECIAL: Record<string, JsonValue> = {
  "": null,
  "~": null,
  null: null,
  Null: null,
  NULL: null,
  true: true,
  True: true,
  TRUE: true,
  false: false,
  False: false,
  FALSE: false,
};

/** 引用符の無い値を、型に直す（YAML 1.2のコアスキーマの決まり） */
function plain(text: string): JsonValue {
  if (Object.hasOwn(SPECIAL, text)) return SPECIAL[text];
  if (/^[-+]?(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?$/.test(text)) {
    return Number(text);
  }
  return text;
}

const TOO_DEEP = "入れ子が深すぎます";

/** 1行に収まる値を、先頭から読む */
class FlowReader {
  private at = 0;
  private depth = 0;

  constructor(
    private readonly text: string,
    private readonly line: number,
  ) {}

  private fail(reason: string): never {
    throw new YamlError(this.line, reason);
  }

  private skip() {
    while (/\s/.test(this.text[this.at] ?? "")) this.at++;
  }

  /** 行の全体を1つの値として読む */
  whole(): JsonValue {
    const first = this.text[0];
    if ("|>&*!%@`".includes(first)) {
      this.fail(`この欄では「${first}」から始まる値は使えません`);
    }
    if (first === "[" || first === "{" || first === '"' || first === "'") {
      const value = this.value();
      this.skip();
      if (this.at < this.text.length) {
        this.fail("値のあとに、読めない文字が続いています");
      }
      return value;
    }
    if (/:\s|:$/.test(this.text)) {
      this.fail("値の中に「: 」があるときは、値を引用符で囲みます");
    }
    return plain(this.text);
  }

  private value(): JsonValue {
    this.skip();
    const char = this.text[this.at];
    if (char === "[" || char === "{") {
      if (++this.depth > MAX_DEPTH) this.fail(TOO_DEEP);
      const value = char === "[" ? this.list() : this.map();
      this.depth--;
      return value;
    }
    if (char === '"' || char === "'") return this.quoted(char);
    const start = this.at;
    while (
      this.at < this.text.length &&
      !/[,\]}]/.test(this.text[this.at]) &&
      !/^:(\s|$)/.test(this.text.slice(this.at))
    ) {
      this.at++;
    }
    return plain(this.text.slice(start, this.at).trim());
  }

  private quoted(quote: string): string {
    this.at++;
    let out = "";
    while (this.at < this.text.length) {
      const char = this.text[this.at++];
      if (char === quote) {
        if (quote === "'" && this.text[this.at] === "'") {
          out += "'";
          this.at++;
          continue;
        }
        return out;
      }
      if (char === "\\" && quote === '"') {
        const next = this.text[this.at++];
        out += { n: "\n", t: "\t" }[next] ?? next;
      } else {
        out += char;
      }
    }
    return this.fail(`引用符（${quote}）が閉じていません`);
  }

  private list(): JsonValue[] {
    this.at++;
    const out: JsonValue[] = [];
    for (;;) {
      this.skip();
      if (this.text[this.at] === "]") break;
      if (this.at >= this.text.length) this.fail("「]」で閉じていません");
      out.push(this.value());
      this.skip();
      if (this.text[this.at] === ",") this.at++;
      else if (this.text[this.at] !== "]") this.fail("「]」で閉じていません");
    }
    this.at++;
    return out;
  }

  private map(): JsonObject {
    this.at++;
    const out: JsonObject = {};
    for (;;) {
      this.skip();
      if (this.text[this.at] === "}") break;
      if (this.at >= this.text.length) this.fail("「}」で閉じていません");
      const key = this.value();
      this.skip();
      if (this.text[this.at] !== ":") {
        this.fail("{ }の中は「名前: 値」の形にします");
      }
      this.at++;
      out[String(key)] = this.value();
      this.skip();
      if (this.text[this.at] === ",") this.at++;
      else if (this.text[this.at] !== "}") this.fail("「}」で閉じていません");
    }
    this.at++;
    return out;
  }
}

const KEY =
  /^("(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^\s"'[{][^:]*?(?::[^\s:][^:]*?)*)\s*:(?:\s+(.*))?$/;

const MISALIGNED = "字下げが、上のどの行ともそろっていません";

const isItem = (text: string) => text === "-" || text.startsWith("- ");

class BlockReader {
  private at = 0;
  private depth = 0;
  readonly positions = new Map<string, number>();

  constructor(private readonly lines: Line[]) {}

  read(): JsonValue {
    if (this.lines.length === 0) return null;
    const first = this.lines[0];
    const value = this.block(first.indent, "");
    const rest = this.lines[this.at];
    if (rest) {
      throw new YamlError(rest.no, MISALIGNED);
    }
    return value;
  }

  private block(indent: number, pointer: string): JsonValue {
    const line = this.lines[this.at];
    if (isItem(line.text) || KEY.test(line.text)) {
      if (++this.depth > MAX_DEPTH) throw new YamlError(line.no, TOO_DEEP);
      const value = isItem(line.text)
        ? this.list(indent, pointer)
        : this.map(indent, pointer);
      this.depth--;
      return value;
    }
    if (this.lines.length === 1) {
      this.at++;
      return new FlowReader(line.text, line.no).whole();
    }
    throw new YamlError(line.no, this.whyNotKey(line.text));
  }

  private whyNotKey(text: string): string {
    if (text.includes("：")) return "コロンが全角です。半角の「:」にします";
    if (/^[^\s:]+:\S/.test(text)) {
      return "「:」のあとに、半角スペースを1つ入れます";
    }
    return "「名前: 値」の形になっていません。「:」が抜けていないかを見ます";
  }

  private map(indent: number, pointer: string): JsonObject {
    const out: JsonObject = {};
    for (;;) {
      const line = this.lines[this.at];
      if (!line || line.indent < indent) return out;
      if (line.indent > indent) {
        const above = this.lines[this.at - 1];
        throw new YamlError(
          line.no,
          above && above.indent < line.indent
            ? "字下げが、すぐ上の行より深くなっています。同じ深さにそろえます"
            : MISALIGNED,
        );
      }
      if (isItem(line.text)) {
        throw new YamlError(
          line.no,
          "「名前: 値」の並びの中に、「- 」の項目が混ざっています",
        );
      }
      const match = KEY.exec(line.text);
      if (!match) throw new YamlError(line.no, this.whyNotKey(line.text));
      const [, rawKey, rest = ""] = match;
      const key = /^["']/.test(rawKey)
        ? String(new FlowReader(rawKey, line.no).whole())
        : rawKey.trim();
      if (Object.hasOwn(out, key)) {
        throw new YamlError(line.no, `「${key}」が2回書かれています`);
      }
      const child = `${pointer}/${pointerToken(key)}`;
      this.positions.set(child, line.no);
      this.at++;
      out[key] = rest
        ? new FlowReader(rest, line.no).whole()
        : this.nested(indent, child);
    }
  }

  /** 値が次の行から始まるとき。一覧の「- 」は、親と同じ深さでもよい */
  private nested(indent: number, pointer: string): JsonValue {
    const next = this.lines[this.at];
    if (!next) return null;
    if (next.indent > indent) return this.block(next.indent, pointer);
    if (next.indent === indent && isItem(next.text)) {
      return this.list(indent, pointer);
    }
    return null;
  }

  private list(indent: number, pointer: string): JsonValue[] {
    const out: JsonValue[] = [];
    for (;;) {
      const line = this.lines[this.at];
      if (!line || line.indent < indent || !isItem(line.text)) return out;
      if (line.indent > indent) {
        throw new YamlError(line.no, "「-」の位置を、上の項目とそろえます");
      }
      const child = `${pointer}/${out.length}`;
      this.positions.set(child, line.no);
      const rest = line.text.slice(1).trimStart();
      if (rest === "") {
        this.at++;
        out.push(this.nested(indent, child));
      } else if (KEY.test(rest)) {
        // 「- name: id」は、nameの位置から始まる「名前: 値」の並びとして読む
        const offset = line.text.length - rest.length;
        this.lines[this.at] = {
          ...line,
          indent: indent + offset,
          text: rest,
        };
        out.push(this.map(indent + offset, child));
      } else {
        this.at++;
        out.push(new FlowReader(rest, line.no).whole());
      }
    }
  }
}

export function parseYaml(source: string): YamlResult {
  try {
    const reader = new BlockReader(toLines(source));
    return { ok: true, value: reader.read(), lines: reader.positions };
  } catch (error) {
    if (error instanceof YamlError) {
      return { ok: false, line: error.line, reason: error.reason };
    }
    throw error;
  }
}
