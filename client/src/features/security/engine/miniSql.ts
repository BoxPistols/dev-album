// 演習用の小さなSQLエンジン。
// SQLインジェクションを「実際に構文が変わって、実際に別の結果が返る」形で体験させるために、
// 文字列を本当に字句解析・構文解析して評価する。決め打ちの文字列一致では判定しない。
//
// 対応範囲（MySQLに寄せている）
// - SELECT [DISTINCT] 列|* FROM表 [WHERE式] [ORDER BY列 [ASC|DESC]] [LIMIT n [OFFSET m]]
// - UNION [ALL] SELECT ...（列数が合わないと実物と同じくエラーになる）
// - INSERT INTO表 (列, ...) VALUES (式, ...) / UPDATE表SET列 = 式 [WHERE式] / DELETE FROM表 [WHERE式] / DROP TABLE表
// - 文字列は'...'と"..."。''と\'のどちらでも引用符を埋め込める
// - コメントは -- と # と /* */
// - information_schema.tables / information_schema.columnsで表と列の名前を引ける
// - プレースホルダ ? は構文解析の後で値として束縛する（だから入力が構文になりえない）

export type SqlValue = string | number | null;
export type SqlRow = Record<string, SqlValue>;

export interface SqlTable {
  columns: string[];
  rows: SqlRow[];
}

export interface SqlToken {
  type:
    | "keyword"
    | "identifier"
    | "string"
    | "number"
    | "operator"
    | "punctuation"
    | "placeholder"
    | "comment";
  text: string;
  start: number;
  end: number;
  /** 文字列リテラルの中身（引用符を外し、エスケープを戻したもの） */
  value?: string;
  /** 閉じ引用符がないまま文末に達した文字列 */
  unterminated?: boolean;
}

export interface SqlResult {
  columns: string[];
  rows: SqlRow[];
  /** INSERT / UPDATE / DELETEで変わった行数 */
  changes: number;
  /** 実行した文の種類 */
  statements: string[];
}

export class SqlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SqlError";
  }
}

const KEYWORDS = new Set([
  "SELECT",
  "DISTINCT",
  "FROM",
  "WHERE",
  "AND",
  "OR",
  "NOT",
  "LIKE",
  "IN",
  "IS",
  "NULL",
  "TRUE",
  "FALSE",
  "ORDER",
  "BY",
  "ASC",
  "DESC",
  "LIMIT",
  "OFFSET",
  "UNION",
  "ALL",
  "INSERT",
  "INTO",
  "VALUES",
  "UPDATE",
  "SET",
  "DELETE",
  "DROP",
  "TABLE",
  "AS",
]);

const TWO_CHAR_OPERATORS = ["<=", ">=", "!=", "<>", "||"];

