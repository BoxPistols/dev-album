import { describe, expect, it } from "vitest";
import { checkChallenge, fuzzyCheck, looksLikeJson, stripJsonComments, includesKeyword } from "./challenge-check";

describe("fuzzyCheck: 引用符と言い換え", () => {
  const initialCode = "const next = category === '___' ? all : list.___(isMatch);";
  const answer = "const next = category === 'all' ? all : list.filter(isMatch);";

  it("引用符の種類が違っても、中身が同じなら正解", () => {
    const code = 'const next = category === "all" ? all : list.filter(isMatch);';
    expect(fuzzyCheck(code, answer, ["'all'", "list.filter("], initialCode)).toBe(true);
  });

  it("引用符の中身が違えば不正解", () => {
    const code = 'const next = category === "every" ? all : list.filter(isMatch);';
    expect(fuzzyCheck(code, answer, ["'all'", "list.filter("], initialCode)).toBe(false);
  });

  it("$を含む語は、引用符の種類も見る（シェルの変数は二重引用符の中だけで開く）", () => {
    expect(fuzzyCheck("echo \"$HOME\"", "x", ['"$HOME"'])).toBe(true);
    expect(fuzzyCheck("echo '$HOME'", "x", ['"$HOME"'])).toBe(false);
  });

  it("配列で並べた語は、どれか1つが入っていれば正解", () => {
    const git = "git ___ ___ feature/dark-mode";
    const keywords = [["checkout -b", "switch -c"], "feature/dark-mode"];
    const model = "git checkout -b feature/dark-mode";
    expect(fuzzyCheck("git switch -c feature/dark-mode", model, keywords, git)).toBe(true);
    expect(fuzzyCheck(model, model, keywords, git)).toBe(true);
    expect(fuzzyCheck("git branch feature/dark-mode --track", model, keywords, git)).toBe(false);
  });
});

describe("includesKeyword: 単語の区切り", () => {
  it.each([
    ["npm ci", "run: npm ci", true],
    ["npm ci", "run: npm\n  ci", true],
    ["npm ci", "run: npm cii", false],
    ["git commit -m", "git com mit -m", false],
    ["whiteSpace: 'nowrap'", "whiteSpace: 'no wrap'", false],
    ["2文字以上", "12文字以上", false],
    ["2文字以上", "名前は2文字以上です", true],
    ["useMemo(", "React.useMemo (", true],
    ["(a, b) => a", "( a,b )=>a", true],
    ["abs(x)", "fabs(x) + abs(x)", true],
  ])("「%s」は「%s」に入っているか: %s", (keyword, code, expected) => {
    expect(includesKeyword(code, keyword)).toBe(expected);
  });
});

describe("fuzzyCheck: 元のコードとの差", () => {
  it("書き換えた行が元のコードの別の行と同じになっても、書いた語として数える", () => {
    const initialCode = "border: '1px solid',\nborder: '___',";
    const answer = "border: '1px solid',\nborder: '1px solid',";
    expect(fuzzyCheck("border: '1px solid',\nborder: '1px solid', ", answer, ["1px solid"], initialCode)).toBe(true);
    const code = "border: '1px solid',\nborder: '1px solid',\n// 直した";
    expect(fuzzyCheck(code, answer, ["1px solid"], initialCode)).toBe(true);
  });
});

