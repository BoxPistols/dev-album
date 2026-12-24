import { describe, expect, it } from "vitest";
import { checkChallenge, fuzzyCheck, looksLikeJson, stripJsonComments } from "./challenge-check";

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

  it("足りない語があれば、合っている数を返す", () => {
    const result = checkChallenge({
      ...base,
      keywords: ["{name}", "{role}"],
      code: "function App() {\n  return <p>{name} さん</p>;\n}",
    });
    expect(result).toEqual({ status: "mismatch", matched: 1, total: 2 });
  });

  it("JSONの問題では、読めないJSONを構文の誤りとして返す。コメントは許す", () => {
    const json = { answer: '{ "a": 1 }', initialCode: '{ "a": ___ } // 値', keywords: ["1"], previewType: "config" };
    expect(checkChallenge({ ...json, code: '{ "a": 1 } // 値' }).status).toBe("correct");
    expect(checkChallenge({ ...json, code: '{ "a": 1, } // 値' }).status).toBe("syntax");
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
