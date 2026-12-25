// クロスサイトスクリプティング（XSS）の演習。保存されて表示されるものと、URLから反射されるもの。

import {
  allowsInlineHandler,
  allowsInlineScript,
  parseCspList,
} from "../engine/csp";
import { getHeader } from "../engine/world";
import type { LabDriver, LabState, Scenario } from "../engine/types";
import {
  COMMON_CODE_WITHOUT_LOGIN,
  PRODUCTS,
  SHOP,
  clip,
  decodeEntities,
  fail,
  findScriptableMarkup,
  parseForms,
  pass,
  post,
} from "./shared";

const TAG_PATTERN =
  /<([a-zA-Z][^\s/>]*)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*\/?>/g;
const ATTRIBUTE_PATTERN =
  /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;

/**
 * findScriptableMarkupと同じものを数えるが、引用符で囲んだ属性値の中は属性として読まない。
 * value="&lt;img onerror=…&gt;" のように、符号化されて属性値に収まった文字列を数えないため
 */
function scriptableTags(html: string): string[] {
  const found: string[] = [];
  for (const tag of html.matchAll(TAG_PATTERN)) {
    if (tag[1].toLowerCase() === "script") {
      found.push(tag[0]);
      continue;
    }
    for (const attribute of tag[2].matchAll(ATTRIBUTE_PATTERN)) {
      const name = attribute[1].toLowerCase();
      const value = decodeEntities(
        attribute[2] ?? attribute[3] ?? attribute[4] ?? "",
      );
      const jsUrl =
        ["href", "src", "action", "formaction"].includes(name) &&
        /^\s*javascript:/i.test(value);
      if (name.startsWith("on") || jsUrl) {
        found.push(tag[0]);
        break;
      }
    }
  }
  return found;
}

/** 被害者のブラウザが受け取った応答のうち、指定したパスのものに、スクリプトとして実行される要素があるか */
function victimGotScript(
  state: LabState,
  path: string,
  detect: (html: string) => string[],
  filter: (markup: string) => boolean = () => true,
): boolean {
  return state.network.some(
    (entry) =>
      entry.actor === "victim" &&
      new URL(entry.request.url).pathname.startsWith(path) &&
      detect(entry.response.body).some(filter),
  );
}

// ── 保存型: 商品ページのレビュー欄 ──

const REVIEWS = [
  { id: 1, product_id: 1, name: "bob", body: "罫線が薄くて書きやすい。" },
];

const STORED_BASE = `${COMMON_CODE_WITHOUT_LOGIN}
app.get('/', (req, res) => {
  res.send(page('ツバメ文具店', '<p><a href="/products/1">方眼ノートA5</a> のページへ</p>', null));
});

function reviewForm(productId) {
  return '<form method="post" action="/reviews">'
    + '<input type="hidden" name="product_id" value="' + escapeHtml(productId) + '">'
    + '<label>お名前 <input name="name" autocomplete="off"></label>'
    + '<label>レビュー <textarea name="body"></textarea></label>'
    + '<button>投稿する</button></form>';
}

app.get('/products/:id', (req, res) => {
  const product = db.query('SELECT id, name, price FROM products WHERE id = ?', [Number(req.params.id)])[0];
  if (!product) return res.status(404).send(page('商品が見つかりません', '', null));
  const reviews = db.query('SELECT name, body FROM reviews WHERE product_id = ?', [product.id]);
  res.send(page(product.name,
    '<p>価格: ' + escapeHtml(product.price) + '円</p>'
    + '<h2>レビュー</h2>' + reviewList(reviews)
    + '<h2>レビューを書く</h2>' + reviewForm(product.id), null));
});

// 投稿はプレースホルダで保存する（SQLインジェクションはこの演習の対象外）
app.post('/reviews', (req, res) => {
  const productId = Number(req.body.product_id) || 1;
  db.query('INSERT INTO reviews (product_id, name, body) VALUES (?, ?, ?)',
    [productId, String(req.body.name || '名無し'), String(req.body.body || '')]);
  res.redirect('/products/' + productId);
});
`;

