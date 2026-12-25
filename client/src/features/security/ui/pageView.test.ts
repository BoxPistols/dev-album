import { expect, it } from "vitest";
import { buildPageModel } from "./pageView";

const model = (body: string) =>
  buildPageModel(
    "https://shop.example/",
    { status: 200, headers: [["content-type", "text/html"]], body },
    false,
  );

it.each([
  ["a", '<a href="/next">次へ</a>'],
  [
    "svgのa",
    '<svg><a xlink:href="/next" href="/next"><text>次へ</text></a></svg>',
  ],
  [
    "svgのa（xlink:hrefだけ）",
    '<svg><a xlink:href="/next"><text>次へ</text></a></svg>',
  ],
  ["area", '<map><area href="/next"></map>'],
])("%s: 枠の中では押しても動かず、リンクの一覧に出る", (_name, body) => {
  const { srcdoc, links } = model(body);
  expect(links.map((link) => link.href)).toEqual(["https://shop.example/next"]);
  expect(srcdoc).not.toContain("href=");
});

it("svgのリンクのjavascript:も、スクリプトとして動く場所に数え、リンクの一覧には出さない", () => {
  const { srcdoc, links, scriptable } = model(
    '<svg><a xlink:href="javascript:alert(1)"><text>押す</text></a></svg>',
  );
  expect(scriptable).toEqual([
    { kind: "javascript-url", snippet: 'xlink:href="javascript:alert(1)"' },
  ]);
  expect(links).toEqual([]);
  expect(srcdoc).not.toContain("xlink:href=");
});

it.each([
  [
    "svgのset",
    '<svg><a><set attributeName="href" to="/next"/><text>次へ</text></a></svg>',
  ],
  [
    "svgのset（xlink:href）",
    '<svg><a><set attributeName="xlink:href" to="/next"/><text>次へ</text></a></svg>',
  ],
  [
    "svgのanimate",
    '<svg><a href="/first"><animate attributeName="href" values="/next"/><text>次へ</text></a></svg>',
  ],
  [
    "宣言的シャドウDOM",
    '<div><template shadowrootmode="open"><a href="/next">次へ</a></template></div>',
  ],
])("%s: 枠の中でリンクを作り直すものは取り除く", (_name, body) => {
  expect(model(body).srcdoc).not.toContain("/next");
});

it("リンクを作らないsvgのアニメーションは残す", () => {
  const { srcdoc } = model(
    '<svg><circle r="5"><animate attributeName="r" values="5;9"/></circle></svg>',
  );
  expect(srcdoc).toContain('attributeName="r"');
});
