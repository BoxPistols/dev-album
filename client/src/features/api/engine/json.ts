// JSONを読み、読めないときは「何行目の何が原因か」を日本語で返す。
// JSON.parseのエラー文はブラウザごとに違うので、位置と理由を自分で求める

export type JsonValue =
  null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

export type JsonObject = { [key: string]: JsonValue };

export type JsonResult =
  { ok: true; value: JsonValue } | { ok: false; line: number; reason: string };

class JsonProblem extends Error {
  constructor(
    readonly index: number,
    readonly reason: string,
  ) {
    super(reason);
  }
}

const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const LITERALS: [string, JsonValue][] = [
  ["true", true],
  ["false", false],
  ["null", null],
];

class Reader {
  private at = 0;
  constructor(private readonly text: string) {}

  read(): JsonValue {
    const value = this.value();
    this.space();
    if (this.at < this.text.length) {
      throw new JsonProblem(this.at, "JSONが終わったあとに、余分な文字がある");
    }
    return value;
  }

  private space() {
    while (/[ \t\n\r]/.test(this.text[this.at] ?? "")) this.at++;
  }

  private value(): JsonValue {
    this.space();
    const char = this.text[this.at];
    if (char === undefined) {
      throw new JsonProblem(this.at, "途中で終わっている");
    }
    if (char === "{") return this.object();
    if (char === "[") return this.array();
    if (char === '"') return this.string();
    for (const [word, value] of LITERALS) {
      if (this.text.startsWith(word, this.at)) {
        this.at += word.length;
        return value;
      }
    }
    NUMBER.lastIndex = this.at;
    const number = NUMBER.exec(this.text);
    if (number) {
      this.at += number[0].length;
      return Number(number[0]);
    }
    if (/['“”「『]/.test(char)) {
      throw new JsonProblem(this.at, '文字列を囲む記号が違う。半角の " で囲む');
    }
    throw new JsonProblem(this.at, `値の位置に「${char}」がある`);
  }

  private object(): JsonValue {
    const out: JsonObject = {};
    this.at++;
    this.space();
    if (this.text[this.at] === "}") {
      this.at++;
      return out;
    }
    for (;;) {
      this.space();
      const char = this.text[this.at];
      if (char === "}") {
        throw new JsonProblem(this.at, "最後の項目のあとに「,」が残っている");
      }
      if (char === undefined) {
        throw new JsonProblem(this.at, "「}」で閉じていない");
      }
      if (char !== '"') {
        throw new JsonProblem(this.at, '項目の名前を " で囲んでいない');
      }
      const key = this.string();
      this.space();
      if (this.text[this.at] !== ":") {
        throw new JsonProblem(this.at, `「${key}」のあとに「:」が無い`);
      }
      this.at++;
      out[key] = this.value();
      this.space();
      const next = this.text[this.at];
      this.at++;
      if (next === "}") return out;
      if (next !== ",") {
        throw new JsonProblem(
          this.at - 1,
          next === undefined
            ? "「}」で閉じていない"
            : `「${key}」の値のあとに「,」が無い`,
        );
      }
    }
  }

  private array(): JsonValue {
    const out: JsonValue[] = [];
    this.at++;
    this.space();
    if (this.text[this.at] === "]") {
      this.at++;
      return out;
    }
    for (;;) {
      this.space();
      if (this.text[this.at] === "]") {
        throw new JsonProblem(this.at, "最後の値のあとに「,」が残っている");
      }
      out.push(this.value());
      this.space();
      const next = this.text[this.at];
      this.at++;
      if (next === "]") return out;
      if (next !== ",") {
        throw new JsonProblem(
          this.at - 1,
          next === undefined
            ? "「]」で閉じていない"
            : "値と値のあいだに「,」が無い",
        );
      }
    }
  }

  private string(): string {
    const start = this.at;
    this.at++;
    while (this.at < this.text.length) {
      const char = this.text[this.at];
      if (char === "\n") break;
      if (char === "\\") {
        this.at += 2;
        continue;
      }
      this.at++;
      if (char === '"') {
        try {
          return JSON.parse(this.text.slice(start, this.at)) as string;
        } catch {
          throw new JsonProblem(start, "文字列の中に、使えない書き方がある");
        }
      }
    }
    throw new JsonProblem(start, '文字列が " で閉じていない');
  }
}

export function parseJson(text: string): JsonResult {
  try {
    return { ok: true, value: new Reader(text).read() };
  } catch (error) {
    if (!(error instanceof JsonProblem)) throw error;
    const line = text.slice(0, error.index).split("\n").length;
    return { ok: false, line, reason: error.reason };
  }
}

export const isObject = (value: unknown): value is JsonObject =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const toJson = (value: unknown) => JSON.stringify(value, null, 2);