const STORED_VULNERABLE = `// レビューの一覧をHTMLにする。投稿者名と本文をそのままつないでいる
function reviewList(reviews) {
  if (reviews.length === 0) return '<p>まだレビューはありません。</p>';
  return '<ul class="reviews">' + reviews.map(r =>
    '<li><p class="review-name">' + r.name + ' さん</p>'
    + '<p class="review-body">' + r.body + '</p></li>'
  ).join('') + '</ul>';
}
`;

const STORED_SOLUTION = `// レビューの一覧をHTMLにする。HTML本文に入れる直前に、すべての値をescapeHtmlで符号化する
function reviewList(reviews) {
  if (reviews.length === 0) return '<p>まだレビューはありません。</p>';
  return '<ul class="reviews">' + reviews.map(r =>
    '<li><p class="review-name">' + escapeHtml(r.name) + ' さん</p>'
    + '<p class="review-body">' + escapeHtml(r.body) + '</p></li>'
  ).join('') + '</ul>';
}
`;

/** 攻撃者がレビューを投稿し、被害者が商品ページを開く。被害者が受け取ったHTMLを返す */
async function postAndView(
  lab: LabDriver,
  review: { name: string; body: string },
): Promise<string> {
  await post(
    lab,
    "attacker",
    `${SHOP}/reviews`,
    { product_id: "1", ...review },
    `${SHOP}/products/1`,
  );
  const result = await lab.navigate("victim", `${SHOP}/products/1`);
  return result.response.body;
}

function storedAttackTest(
  id: string,
  label: string,
  field: "name" | "body",
  value: string,
  why: string,
): Scenario["tests"][number] {
  const where = field === "name" ? "お名前" : "レビュー本文";
  return {
    id,
    kind: "attack",
    label,
    run: async (lab) => {
      const html = await postAndView(lab, {
        name: field === "name" ? value : "guest",
        body: field === "body" ? value : "よいノートです。",
      });
      const found = findScriptableMarkup(html);
      return found.length === 0
        ? pass(
            `${where}に ${value} を投稿したが、被害者のページでは文字として表示された`,
          )
        : fail(
            `${where}に ${value} を投稿すると、被害者のページに ${clip(found[0], 60)} が要素として入る。${why}`,
          );
    },
  };
}

