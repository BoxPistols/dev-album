import { describe, expect, it } from "vitest";
import { htmlToMarkdown } from "./html-to-markdown";

const BASE = "https://example.com/react/intro/setup";

function convert(html: string): string {
  const root = document.createElement("main");
  root.innerHTML = html;
  return htmlToMarkdown(root, { baseUrl: BASE }).trimEnd();
}

describe("htmlToMarkdown: コードブロック", () => {
  it("data-langの言語を付けたフェンスにし、コードの中身は書き換えない", () => {
    const md = convert(`<pre data-lang="tsx">const a = &lt;div className="x"&gt;{' '}&lt;/div&gt;;\n  return a;</pre>`);
    expect(md).toBe("```tsx\nconst a = <div className=\"x\">{' '}</div>;\n  return a;\n```");
  });

  it("コードがバッククォート3つを含むときは、それより長いフェンスで囲む", () => {
    const md = convert('<pre data-lang="markdown">```js\nconsole.log(1)\n```</pre>');
    expect(md.split("\n")[0]).toBe("````markdown");
    expect(md.split("\n").at(-1)).toBe("````");
  });

  it("codeのlanguage-クラスからも言語を読む", () => {
    expect(convert('<pre><code class="language-bash">ls</code></pre>')).toBe("```bash\nls\n```");
  });
});

describe("htmlToMarkdown: 見出し・段落・行内の要素", () => {
  it("見出しと段落を空行で区切る", () => {
    expect(convert("<div><h1>題</h1><p>本文</p><h2>節</h2></div>")).toBe("# 題\n\n本文\n\n## 節");
  });

  it("太字・行内コード・リンクを直す。相対リンクは絶対URLにする", () => {
    const md = convert('<p><strong>重要</strong>: <code>useState</code>は<a href="/react/state-events/use-state">こちら</a></p>');
    expect(md).toBe("**重要**: `useState`は[こちら](https://example.com/react/state-events/use-state)");
  });

  it("ページ内の見出しへのリンクは文字だけを残す", () => {
    expect(convert('<p><a href="#top">先頭へ</a></p>')).toBe("先頭へ");
  });

  it("本文に書かれたタグは、HTMLとして解釈されないようにする", () => {
    expect(convert("<p>&lt;div&gt;で囲みます</p>")).toBe("\\<div>で囲みます");
  });

  it("段落の先頭が番号つきの箇条書きに見えるときは、番号として解釈させない", () => {
    expect(convert("<p>1. 最初に確認する</p>")).toBe("1\\. 最初に確認する");
  });

  it("横に並べた要素をつなげない", () => {
    expect(convert('<div class="flex items-center"><span>STEP 8</span><span>useState</span></div>')).toBe("STEP 8 useState");
    expect(convert("<div><span>題</span><span>説明</span></div>")).toBe("題 説明");
  });

  it("段落の中で隣り合う要素には空白を足さない", () => {
    expect(convert("<p><code>a</code><code>b</code></p>")).toBe("`a``b`");
  });
});

describe("htmlToMarkdown: 本文でない要素", () => {
  it("ボタン・アイコン・入力欄・iframeを落とす", () => {
    const md = convert(
      '<div><button>ブックマーク</button><svg><path d="M0 0"/></svg><input value="x"><iframe srcdoc="<p>x</p>"></iframe><p>本文</p></div>',
    );
    expect(md).toBe("本文");
  });

  it("aria-hiddenの要素を落とす", () => {
    expect(convert('<p><span aria-hidden="true">→</span>本文</p>')).toBe("本文");
  });
});

describe("htmlToMarkdown: 箇条書き", () => {
  it("入れ子の箇条書きを字下げする", () => {
    const md = convert("<ul><li>親<ul><li>子1</li><li>子2</li></ul></li><li>次</li></ul>");
    expect(md).toBe("- 親\n\n  - 子1\n  - 子2\n\n- 次");
  });

  it("番号つきの箇条書きはstartから数える", () => {
    expect(convert('<ol start="3"><li>三</li><li>四</li></ol>')).toBe("3. 三\n4. 四");
  });

  it("項目の中の見出しは太字にし、手で書いた「- 」は外す", () => {
    expect(convert("<ul><li><h3>見る</h3><p>説明</p></li><li>- 手書き</li></ul>")).toBe("- **見る**\n\n  説明\n\n- 手書き");
  });
});

describe("htmlToMarkdown: 表", () => {
  it("見出し行つきのGFMの表にし、セルの縦線をエスケープする", () => {
    const md = convert(
      "<table><thead><tr><th>書き方</th><th>意味</th></tr></thead><tbody><tr><td><code>a | b</code></td><td>どちらか</td></tr></tbody></table>",
    );
    expect(md).toBe("| 書き方 | 意味 |\n| --- | --- |\n| `a \\| b` | どちらか |");
  });

  it("セルの中のコードブロックは、字下げを残したまま1行ずつインラインコードにする", () => {
    const md = convert(
      "<table><thead><tr><th>前</th><th>後</th></tr></thead><tbody><tr><td><pre><code>a();</code></pre></td><td><pre>match a {\n    b | c =&gt; `d`,\n}</pre></td></tr></tbody></table>",
    );
    expect(md).toBe("| 前 | 後 |\n| --- | --- |\n| `a();` | `match a {`<br>``    b \\| c => `d`,``<br>`}` |");
  });

  it("見出し行の無い表には空の見出し行を足し、結合したセルは列の数を合わせる", () => {
    const md = convert('<table><tr><td colspan="2">全体</td></tr><tr><td>左</td><td>右</td></tr></table>');
    expect(md).toBe("|  |  |\n| --- | --- |\n| 全体 |  |\n| 左 | 右 |");
  });
});

describe("htmlToMarkdown: 引用とカード", () => {
  it("blockquoteの中の段落とコードに引用の記号を付ける", () => {
    const md = convert('<blockquote><p><strong>注意: 題</strong></p><p>本文</p><pre data-lang="bash">ls</pre></blockquote>');
    expect(md).toBe("> **注意: 題**\n>\n> 本文\n>\n> ```bash\n> ls\n> ```");
  });

  it("カードの題名がコードの記号で始まっていても、リンクを残す", () => {
    const md = convert('<a href="/git"><div>`git` の使い方</div><p>履歴の管理</p></a>');
    expect(md).toContain("[`git` の使い方](https://example.com/git)");
  });

  it("カード全体のリンクは、先頭の文をリンクにして説明を続ける", () => {
    const md = convert('<a href="/git"><div>Git入門</div><p>履歴の管理</p></a>');
    expect(md).toBe("[Git入門](https://example.com/git)\n\n履歴の管理");
  });
});