describe("checkChallenge", () => {
  const initialCode = "function App() {\n  return <p>{___}</p>;\n}";
  const answer = "function App() {\n  return <p>{name}</p>;\n}";
  const base = { answer, initialCode, keywords: ["{name}"], previewType: "jsx" };

  it("模範解答は正解", () => {
    expect(checkChallenge({ ...base, code: answer })).toEqual({ status: "correct" });
  });

  it("すぐ後ろに文字が続く空欄も、残りに数える", () => {
    const initial = "@___docs/guide.md\n## ___1";
    expect(checkChallenge({ code: initial, answer: "@docs/guide.md\n## 状態", previewType: "markdown", initialCode: initial })).toEqual({
      status: "blank",
      remaining: 2,
    });
  });

  it("空欄が残っていれば、残りの数を返す", () => {
    expect(checkChallenge({ ...base, code: initialCode })).toEqual({ status: "blank", remaining: 1 });
  });

  it("必要な語があっても、閉じタグを消したコードは構文の誤りとして返す", () => {
    const result = checkChallenge({ ...base, code: "function App() {\n  return <p>{name};\n}" });
    expect(result.status).toBe("syntax");
  });

  it("模範解答が単独では読めない断片なら、構文は調べない", () => {
    const fragment = "if (e.key === 'r') {";
    const result = checkChallenge({
      code: 'if (e.key === "r") { ',
      answer: fragment,
      initialCode: "if (e.key === '___') {",
      keywords: ["'r'"],
      previewType: "jsx",
    });
    expect(result.status).toBe("correct");
  });

  it("元のコードを消して語だけを並べても、正解にしない", () => {
    const pandas = 'total = df.___("product")["amount"].___()\navg = df["amount"].___()';
    const model = 'total = df.groupby("product")["amount"].sum()\navg = df["amount"].mean()';
    const keywords = ["groupby", "sum", "mean"];
    const input = { answer: model, initialCode: pandas, keywords, previewType: "terminal" };
    expect(checkChallenge({ ...input, code: "groupby sum mean" })).toEqual({ status: "short" });
    expect(checkChallenge({ ...input, code: model })).toEqual({ status: "correct" });
  });

  it("元の行を説明にして控えに残しても、空欄に数えない。説明に空欄がある問題では数える", () => {
    const kept = "function App() {\n  // return <p>{___}</p>;\n  return <p>{name}</p>;\n}";
    expect(checkChallenge({ ...base, code: kept })).toEqual({ status: "correct" });
    const heading = { answer: "# 状態\n本文", initialCode: "# ___\n本文", keywords: ["状態"], previewType: "markdown" };
    expect(checkChallenge({ ...heading, code: "# ___\n本文を書いた" })).toEqual({ status: "blank", remaining: 1 });
  });

  it("元のコードをほとんど消したら、JSONでも空欄の無い問題でも、書き方の誤りより先に伝える", () => {
    const json = { answer: '{ "a": 1 }', initialCode: '{ "a": ___ }', keywords: ["1"], previewType: "config" };
    expect(checkChallenge({ ...json, code: "" })).toEqual({ status: "short" });
    const plain = { answer: "y = a + b;", initialCode: "const a = 1, b = 2;\ny = 0;", keywords: ["a + b"], previewType: "jsx" };
    expect(checkChallenge({ ...plain, code: "y =" })).toEqual({ status: "short" });
    expect(checkChallenge({ ...plain, code: "y = a + b;" })).toEqual({ status: "correct" });
  });

  it("足りない語があれば、不正解を返す", () => {
    const result = checkChallenge({
      ...base,
      keywords: ["{name}", "{role}"],
      code: "function App() {\n  return <p>{name} さん</p>;\n}",
    });
    expect(result).toEqual({ status: "mismatch" });
  });

  it("JSONの問題では、読めないJSONを構文の誤りとして返す。コメントは許す", () => {
    const json = { answer: '{ "a": 1 }', initialCode: '{ "a": ___ } // 値', keywords: ["1"], previewType: "config" };
    expect(checkChallenge({ ...json, code: '{ "a": 1 } // 値' }).status).toBe("correct");
    expect(checkChallenge({ ...json, code: '{ "a": 1, } // 値' }).status).toBe("syntax");
    // 端末の見た目で出す問題でも、JSONならば同じ
    expect(checkChallenge({ ...json, previewType: "terminal", code: '{ "a": 1, }' }).status).toBe("syntax");
  });

  it.each([
    ["矢印関数の中", "loop((ms) => {\n  move(ms);\n  turn(0, 2;\n});", "a;", 3],
    ["矢印関数が返す値の中", "const list = items.map((item) =>\n  make(item, 2;\n);", "a;", 2],
    ["返り値の型を書いた関数の中", "const f = (a: string): number => {\n  return (1;\n};", "let a: string;", 2],
    ["型を使う部品のタグの中", "const App = (a: Props) => {\n  return (\n    <Box a={a}>\n      <p style={ color: 'red' }}>a</p>\n    </Box>\n  );\n};", "let a: string;", 4],
    ["タグの中", "const App = () => (\n  <div>\n    <p style={ color: 'red' }}>a</p>\n  </div>\n);", "a;", 3],
  ])("%sの書き方の誤りは、外側の始まりではなく、その行を返す", (_, code, answer, line) => {
    expect(checkChallenge({ code, answer, previewType: "jsx" })).toMatchObject({ status: "syntax", line });
  });

  it("JSONの誤りの行は、消したコメントの行も数える", () => {
    const code = '{\n  // 名前\n  /* 2行の\n     説明 */\n  "a": 1\n  "b": 2\n}';
    expect(checkChallenge({ code, answer: "{}", previewType: "config" })).toMatchObject({ status: "syntax", line: 6 });
  });

  it("TOMLなどJSONではない設定は、JSONとして調べない", () => {
    const toml = { answer: 'publish = "dist"', initialCode: 'publish = "___"', keywords: ["dist"], previewType: "config" };
    expect(checkChallenge({ ...toml, code: 'publish = "dist"' })).toEqual({ status: "correct" });
  });
});

describe("JSONの見分け", () => {
  it("文字列の中の//は、コメントとして消さない", () => {
    expect(stripJsonComments('{ "u": "https://a.example" } // 説明')).toBe('{ "u": "https://a.example" } ');
  });

  it("先頭のコメントを除いて、括弧で始まるものをJSONとみなす", () => {
    expect(looksLikeJson('// .mcp.json\n{ "a": 1 }')).toBe(true);
    expect(looksLikeJson('[build]\n  publish = "dist"')).toBe(false);
    expect(looksLikeJson("name: ci")).toBe(false);
  });
});