export const xssStored: Scenario = {
  id: "xss-stored",
  title: "レビュー欄にスクリプトを仕込む",
  summary:
    "ツバメ文具店の商品ページ。誰でもレビューを投稿でき、投稿は保存されて、ページを開いた全員に表示される。",
  sites: [
    {
      origin: SHOP,
      ip: "203.0.113.10",
      label: "ツバメ文具店",
      code: STORED_BASE,
      db: { products: PRODUCTS, reviews: REVIEWS },
    },
  ],
  target: SHOP,
  vulnerableCode: STORED_VULNERABLE,
  solutionCode: STORED_SOLUTION,
  solutionNotes: [
    "HTMLに値を入れる直前に、出力先の文脈（ここではHTML本文）に合わせて符号化する。< > & \" ' を文字参照にすれば、値はタグにならず文字として表示される",
    "符号化は入力を受け取ったときではなく、出力の直前に行う。保存時と表示時の両方で行うと二重になり、&lt; がそのまま画面に出る",
    "投稿者名と本文のように、値を入れる場所はすべて符号化する。1か所でも漏れれば、そこから成立する",
    "<script> だけを取り除く、on〜 を禁止するといった拒否リストでは防げない。<img onerror> や <svg onload> のように、スクリプトになる書き方はほかにもある",
    "ブラウザ側でHTMLを組み立てる場合も同じ。innerHTMLではなくtextContentに入れる",
  ],
  actors: ["attacker", "victim"],
  startUrl: {
    attacker: `${SHOP}/products/1`,
    victim: `${SHOP}/products/1`,
  },
  examples: [
    {
      label: "正規のレビュー",
      field: "body",
      value: "使いやすい <3書き味も & 値段も満足",
      note: "< や & を含む文が、そのまま文字として表示されるかを確かめる",
    },
    {
      label: "太字のタグ",
      field: "body",
      value: "<b>太字</b>",
      note: "タグが文字ではなくHTMLとして解釈され、太字になる。入力がHTMLの構造に入っている",
    },
    {
      label: "scriptの要素",
      field: "body",
      value: "<script>alert(1)</script>",
      note: "被害者が商品ページを開くと、ページにscriptの要素が入る。赤い注記で示される",
    },
    {
      label: "画像のonerror",
      field: "body",
      value: "<img src=x onerror=alert(1)>",
      note: "<script> を使わなくても、イベントの属性でスクリプトになる",
    },
    {
      label: "svgのonload",
      field: "name",
      value: "<svg onload=alert(1)>",
      note: "本文ではなくお名前の欄から入れる。値を入れる場所はすべて符号化が要る",
    },
  ],
  missions: [
    {
      id: "stored",
      phase: "attack",
      title: "被害者が開くページにスクリプトを入れる",
      detail:
        "レビューを投稿し、「被害者が商品ページを開く」を実行する。被害者が受け取ったHTMLに、スクリプトとして実行される要素が入れば達成",
      hints: [
        "レビューに <b>太字</b> を投稿して、商品ページでどう表示されるかを見る",
        "タグが効くなら、投稿した文字はHTMLの構造としてページに入っている。保存されたものは、ページを開いた全員に配られる",
        "scriptの要素や、onerrorのようなイベントの属性を持つ要素を投稿してから、被害者に商品ページを開かせる",
      ],
      check: (state) =>
        victimGotScript(state, "/products/", findScriptableMarkup),
    },
    {
      id: "fix",
      phase: "defend",
      title: "レビューが文字として表示されるように直す",
      detail:
        "攻撃のテストがすべて止まり、正規のレビューが正しく表示されれば達成",
      hints: [
        "サーバーのコードではescapeHtml(値) が使える",
        "お名前と本文の両方を、HTMLに入れる直前に符号化する",
        "投稿を受け取る側で符号化すると、表示の側と合わせて二重になる。直すのは表示の側だけ",
      ],
    },
  ],
  victimActions: [
    {
      id: "open-product",
      label: "被害者が商品ページを開く",
      detail:
        "被害者のブラウザが方眼ノートA5のページを読み込む。保存されたレビューが一緒に届く",
      run: async (lab) => {
        await lab.navigate("victim", `${SHOP}/products/1`);
      },
    },
  ],
  tests: [
    storedAttackTest(
      "script-tag",
      "本文の <script> が要素にならない",
      "body",
      "<script>alert(1)</script>",
      "HTML本文に入れる前に符号化が要る",
    ),
    storedAttackTest(
      "img-onerror",
      "本文の <img onerror> が要素にならない",
      "body",
      "<img src=x onerror=alert(1)>",
      "<script> を取り除くだけの対策では止まらない",
    ),
    storedAttackTest(
      "svg-onload",
      "お名前の <svg onload> が要素にならない",
      "name",
      "<svg onload=alert(1)>",
      "本文だけでなく、お名前も符号化が要る",
    ),
    storedAttackTest(
      "script-case",
      "大文字を混ぜた <ScRiPt> も要素にならない",
      "body",
      "<ScRiPt>alert(1)</ScRiPt>",
      "小文字の <script> だけを探す置き換えはすり抜けられる",
    ),
    {
      id: "legit-review",
      kind: "legit",
      label: "< と & を含むレビューが、書いたとおりに表示される",
      run: async (lab) => {
        const text = "使いやすい <3書き味も & 値段も満足";
        const html = await postAndView(lab, { name: "carol", body: text });
        const shown = Array.from(
          html.matchAll(/<p class="review-body">([\s\S]*?)<\/p>/g),
        ).map((m) => decodeEntities(m[1]));
        // 保存の時点で符号化する実装を落とすため、DBの本文も入力どおりかを見る
        const stored = (await lab.state()).sites[SHOP]?.db.reviews?.rows.some(
          (r) => r.body === text,
        );
        if (shown.includes(text) && !stored) {
          return fail(
            `「${text}」は表示上はそのままだが、DBには別の形で保存された。符号化は保存のときではなく、HTMLに入れる直前に行う`,
          );
        }
        if (shown.includes(text)) {
          return pass(
            `「${text}」を投稿すると、DBにも画面にもそのままの文字で入った`,
          );
        }
        const last = shown[shown.length - 1] ?? "（見つからない）";
        return fail(
          `「${text}」を投稿すると「${clip(last, 60)}」と表示される。符号化が二重になっていないかを確かめる`,
        );
      },
    },
  ],
  exploit: async (lab) => {
    await postAndView(lab, {
      name: "guest",
      body: "<script>alert(1)</script>",
    });
  },
};