export function tokenizeSql(sql: string): SqlToken[] {
  const tokens: SqlToken[] = [];
  let i = 0;
  while (i < sql.length) {
    const ch = sql[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    const start = i;
    // コメント。MySQLは「--」の後に空白が要るが、演習では空白なしも受け付ける
    if ((ch === "-" && sql[i + 1] === "-") || ch === "#") {
      while (i < sql.length && sql[i] !== "\n") i++;
      tokens.push({
        type: "comment",
        text: sql.slice(start, i),
        start,
        end: i,
      });
      continue;
    }
    if (ch === "/" && sql[i + 1] === "*") {
      const close = sql.indexOf("*/", i + 2);
      i = close === -1 ? sql.length : close + 2;
      tokens.push({
        type: "comment",
        text: sql.slice(start, i),
        start,
        end: i,
      });
      continue;
    }
    if (ch === "'" || ch === '"') {
      let value = "";
      let closed = false;
      i++;
      while (i < sql.length) {
        if (sql[i] === "\\" && i + 1 < sql.length) {
          value += sql[i + 1];
          i += 2;
        } else if (sql[i] === ch && sql[i + 1] === ch) {
          value += ch;
          i += 2;
        } else if (sql[i] === ch) {
          closed = true;
          i++;
          break;
        } else {
          value += sql[i];
          i++;
        }
      }
      tokens.push({
        type: "string",
        text: sql.slice(start, i),
        start,
        end: i,
        value,
        unterminated: !closed,
      });
      continue;
    }
    if (/[0-9]/.test(ch)) {
      while (i < sql.length && /[0-9.]/.test(sql[i])) i++;
      tokens.push({ type: "number", text: sql.slice(start, i), start, end: i });
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      while (i < sql.length && /[A-Za-z0-9_.]/.test(sql[i])) i++;
      const text = sql.slice(start, i);
      tokens.push({
        type: KEYWORDS.has(text.toUpperCase()) ? "keyword" : "identifier",
        text,
        start,
        end: i,
      });
      continue;
    }
    if (ch === "?") {
      i++;
      tokens.push({ type: "placeholder", text: "?", start, end: i });
      continue;
    }
    const two = sql.slice(i, i + 2);
    if (TWO_CHAR_OPERATORS.includes(two)) {
      i += 2;
      tokens.push({ type: "operator", text: two, start, end: i });
      continue;
    }
    if ("=<>+-*/%".includes(ch)) {
      i++;
      tokens.push({ type: "operator", text: ch, start, end: i });
      continue;
    }
    if ("(),;".includes(ch)) {
      i++;
      tokens.push({ type: "punctuation", text: ch, start, end: i });
      continue;
    }
    throw new SqlError(`SQLとして読めない文字があります: ${ch}`);
  }
  return tokens;
}

// ── 構文木 ──

type Expr =
  | { kind: "literal"; value: SqlValue }
  | { kind: "column"; name: string }
  | { kind: "param"; index: number }
  | { kind: "star" }
  | { kind: "unary"; op: "NOT" | "-"; operand: Expr }
  | { kind: "binary"; op: string; left: Expr; right: Expr }
  | { kind: "in"; left: Expr; list: Expr[]; negated: boolean }
  | { kind: "isNull"; left: Expr; negated: boolean }
  | { kind: "call"; name: string; args: Expr[] };

interface SelectCore {
  distinct: boolean;
  columns: { expr: Expr; alias?: string; text: string }[];
  table?: string;
  where?: Expr;
}

type Statement =
  | {
      kind: "select";
      cores: SelectCore[];
      unionAll: boolean[];
      orderBy?: { expr: Expr; desc: boolean }[];
      limit?: number;
      offset?: number;
    }
  | { kind: "insert"; table: string; columns: string[]; values: Expr[] }
  | {
      kind: "update";
      table: string;
      sets: { column: string; value: Expr }[];
      where?: Expr;
    }
  | { kind: "delete"; table: string; where?: Expr }
  | { kind: "drop"; table: string };

class Parser {
  private pos = 0;
  private paramCount = 0;
  private readonly tokens: SqlToken[];

  constructor(
    tokens: SqlToken[],
    private readonly sql: string,
  ) {
    this.tokens = tokens.filter((t) => t.type !== "comment");
  }

  parseAll(): Statement[] {
    const statements: Statement[] = [];
    while (this.pos < this.tokens.length) {
      if (this.isPunct(";")) {
        this.pos++;
        continue;
      }
      statements.push(this.parseStatement());
      if (this.pos < this.tokens.length && !this.isPunct(";")) {
        throw this.syntaxError();
      }
    }
    if (statements.length === 0) throw new SqlError("SQL文が空です");
    return statements;
  }

  get params(): number {
    return this.paramCount;
  }

  private peek(): SqlToken | undefined {
    return this.tokens[this.pos];
  }

  private syntaxError(): SqlError {
    const token = this.peek();
    if (!token) {
      return new SqlError("SQL構文エラー: 文が途中で終わっています");
    }
    if (token.unterminated) {
      return new SqlError(
        `SQL構文エラー: 引用符が閉じていません。${token.text.slice(0, 30)} 付近`,
      );
    }
    return new SqlError(
      `SQL構文エラー: ${this.sql.slice(token.start, token.start + 30)} 付近`,
    );
  }

  private isKeyword(word: string): boolean {
    const token = this.peek();
    return token?.type === "keyword" && token.text.toUpperCase() === word;
  }

  private isPunct(text: string): boolean {
    const token = this.peek();
    return token?.type === "punctuation" && token.text === text;
  }

  private isOperator(...ops: string[]): boolean {
    const token = this.peek();
    return token?.type === "operator" && ops.includes(token.text);
  }

  private acceptKeyword(word: string): boolean {
    if (this.isKeyword(word)) {
      this.pos++;
      return true;
    }
    return false;
  }

  private expectKeyword(word: string): void {
    if (!this.acceptKeyword(word)) throw this.syntaxError();
  }

  private expectPunct(text: string): void {
    if (!this.isPunct(text)) throw this.syntaxError();
    this.pos++;
  }

  private identifier(): string {
    const token = this.peek();
    if (token?.type !== "identifier") throw this.syntaxError();
    this.pos++;
    return token.text;
  }

  private parseStatement(): Statement {
    if (this.isKeyword("SELECT")) return this.parseSelect();
    if (this.acceptKeyword("INSERT")) {
      this.expectKeyword("INTO");
      const table = this.identifier();
      this.expectPunct("(");
      const columns = [this.identifier()];
      while (this.isPunct(",")) {
        this.pos++;
        columns.push(this.identifier());
      }
      this.expectPunct(")");
      this.expectKeyword("VALUES");
      this.expectPunct("(");
      const values = [this.parseExpr()];
      while (this.isPunct(",")) {
        this.pos++;
        values.push(this.parseExpr());
      }
      this.expectPunct(")");
      if (values.length !== columns.length) {
        throw new SqlError("列の数と値の数が合いません");
      }
      return { kind: "insert", table, columns, values };
    }
    if (this.acceptKeyword("UPDATE")) {
      const table = this.identifier();
      this.expectKeyword("SET");
      const sets: { column: string; value: Expr }[] = [];
      do {
        if (sets.length > 0) this.pos++;
        const column = this.identifier();
        if (!this.isOperator("=")) throw this.syntaxError();
        this.pos++;
        sets.push({ column, value: this.parseExpr() });
      } while (this.isPunct(","));
      const where = this.acceptKeyword("WHERE") ? this.parseExpr() : undefined;
      return { kind: "update", table, sets, where };
    }
    if (this.acceptKeyword("DELETE")) {
      this.expectKeyword("FROM");
      const table = this.identifier();
      const where = this.acceptKeyword("WHERE") ? this.parseExpr() : undefined;
      return { kind: "delete", table, where };
    }
    if (this.acceptKeyword("DROP")) {
      this.expectKeyword("TABLE");
      return { kind: "drop", table: this.identifier() };
    }
    throw this.syntaxError();
  }

  private parseSelect(): Statement {
    const cores = [this.parseSelectCore()];
    const unionAll: boolean[] = [];
    while (this.acceptKeyword("UNION")) {
      unionAll.push(this.acceptKeyword("ALL"));
      cores.push(this.parseSelectCore());
    }
    let orderBy: { expr: Expr; desc: boolean }[] | undefined;
    if (this.acceptKeyword("ORDER")) {
      this.expectKeyword("BY");
      orderBy = [];
      do {
        if (orderBy.length > 0) this.pos++;
        const expr = this.parseExpr();
        const desc = this.acceptKeyword("DESC");
        if (!desc) this.acceptKeyword("ASC");
        orderBy.push({ expr, desc });
      } while (this.isPunct(","));
    }
    let limit: number | undefined;
    let offset: number | undefined;
    if (this.acceptKeyword("LIMIT")) {
      limit = this.numberLiteral();
      if (this.acceptKeyword("OFFSET")) offset = this.numberLiteral();
    }
    return { kind: "select", cores, unionAll, orderBy, limit, offset };
  }

  private numberLiteral(): number {
    const token = this.peek();
    if (token?.type !== "number") throw this.syntaxError();
    // LIMIT / OFFSETは数字だけの字句（0以上の整数）だけを受け付ける。1.0も断る
    if (!/^[0-9]+$/.test(token.text)) throw this.syntaxError();
    const value = Number(token.text);
    this.pos++;
    return value;
  }

  private parseSelectCore(): SelectCore {
    this.expectKeyword("SELECT");
    const distinct = this.acceptKeyword("DISTINCT");
    const columns: SelectCore["columns"] = [];
    do {
      if (columns.length > 0) this.pos++;
      const startToken = this.peek();
      if (this.isOperator("*")) {
        this.pos++;
        columns.push({ expr: { kind: "star" }, text: "*" });
        continue;
      }
      const expr = this.parseExpr();
      const endToken = this.tokens[this.pos - 1];
      let alias: string | undefined;
      if (this.acceptKeyword("AS")) alias = this.identifier();
      const text =
        startToken && endToken
          ? this.sql.slice(startToken.start, endToken.end)
          : "?";
      columns.push({ expr, alias, text });
    } while (this.isPunct(","));
    let table: string | undefined;
    if (this.acceptKeyword("FROM")) table = this.identifier();
    const where = this.acceptKeyword("WHERE") ? this.parseExpr() : undefined;
    return { distinct, columns, table, where };
  }

  // 優先順位: OR < AND < NOT < 比較 < 加減・連結 < 乗除 < 単項 < 一次式
  private parseExpr(): Expr {
    let left = this.parseAnd();
    while (this.isKeyword("OR") || this.isOperator("||")) {
      this.pos++;
      left = { kind: "binary", op: "OR", left, right: this.parseAnd() };
    }
    return left;
  }

  private parseAnd(): Expr {
    let left = this.parseNot();
    while (this.acceptKeyword("AND")) {
      left = { kind: "binary", op: "AND", left, right: this.parseNot() };
    }
    return left;
  }

  private parseNot(): Expr {
    if (this.acceptKeyword("NOT")) {
      return { kind: "unary", op: "NOT", operand: this.parseNot() };
    }
    return this.parseComparison();
  }

  private parseComparison(): Expr {
    const left = this.parseAdditive();
    if (this.isOperator("=", "!=", "<>", "<", "<=", ">", ">=")) {
      const op = this.tokens[this.pos++].text;
      return { kind: "binary", op, left, right: this.parseAdditive() };
    }
    if (this.acceptKeyword("LIKE")) {
      return { kind: "binary", op: "LIKE", left, right: this.parseAdditive() };
    }
    if (this.isKeyword("IS")) {
      this.pos++;
      const negated = this.acceptKeyword("NOT");
      this.expectKeyword("NULL");
      return { kind: "isNull", left, negated };
    }
    const save = this.pos;
    const negated = this.acceptKeyword("NOT");
    if (this.acceptKeyword("IN")) {
      this.expectPunct("(");
      const list = [this.parseExpr()];
      while (this.isPunct(",")) {
        this.pos++;
        list.push(this.parseExpr());
      }
      this.expectPunct(")");
      return { kind: "in", left, list, negated };
    }
    if (negated && this.acceptKeyword("LIKE")) {
      return {
        kind: "unary",
        op: "NOT",
        operand: {
          kind: "binary",
          op: "LIKE",
          left,
          right: this.parseAdditive(),
        },
      };
    }
    this.pos = save;
    return left;
  }

  private parseAdditive(): Expr {
    let left = this.parseMultiplicative();
    while (this.isOperator("+", "-")) {
      const op = this.tokens[this.pos++].text;
      left = { kind: "binary", op, left, right: this.parseMultiplicative() };
    }
    return left;
  }

  private parseMultiplicative(): Expr {
    let left = this.parseUnary();
    while (this.isOperator("*", "/", "%")) {
      const op = this.tokens[this.pos++].text;
      left = { kind: "binary", op, left, right: this.parseUnary() };
    }
    return left;
  }

  private parseUnary(): Expr {
    if (this.isOperator("-")) {
      this.pos++;
      return { kind: "unary", op: "-", operand: this.parseUnary() };
    }
    return this.parsePrimary();
  }

  private parsePrimary(): Expr {
    const token = this.peek();
    if (!token) throw this.syntaxError();
    if (token.type === "string") {
      if (token.unterminated) throw this.syntaxError();
      this.pos++;
      return { kind: "literal", value: token.value ?? "" };
    }
    if (token.type === "number") {
      this.pos++;
      return { kind: "literal", value: Number(token.text) };
    }
    if (token.type === "placeholder") {
      this.pos++;
      return { kind: "param", index: this.paramCount++ };
    }
    if (token.type === "keyword") {
      const word = token.text.toUpperCase();
      if (word === "NULL" || word === "TRUE" || word === "FALSE") {
        this.pos++;
        return {
          kind: "literal",
          value: word === "NULL" ? null : word === "TRUE" ? 1 : 0,
        };
      }
      throw this.syntaxError();
    }
    if (token.type === "punctuation" && token.text === "(") {
      this.pos++;
      const expr = this.parseExpr();
      this.expectPunct(")");
      return expr;
    }
    if (token.type === "identifier") {
      this.pos++;
      if (this.isPunct("(")) {
        this.pos++;
        const args: Expr[] = [];
        if (this.isOperator("*")) {
          this.pos++;
          args.push({ kind: "star" });
        } else if (!this.isPunct(")")) {
          args.push(this.parseExpr());
          while (this.isPunct(",")) {
            this.pos++;
            args.push(this.parseExpr());
          }
        }
        this.expectPunct(")");
        return { kind: "call", name: token.text.toUpperCase(), args };
      }
      return { kind: "column", name: token.text };
    }
    throw this.syntaxError();
  }
}

// ── 評価 ──

function toNumber(value: SqlValue): number {
  if (value === null) return 0;
  if (typeof value === "number") return value;
  const n = parseFloat(value);
  return Number.isNaN(n) ? 0 : n;
}

/** MySQLと同じく、数値に直して0以外なら真。'abc'は0、'1'は1として扱われる */
export function sqlTruthy(value: SqlValue): boolean {
  return value !== null && toNumber(value) !== 0;
}

function compare(a: SqlValue, b: SqlValue): number {
  if (typeof a === "number" || typeof b === "number") {
    return toNumber(a) - toNumber(b);
  }
  const left = String(a);
  const right = String(b);
  return left < right ? -1 : left > right ? 1 : 0;
}

function like(value: string, pattern: string): boolean {
  let source = "^";
  for (const ch of pattern) {
    if (ch === "%") source += "[\\s\\S]*";
    else if (ch === "_") source += "[\\s\\S]";
    else source += ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(source + "$", "i").test(value);
}

const AGGREGATES = new Set(["COUNT", "MAX", "MIN", "SUM"]);

export interface QueryOptions {
  /** セミコロン区切りで複数の文を実行できるか。既定は不可 */
  multi?: boolean;
}

export class MiniDb {
  private readonly tables = new Map<string, SqlTable>();

  constructor(initial: Record<string, SqlRow[]> = {}) {
    for (const [name, rows] of Object.entries(initial)) {
      this.createTable(name, rows);
    }
  }

  createTable(name: string, rows: SqlRow[], columns?: string[]): void {
    const cols = columns ?? (rows[0] ? Object.keys(rows[0]) : []);
    this.tables.set(name.toLowerCase(), {
      columns: cols,
      rows: rows.map((row) => ({ ...row })),
    });
  }

  tableNames(): string[] {
    return Array.from(this.tables.keys());
  }

  /** 表示用のコピーを返す */
  dump(): Record<string, SqlTable> {
    const out: Record<string, SqlTable> = {};
    this.tables.forEach((table, name) => {
      out[name] = {
        columns: [...table.columns],
        rows: table.rows.map((row) => ({ ...row })),
      };
    });
    return out;
  }

  query(
    sql: string,
    params: SqlValue[] = [],
    options: QueryOptions = {},
  ): SqlResult {
    const parser = new Parser(tokenizeSql(sql), sql);
    const statements = parser.parseAll();
    if (statements.length > 1 && !options.multi) {
      throw new SqlError(
        "SQL構文エラー: 1回の呼び出しで実行できる文は1つです（; で区切った2つ目の文は実行されません）",
      );
    }
    if (parser.params !== params.length) {
      throw new SqlError(
        `プレースホルダ ? の数（${parser.params}）と渡した値の数（${params.length}）が合いません`,
      );
    }
    let result: SqlResult = {
      columns: [],
      rows: [],
      changes: 0,
      statements: [],
    };
    for (const statement of statements) {
      const next = this.execute(statement, params);
      result = { ...next, statements: [...result.statements, statement.kind] };
    }
    return result;
  }

  private table(name: string): SqlTable {
    const lower = name.toLowerCase();
    if (lower === "information_schema.tables") {
      return {
        columns: ["table_name"],
        rows: this.tableNames().map((t) => ({ table_name: t })),
      };
    }
    if (lower === "information_schema.columns") {
      const rows: SqlRow[] = [];
      this.tables.forEach((table, tableName) => {
        for (const column of table.columns) {
          rows.push({ table_name: tableName, column_name: column });
        }
      });
      return { columns: ["table_name", "column_name"], rows };
    }
    const table = this.tables.get(lower);
    if (!table) throw new SqlError(`テーブル ${name} は存在しません`);
    return table;
  }

  private evaluate(
    expr: Expr,
    row: SqlRow | null,
    params: SqlValue[],
  ): SqlValue {
    switch (expr.kind) {
      case "literal":
        return expr.value;
      case "param":
        return params[expr.index] ?? null;
      case "star":
        throw new SqlError("* はこの位置では使えません");
      case "column": {
        const name = expr.name.includes(".")
          ? expr.name.slice(expr.name.lastIndexOf(".") + 1)
          : expr.name;
        if (!row) throw new SqlError(`列 ${expr.name} は存在しません`);
        const key = Object.keys(row).find(
          (k) => k.toLowerCase() === name.toLowerCase(),
        );
        if (key === undefined)
          throw new SqlError(`列 ${expr.name} は存在しません`);
        return row[key];
      }
      case "unary": {
        const value = this.evaluate(expr.operand, row, params);
        return expr.op === "NOT"
          ? sqlTruthy(value)
            ? 0
            : 1
          : -toNumber(value);
      }
      case "isNull": {
        const isNull = this.evaluate(expr.left, row, params) === null;
        return isNull !== expr.negated ? 1 : 0;
      }
      case "in": {
        const left = this.evaluate(expr.left, row, params);
        const found = expr.list.some(
          (item) => compare(left, this.evaluate(item, row, params)) === 0,
        );
        return found !== expr.negated ? 1 : 0;
      }
      case "binary": {
        if (expr.op === "AND") {
          return sqlTruthy(this.evaluate(expr.left, row, params)) &&
            sqlTruthy(this.evaluate(expr.right, row, params))
            ? 1
            : 0;
        }
        if (expr.op === "OR") {
          return sqlTruthy(this.evaluate(expr.left, row, params)) ||
            sqlTruthy(this.evaluate(expr.right, row, params))
            ? 1
            : 0;
        }
        const left = this.evaluate(expr.left, row, params);
        const right = this.evaluate(expr.right, row, params);
        if (expr.op === "LIKE") {
          return like(String(left ?? ""), String(right ?? "")) ? 1 : 0;
        }
        if (["=", "!=", "<>", "<", "<=", ">", ">="].includes(expr.op)) {
          // NULLとの比較は真にならない
          if (left === null || right === null) return 0;
          const c = compare(left, right);
          const ok =
            expr.op === "="
              ? c === 0
              : expr.op === "!=" || expr.op === "<>"
                ? c !== 0
                : expr.op === "<"
                  ? c < 0
                  : expr.op === "<="
                    ? c <= 0
                    : expr.op === ">"
                      ? c > 0
                      : c >= 0;
          return ok ? 1 : 0;
        }
        const a = toNumber(left);
        const b = toNumber(right);
        switch (expr.op) {
          case "+":
            return a + b;
          case "-":
            return a - b;
          case "*":
            return a * b;
          case "/":
            return b === 0 ? null : a / b;
          case "%":
            return b === 0 ? null : a % b;
        }
        throw new SqlError(`演算子 ${expr.op} は使えません`);
      }
      case "call": {
        const args = () =>
          expr.args.map((arg) => this.evaluate(arg, row, params));
        switch (expr.name) {
          case "VERSION":
            return "8.0.36-lab";
          case "DATABASE":
            return "shop";
          case "USER":
          case "CURRENT_USER":
            return "app@localhost";
          case "LENGTH":
            return String(args()[0] ?? "").length;
          case "UPPER":
            return String(args()[0] ?? "").toUpperCase();
          case "LOWER":
            return String(args()[0] ?? "").toLowerCase();
          case "CONCAT":
            return args()
              .map((v) => (v === null ? "" : String(v)))
              .join("");
          case "SUBSTR":
          case "SUBSTRING": {
            const [text, start, length] = args();
            const from = Math.max(toNumber(start) - 1, 0);
            const source = String(text ?? "");
            return length === undefined
              ? source.slice(from)
              : source.slice(from, from + toNumber(length));
          }
        }
        throw new SqlError(`関数 ${expr.name} は使えません`);
      }
    }
  }

  private selectCore(
    core: SelectCore,
    params: SqlValue[],
  ): { columns: string[]; rows: SqlValue[][]; sources: (SqlRow | null)[] } {
    const source = core.table ? this.table(core.table) : null;
    const inputRows: (SqlRow | null)[] = source ? source.rows : [null];
    const matched = core.where
      ? inputRows.filter((row) =>
          sqlTruthy(this.evaluate(core.where as Expr, row, params)),
        )
      : inputRows;

    const columns: string[] = [];
    for (const column of core.columns) {
      if (column.expr.kind === "star") {
        if (!source) throw new SqlError("FROMのないSELECTでは * を使えません");
        columns.push(...source.columns);
      } else {
        columns.push(column.alias ?? column.text);
      }
    }

    const hasAggregate = core.columns.some(
      (c) => c.expr.kind === "call" && AGGREGATES.has(c.expr.name),
    );
    if (hasAggregate) {
      const row = core.columns.map((column) => {
        const expr = column.expr;
        if (expr.kind !== "call" || !AGGREGATES.has(expr.name)) {
          return matched[0] ? this.evaluate(expr, matched[0], params) : null;
        }
        if (expr.name === "COUNT") return matched.length;
        const values = matched.map((r) =>
          this.evaluate(expr.args[0], r, params),
        );
        if (values.length === 0) return null;
        if (expr.name === "SUM")
          return values.reduce<number>((s, v) => s + toNumber(v), 0);
        return values.reduce((best, v) =>
          (expr.name === "MAX" ? compare(v, best) > 0 : compare(v, best) < 0)
            ? v
            : best,
        );
      });
      return { columns, rows: [row], sources: [matched[0] ?? null] };
    }

    const rows = matched.map((row) => {
      const out: SqlValue[] = [];
      for (const column of core.columns) {
        if (column.expr.kind === "star") {
          for (const name of source ? source.columns : [])
            out.push(row ? row[name] : null);
        } else {
          out.push(this.evaluate(column.expr, row, params));
        }
      }
      return out;
    });
    if (core.distinct) {
      const seen = new Set<string>();
      const kept = rows
        .map((r, i) => ({ r, source: matched[i] }))
        .filter(({ r }) => {
          const key = JSON.stringify(r);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
      return {
        columns,
        rows: kept.map((k) => k.r),
        sources: kept.map((k) => k.source),
      };
    }
    return { columns, rows, sources: matched };
  }

  private execute(statement: Statement, params: SqlValue[]): SqlResult {
    const base = { changes: 0, statements: [] as string[] };
    switch (statement.kind) {
      case "select": {
        const first = this.selectCore(statement.cores[0], params);
        let rows = first.rows;
        statement.cores.slice(1).forEach((core, index) => {
          const next = this.selectCore(core, params);
          if (next.columns.length !== first.columns.length) {
            throw new SqlError(
              `UNIONでつなぐSELECTの列数が合いません（${first.columns.length}列と${next.columns.length}列）`,
            );
          }
          rows = rows.concat(next.rows);
          if (!statement.unionAll[index]) {
            const seen = new Set<string>();
            rows = rows.filter((r) => {
              const key = JSON.stringify(r);
              if (seen.has(key)) return false;
              seen.add(key);
              return true;
            });
          }
        });
        const single = statement.cores.length === 1;
        let objects = rows.map((values) => {
          const row: SqlRow = {};
          first.columns.forEach((name, i) => {
            row[name] = values[i];
          });
          return row;
        });
        if (statement.orderBy) {
          const orderBy = statement.orderBy;
          // 単一のSELECTでは、射影にない元の列でも並べ替えられるよう元の行を足す（射影の名前が優先）
          const sortKeys = new Map<SqlRow, SqlRow>();
          objects.forEach((row, i) => {
            const source = single ? first.sources[i] : null;
            const merged: SqlRow = { ...row };
            if (source) {
              const taken = new Set(
                Object.keys(row).map((k) => k.toLowerCase()),
              );
              for (const [key, value] of Object.entries(source)) {
                if (!taken.has(key.toLowerCase())) merged[key] = value;
              }
            }
            sortKeys.set(row, merged);
          });
          objects = [...objects].sort((rowA, rowB) => {
            const a = sortKeys.get(rowA) as SqlRow;
            const b = sortKeys.get(rowB) as SqlRow;
            for (const { expr, desc } of orderBy) {
              // ORDER BY 3のような列番号の指定。列数を探る手口でも使われる
              let left: SqlValue;
              let right: SqlValue;
              if (expr.kind === "literal" && typeof expr.value === "number") {
                const name = first.columns[expr.value - 1];
                if (name === undefined) {
                  throw new SqlError(
                    `ORDER BYの列番号 ${expr.value} は範囲外です`,
                  );
                }
                left = a[name];
                right = b[name];
              } else {
                left = this.evaluate(expr, a, params);
                right = this.evaluate(expr, b, params);
              }
              const c = compare(left, right);
              if (c !== 0) return desc ? -c : c;
            }
            return 0;
          });
          // 行が0件でも、範囲外の列番号はエラーにする（列数の探索に使えるようにするため）
          for (const { expr } of orderBy) {
            if (
              expr.kind === "literal" &&
              typeof expr.value === "number" &&
              first.columns[expr.value - 1] === undefined
            ) {
              throw new SqlError(`ORDER BYの列番号 ${expr.value} は範囲外です`);
            }
          }
        }
        const offset = statement.offset ?? 0;
        if (statement.limit !== undefined) {
          objects = objects.slice(offset, offset + statement.limit);
        } else if (offset > 0) {
          objects = objects.slice(offset);
        }
        return { ...base, columns: first.columns, rows: objects };
      }
      case "insert": {
        const table = this.table(statement.table);
        const row: SqlRow = {};
        for (const column of table.columns) row[column] = null;
        statement.columns.forEach((column, i) => {
          if (!table.columns.includes(column)) {
            throw new SqlError(`列 ${column} は存在しません`);
          }
          row[column] = this.evaluate(statement.values[i], null, params);
        });
        if (table.columns.includes("id") && row.id === null) {
          row.id =
            table.rows.reduce((max, r) => Math.max(max, toNumber(r.id)), 0) + 1;
        }
        table.rows.push(row);
        return { ...base, columns: [], rows: [], changes: 1 };
      }
      case "update": {
        const table = this.table(statement.table);
        // 途中で失敗しても変更が残らないよう、列の確認と新しい値の計算を済ませてから反映する
        for (const { column } of statement.sets) {
          if (!table.columns.includes(column)) {
            throw new SqlError(`列 ${column} は存在しません`);
          }
        }
        const updates: { row: SqlRow; values: SqlValue[] }[] = [];
        for (const row of table.rows) {
          if (
            statement.where &&
            !sqlTruthy(this.evaluate(statement.where, row, params))
          ) {
            continue;
          }
          updates.push({
            row,
            values: statement.sets.map(({ value }) =>
              this.evaluate(value, row, params),
            ),
          });
        }
        for (const { row, values } of updates) {
          statement.sets.forEach(({ column }, i) => {
            row[column] = values[i];
          });
        }
        return { ...base, columns: [], rows: [], changes: updates.length };
      }
      case "delete": {
        const table = this.table(statement.table);
        const before = table.rows.length;
        table.rows = table.rows.filter(
          (row) =>
            statement.where !== undefined &&
            !sqlTruthy(this.evaluate(statement.where, row, params)),
        );
        return {
          ...base,
          columns: [],
          rows: [],
          changes: before - table.rows.length,
        };
      }
      case "drop": {
        this.table(statement.table);
        this.tables.delete(statement.table.toLowerCase());
        return { ...base, columns: [], rows: [], changes: 0 };
      }
    }
  }
}

export interface TaintSpan {
  start: number;
  end: number;
}

export interface SqlAnalysis {
  tokens: SqlToken[];
  /** 利用者の入力が占めている範囲 */
  spans: TaintSpan[];
  /**
   * 入力が「値」の外に出て構文の一部になったか。
   * 入力の範囲が1つの文字列リテラル・数値リテラルの内側に収まっていれば値のまま、
   * 複数のトークンにまたがる、またはキーワードや演算子を作っていれば構文になっている
   */
  injected: boolean;
  /** 構文として読めなかった場合のメッセージ */
  error?: string;
}

/**
 * SQL文のどこに利用者の入力が入り、それが値のままか構文になったかを調べる。
 * 画面の「サーバーの中」で、組み立てたSQL文を色分けして見せるために使う。
 */
export function analyzeSql(
  sql: string,
  inputs: string[],
  params: SqlValue[] = [],
): SqlAnalysis {
  const found: (TaintSpan & { input: string })[] = [];
  for (const input of inputs) {
    if (input.length === 0) continue;
    let from = 0;
    for (;;) {
      const index = sql.indexOf(input, from);
      if (index === -1) break;
      found.push({ start: index, end: index + input.length, input });
      from = index + input.length;
    }
  }
  found.sort((a, b) => a.start - b.start);
  let tokens: SqlToken[];
  try {
    tokens = tokenizeSql(sql);
  } catch (error) {
    const spans = found.map(({ start, end }) => ({ start, end }));
    return {
      tokens: [],
      spans,
      injected: spans.length > 0,
      error: error instanceof Error ? error.message : String(error),
    };
  }
  const touching = (span: TaintSpan) =>
    tokens.filter((t) => t.start < span.end && t.end > span.start);
  const isInjected = (span: TaintSpan) => {
    const touched = touching(span);
    if (touched.length === 0) return false;
    if (touched.length > 1) return true;
    const token = touched[0];
    if (token.type === "string") {
      // 引用符の内側に収まっているか。閉じていない文字列は構文を壊している
      return (
        token.unterminated === true ||
        span.start <= token.start ||
        span.end >= token.end
      );
    }
    if (token.type === "number") {
      return span.start < token.start || span.end > token.end;
    }
    return true;
  };
  // 入力がプレースホルダの値か文字列リテラルとして渡っているなら、
  // 同じ綴りが1つの列名・表名・キーワードに重なっていても、それは元からある固定の文の語とみなす
  const passedAsValue = (input: string) =>
    params.some((p) => p !== null && String(p).includes(input)) ||
    found.some(
      (span) =>
        span.input === input &&
        !isInjected(span) &&
        touching(span).some((t) => t.type === "string"),
    );
  const spans = found
    .filter((span) => {
      const touched = touching(span);
      const staticWord =
        touched.length === 1 &&
        (touched[0].type === "identifier" || touched[0].type === "keyword");
      return !(staticWord && passedAsValue(span.input));
    })
    .map(({ start, end }) => ({ start, end }));
  const injected = spans.some(isInjected);
  return { tokens, spans, injected };
}
