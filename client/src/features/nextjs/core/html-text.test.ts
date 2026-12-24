import { describe, expect, it } from "vitest";
import { readableHtml, textInHtml } from "./html-text";

describe("届いたHTMLを読みやすくする", () => {
  it("入れ子の分だけ下げ、文字だけのタグは1行にする", () => {
    expect(readableHtml('<main><h1>題</h1><ul><li>A</li><li><a href="/b">B</a></li></ul><img src="x"/><p></p></main>')).toBe(
      ["<main>", "  <h1>題</h1>", "  <ul>", "    <li>A</li>", "    <li>", '      <a href="/b">B</a>', "    </li>", "  </ul>", '  <img src="x"/>', "  <p></p>", "</main>"].join("\n"),
    );
  });

  it("続きをつなぐスクリプトと目印は省き、CSSは畳む", () => {
    expect(readableHtml('<body><script>x("<b>")</script><!--$?--><template id="B:0"></template><style data-precedence="a">p{}</style><p>待</p>')).toBe(
      "<body>\n  <style>…</style>\n  <p>待</p>",
    );
  });

  it("書いてある文字だけを取り出す", () => {
    expect(textInHtml("<head><title>T</title><style>p{}</style></head><body><h1>題</h1><script>a</script><p>本文</p>")).toBe("題 本文");
  });

  it("&で書いた文字を、画面に出る文字に1度だけ戻す", () => {
    expect(textInHtml("<p>A &amp; B&#x27;s &quot;C&quot; &#12354;</p>")).toBe(`A & B's "C" あ`);
    expect(textInHtml("<p>&lt;b&gt;太字&lt;/b&gt; &amp;lt; &nope;</p>")).toBe("<b>太字</b> &lt; &nope;");
  });
});