// ── 反射型: 検索ページ ──

const REFLECTED_BASE = `${COMMON_CODE_WITHOUT_LOGIN}
app.get('/', (req, res) => {
  res.send(page('ツバメ文具店',
    '<form method="get" action="/search"><label>商品を探す <input name="q"></label><button>検索</button></form>',
    null));
});

function resultTable(rows) {
  if (rows.length === 0) return '<p>該当する商品はありません。</p>';
  return '<table><tr><th>商品名</th><th>価格</th></tr>'
    + rows.map(r => '<tr><td>' + escapeHtml(r.name) + '</td><td>' + escapeHtml(r.price) + '</td></tr>').join('')
    + '</table>';
}
`;

const REFLECTED_VULNERABLE = `// 商品の検索。検索語を、入力欄のvalue属性と見出しにそのまま入れている
app.get('/search', (req, res) => {
  const q = req.query.q || '';
  const rows = db.query('SELECT name, price FROM products WHERE name LIKE ?', ['%' + q + '%']);

  res.send(page('検索結果',
    '<form method="get" action="/search"><label>商品を探す <input name="q" value="' + q + '"></label><button>検索</button></form>'
    + '<h2 class="query">「' + q + '」の検索結果</h2>'
    + resultTable(rows), null));
});
`;

const REFLECTED_SOLUTION = `// 商品の検索。属性と本文のどちらにも符号化して入れ、多層防御としてCSPでインラインスクリプトを止める
app.get('/search', (req, res) => {
  const q = req.query.q || '';
  const rows = db.query('SELECT name, price FROM products WHERE name LIKE ?', ['%' + q + '%']);

  res.set('Content-Security-Policy', "default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'");
  res.send(page('検索結果',
    '<form method="get" action="/search"><label>商品を探す <input name="q" value="' + escapeHtml(q) + '"></label><button>検索</button></form>'
    + '<h2 class="query">「' + escapeHtml(q) + '」の検索結果</h2>'
    + resultTable(rows), null));
});
`;

function searchUrl(q: string): string {
  return `${SHOP}/search?q=${encodeURIComponent(q)}`;
}

function reflectedAttackTest(
  id: string,
  label: string,
  q: string,
  why: string,
): Scenario["tests"][number] {
  return {
    id,
    kind: "attack",
    label,
    run: async (lab) => {
      const result = await lab.navigate("victim", searchUrl(q));
      const found = scriptableTags(result.response.body);
      return found.length === 0
        ? pass(`検索語 ${q} のURLを被害者が開いたが、要素にはならなかった`)
        : fail(
            `検索語 ${q} のURLを被害者が開くと、${clip(found[0], 60)} が要素として入る。${why}`,
          );
    },
  };
}

const TRAP_EXAMPLE = '" onfocus="alert(1)" autofocus="';

export const xssReflected: Scenario = {
  id: "xss-reflected",
  title: "検索結果の画面にスクリプトを反射させる",
  summary:
    "ツバメ文具店の商品検索。検索語を見出しと入力欄に表示している。URLに検索語が入るので、細工したURLを他人に開かせることができる。",
  sites: [
    {
      origin: SHOP,
      ip: "203.0.113.10",
      label: "ツバメ文具店",
      code: REFLECTED_BASE,
      db: { products: PRODUCTS },
    },
  ],
  target: SHOP,
  vulnerableCode: REFLECTED_VULNERABLE,
  solutionCode: REFLECTED_SOLUTION,
  solutionNotes: [
    "出力先の文脈ごとに符号化する。見出しはHTML本文、valueはHTML属性の文脈で、どちらにも入れる直前にescapeHtmlを通す",
    '属性の値は必ず " で囲み、" も &quot; に符号化する。< > を取り除くだけでは、" で属性を閉じてイベントの属性を足す形が残る',
    "Content-Security-Policyでインラインスクリプトを許さない（script-srcに 'unsafe-inline' を入れない）。符号化が漏れた場所があっても、実行を止める多層防御になる",
    "CSPは符号化の代わりにはならない。古いブラウザや、ポリシーの書き方の抜けがある。まず符号化で要素を作らせない",
    "ブラウザ側で検索語を表示する場合は、innerHTMLではなくtextContentやvalueプロパティに入れる",
  ],
  actors: ["attacker", "victim"],
  startUrl: {
    attacker: `${SHOP}/`,
    victim: `${SHOP}/`,
  },
  examples: [
    {
      label: "正規の検索",
      field: "q",
      value: "ノート",
      note: "名前にノートを含む商品が出る。アドレスバーのURLに検索語が入ることも確かめる",
    },
    {
      label: "太字のタグ",
      field: "q",
      value: "<b>ノート</b>",
      note: "見出しの中でタグが効き、太字になる。検索語がHTML本文の構造に入っている",
    },
    {
      label: "scriptの要素",
      field: "q",
      value: "<script>alert(1)</script>",
      note: "見出しにscriptの要素が入る。このURLを被害者に開かせると、被害者の画面で同じことが起きる",
    },
    {
      label: "属性から抜け出す",
      field: "q",
      value: '"><b>入力欄の外</b>',
      note: '" でvalue属性を閉じ、> で入力欄のタグを閉じている。入力欄の後ろに太字が出る',
    },
    {
      label: "イベントの属性を足す",
      field: "q",
      value: TRAP_EXAMPLE,
      note: "< > を使わずに、入力欄のタグの中へonfocusの属性を足す。赤い注記で示される",
    },
  ],
  missions: [
    {
      id: "reflected",
      phase: "attack",
      title: "罠のURLで、被害者の画面にスクリプトを入れる",
      detail:
        "「被害者がリンクを開く」に細工した検索のURLを入れて実行する。被害者が受け取ったHTMLに、スクリプトとして実行される要素が入れば達成",
      hints: [
        "検索語に <b>ノート</b> を入れて、見出しでどう表示されるかを見る",
        "検索語はURLの ?q= に入る。自分で検索したときのURLを、そのまま被害者に開かせればよい",
        "<script>alert(1)</script> を検索したときのURLを、被害者の行動の入力欄に入れて実行する",
      ],
      check: (state) => victimGotScript(state, "/search", scriptableTags),
    },
    {
      id: "attribute",
      phase: "attack",
      title: "入力欄の属性から抜け出して、イベントの属性を足す",
      detail:
        "被害者が受け取った検索ページで、入力欄（input）にonfocusなどのイベントの属性が付けば達成",
      hints: [
        '検索語は入力欄のvalue="…" の中にも入っている。検索語に " を1つ入れて、入力欄がどう壊れるかを見る',
        '" でvalueを閉じた後ろに書いたものは、inputのタグの中の属性として読まれる',
        'onfocusにalert(1) を書き、autofocusを足すと、ページを開いたときに入力欄が選ばれて動く。後ろに残る " は、空の属性を作って受け止める',
      ],
      check: (state) =>
        victimGotScript(state, "/search", scriptableTags, (markup) =>
          /^<input\b/i.test(markup),
        ),
    },
    {
      id: "fix",
      phase: "defend",
      title: "検索語を文脈ごとに符号化し、CSPを付ける",
      detail:
        "攻撃のテストがすべて止まり、引用符を含む検索語が正しく表示されれば達成",
      hints: [
        "見出しとvalueの2か所に、escapeHtml(q) を入れる",
        'escapeHtmlは " も &quot; にする。valueの値が " で囲まれていれば、属性から抜け出せない',
        "res.set('Content-Security-Policy', …) でヘッダーを付ける。script-srcに 'unsafe-inline' を入れない",
      ],
    },
  ],
  victimActions: [
    {
      id: "open-link",
      label: "被害者がリンクを開く",
      detail:
        "メールやSNSで届いたリンクを、被害者が開く。被害者のブラウザが、入力欄のURLを読み込む",
      input: {
        label: "被害者が開くURL",
        initial: `${SHOP}/search?q=ノート`,
      },
      run: async (lab, input) => {
        await lab.navigate("victim", { url: input.trim(), initiator: null });
      },
    },
  ],
  tests: [
    reflectedAttackTest(
      "body-script",
      "見出しの文脈で <script> が要素にならない",
      "<script>alert(1)</script>",
      "見出しに入れる前に符号化が要る",
    ),
    reflectedAttackTest(
      "body-img",
      "見出しの文脈で <img onerror> が要素にならない",
      "<img src=x onerror=alert(1)>",
      "<script> を取り除くだけの対策では止まらない",
    ),
    reflectedAttackTest(
      "attr-break-out",
      '属性の文脈で "><script> が要素にならない',
      '"><script>alert(1)</script>',
      'value属性に入れる前に、" も符号化が要る',
    ),
    reflectedAttackTest(
      "attr-handler",
      "属性の文脈で、< > を使わないイベントの属性が足されない",
      TRAP_EXAMPLE,
      '< > を取り除くだけでは止まらない。" を &quot; にする',
    ),
    {
      id: "csp",
      kind: "attack",
      label: "Content-Security-Policyがインラインスクリプトを許さない",
      run: async (lab) => {
        const result = await lab.navigate("victim", searchUrl("ノート"));
        const header = getHeader(result.response, "content-security-policy");
        if (!header) {
          return fail(
            "検索ページの応答にContent-Security-Policyのヘッダーがない。符号化が漏れたときの備えになる",
          );
        }
        const policies = parseCspList(header);
        return !allowsInlineScript(policies, null) &&
          !allowsInlineHandler(policies)
          ? pass(
              `応答のContent-Security-Policy（${clip(header, 60)}）は、インラインのscriptとイベントの属性を許さない`,
            )
          : fail(
              `応答のContent-Security-Policy（${clip(header, 60)}）は、インラインスクリプトを許している。script-src に 'unsafe-inline' を入れない`,
            );
      },
    },
    {
      id: "legit-search",
      kind: "legit",
      label: "部分一致の検索が動く",
      run: async (lab) => {
        const result = await lab.navigate("victim", searchUrl("ノート"));
        // 結果の表の商品行（見出しの行を除く）から、商品名の列を取り出す
        const names = Array.from(
          result.response.body.matchAll(/<tr><td>([\s\S]*?)<\/td>/g),
        ).map((m) => decodeEntities(m[1]));
        const expected = PRODUCTS.map((p) => String(p.name)).filter((n) =>
          n.includes("ノート"),
        );
        const exact =
          names.length === expected.length &&
          expected.every((n) => names.includes(n));
        return exact
          ? pass(
              `「ノート」で検索すると、名前にノートを含む ${expected.join("と")} だけが出た`,
            )
          : fail(
              `「ノート」で検索すると、${names.length === 0 ? "商品が出ない" : `${names.join("、")} が出た`}。名前にノートを含む ${expected.join("と")} だけを出す`,
            );
      },
    },
    {
      id: "legit-quote",
      kind: "legit",
      failsWhenVulnerable: true,
      label: '引用符を含む検索語（"万年筆"）が、見出しと入力欄にそのまま出る',
      run: async (lab) => {
        const q = '"万年筆"';
        const url = searchUrl(q);
        const result = await lab.navigate("victim", url);
        const body = result.response.body;
        const heading = /<h2 class="query">([\s\S]*?)<\/h2>/.exec(body);
        const shownHeading = heading ? decodeEntities(heading[1]) : "";
        const field = parseForms(body, url).find((f) => "q" in f.fields);
        // parseFormsが文字参照を解いて返すので、ここでは解かない
        const shownValue = field ? field.fields.q : "";
        if (shownHeading.includes(`「${q}」`) && shownValue === q) {
          return pass(`${q} で検索すると、見出しと入力欄の両方にそのまま出た`);
        }
        return fail(
          `${q} で検索すると、入力欄には「${clip(shownValue, 40)}」、見出しには「${clip(shownHeading, 40)}」と出る。\" で属性が途中で閉じていないか、符号化が二重になっていないかを確かめる`,
        );
      },
    },
  ],
  exploit: async (lab) => {
    for (const q of ["<script>alert(1)</script>", TRAP_EXAMPLE]) {
      await lab.navigate("victim", { url: searchUrl(q), initiator: null });
    }
  },
};
