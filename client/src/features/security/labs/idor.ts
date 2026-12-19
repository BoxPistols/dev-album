// 認可の欠落（IDOR）の演習。注文番号を書き換えると、他の会員の注文が見える。

import type { LabDriver, LabState, Scenario } from "../engine/types";
import {
  BOB_PASSWORD,
  commonCode,
  LOGOUT_CODE,
  SHOP,
  USERS,
  clip,
  fail,
  login,
  pass,
} from "./shared";

const ALICE_ADDRESS = "東京都架空区さくら町1-2-3";
const BOB_ADDRESS = "大阪府架空市みなと町4-5-6";

// alice（id 2）とbob（id 3）の注文を交互に並べる。番号は連番で、推測しやすい
const ORDERS = [
  {
    id: 1001,
    user_id: 2,
    item: "方眼ノートA5",
    address: ALICE_ADDRESS,
    total: 480,
  },
  {
    id: 1002,
    user_id: 3,
    item: "消しゴム2個組",
    address: BOB_ADDRESS,
    total: 180,
  },
  {
    id: 1003,
    user_id: 2,
    item: "万年筆 細字",
    address: ALICE_ADDRESS,
    total: 3200,
  },
  {
    id: 1004,
    user_id: 3,
    item: "ノート用しおり",
    address: BOB_ADDRESS,
    total: 260,
  },
  {
    id: 1005,
    user_id: 2,
    item: "ノート用しおり",
    address: ALICE_ADDRESS,
    total: 260,
  },
  {
    id: 1006,
    user_id: 3,
    item: "方眼ノートA5",
    address: BOB_ADDRESS,
    total: 960,
  },
];

const BASE = `${commonCode("/orders")}
app.get('/', (req, res) => {
  const user = currentUser(req);
  res.send(page('ツバメ文具店', '<p><a href="/orders">注文履歴</a>を見る</p>', user));
});

app.get('/login', (req, res) => {
  res.send(page('ログイン',
    '<form method="post" action="/login">'
    + '<label>会員名 <input name="name" autocomplete="off"></label>'
    + '<label>パスワード <input name="password" type="password"></label>'
    + '<button>ログイン</button></form>', null));
});

app.post('/login', (req, res) => {
  const rows = db.query('SELECT id FROM users WHERE name = ? AND password = ?',
    [req.body.name || '', req.body.password || '']);
  if (rows.length === 0) return res.status(401).send(page('ログイン', '<p class="error">会員名かパスワードが違います</p>', null));
  req.session.regenerate();
  req.session.userId = rows[0].id;
  res.redirect('/orders');
});

// 自分の注文の一覧。ここは持ち主で絞っている
app.get('/orders', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.redirect('/login');
  const rows = db.query('SELECT id, item, total FROM orders WHERE user_id = ?', [user.id]);
  const list = '<table><tr><th>注文番号</th><th>商品</th><th>金額</th></tr>'
    + rows.map(o => '<tr><td><a href="/orders/' + o.id + '">' + o.id + '</a></td><td>'
      + escapeHtml(o.item) + '</td><td>' + o.total + '円</td></tr>').join('')
    + '</table>';
  const forms = '<form method="get" action="/orders/open"><label>注文番号で開く <input name="id"></label><button>開く</button></form>'
    + '<form method="get" action="/api/orders/open"><label>APIで見る（JSON） <input name="api_id"></label><button>取得</button></form>';
  res.send(page('注文履歴', list + forms, user));
});

app.get('/orders/open', (req, res) => {
  res.redirect('/orders/' + encodeURIComponent(req.query.id || ''));
});

app.get('/api/orders/open', (req, res) => {
  res.redirect('/api/orders/' + encodeURIComponent(req.query.api_id || ''));
});

function orderDetail(order) {
  return '<table><tr><th>商品</th><td>' + escapeHtml(order.item) + '</td></tr>'
    + '<tr><th>金額</th><td>' + order.total + '円</td></tr>'
    + '<tr><th>配送先</th><td>' + escapeHtml(order.address) + '</td></tr></table>';
}

// 見つからないときの画面。どの番号を求められたかは書かない
function notFound(res, user) {
  return res.status(404).send(page('注文が見つかりません', '<p><a href="/orders">注文履歴</a>に戻る</p>', user));
}
${LOGOUT_CODE}`;

const VULNERABLE = `// 注文の詳細（画面とAPI）。ログインの有無だけを確かめ、注文の持ち主は確かめていない
app.get('/orders/:id', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.redirect('/login');
  const order = db.query(
    'SELECT id, user_id, item, address, total FROM orders WHERE id = ?',
    [req.params.id]
  )[0];
  if (!order) return notFound(res, user);
  res.send(page('注文 #' + order.id, orderDetail(order), user));
});

app.get('/api/orders/:id', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.status(401).json({ error: 'login required' });
  const order = db.query(
    'SELECT id, user_id, item, address, total FROM orders WHERE id = ?',
    [req.params.id]
  )[0];
  if (!order) return res.status(404).json({ error: 'not found' });
  res.json(order);
});
`;

const SOLUTION = `// 注文の詳細（画面とAPI）。持ち主を検索の条件に入れ、他人の注文は「存在しない」と同じ404で返す
function findOwnOrder(id, user) {
  return db.query(
    'SELECT id, item, address, total FROM orders WHERE id = ? AND user_id = ?',
    [id, user.id]
  )[0] || null;
}

app.get('/orders/:id', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.redirect('/login');
  const order = findOwnOrder(req.params.id, user);
  if (!order) return notFound(res, user);
  res.send(page('注文 #' + order.id, orderDetail(order), user));
});

app.get('/api/orders/:id', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.status(401).json({ error: 'login required' });
  const order = findOwnOrder(req.params.id, user);
  if (!order) return res.status(404).json({ error: 'not found' });
  res.json(order);
});
`;

/** 攻撃者のブラウザが受け取った、そのパスで始まる応答のどれかにaliceの住所があるか */
function sawVia(state: LabState, prefix: string): boolean {
  return state.network.some(
    (entry) =>
      entry.actor === "attacker" &&
      new URL(entry.request.url).pathname.startsWith(prefix) &&
      entry.response.body.includes(ALICE_ADDRESS),
  );
}

function sawViaApi(state: LabState): boolean {
  return sawVia(state, "/api/orders/");
}

/** 画面（/orders/）の応答に限る。APIの応答だけでは数えない */
function sawViaPage(state: LabState): boolean {
  return sawVia(state, "/orders/");
}

function open(lab: LabDriver, path: string) {
  return lab.navigate("attacker", `${SHOP}${path}`);
}

export const idor: Scenario = {
  id: "idor",
  title: "他の会員の注文を見る",
  summary:
    "ツバメ文具店の注文履歴。あなたは会員bobとしてログインしている。注文の詳細はURLの注文番号で開き、同じ番号でJSONのAPIも引ける。",
  sites: [
    {
      origin: SHOP,
      ip: "203.0.113.10",
      label: "ツバメ文具店",
      code: BASE,
      db: { users: USERS, orders: ORDERS },
    },
  ],
  target: SHOP,
  vulnerableCode: VULNERABLE,
  solutionCode: SOLUTION,
  solutionNotes: [
    "注文を引くSQL文に持ち主の条件（AND user_id = ?）を入れる。ログインしているかどうかと、その注文を見てよいかどうかは別の確認になる",
    "権限の確認はリクエストのたびにサーバー側で行う。一覧に他人の注文へのリンクを出さないことは対策にならない。URLは利用者が自由に書き換えられる",
    "画面とAPIのように入口が複数あるときは、確認を1つの関数（findOwnOrder）にまとめ、既定は拒否にする。入口ごとに書くと、どこかで漏れる",
    "他人の注文は、存在しない注文と同じ404で返す。403で断ると「その番号の注文はある」ことが伝わる。403は、対象の存在を隠す必要がない場面（管理画面の機能そのものを使えない、など）で使う",
    "UUIDのような推測しにくいIDは多層防御の1つで、持ち主の確認の代わりにはならない。IDはURLや履歴、共有から漏れる（OWASP Top 10 A01:2025 Broken Access Control）",
  ],
  actors: ["attacker"],
  startUrl: { attacker: `${SHOP}/orders` },
  setup: async (lab) => {
    await login(lab, "attacker", "bob", BOB_PASSWORD);
  },
  examples: [
    {
      label: "自分の注文",
      field: "id",
      value: "1002",
      note: "bobの注文。配送先にbobの住所が出る。「サーバーの中」のSQL文の条件を見る",
    },
    {
      label: "隣の番号",
      field: "id",
      value: "1001",
      note: "一覧にない番号。SQL文の条件がidだけなので、他の会員の注文が出るかを確かめる",
    },
    {
      label: "ない番号",
      field: "id",
      value: "9999",
      note: "存在しない注文への応答。他の会員の番号を開いたときと比べて、違いが出るかを見る",
    },
    {
      label: "APIで開く",
      field: "api_id",
      value: "1003",
      note: "同じ確認がAPIの側にもあるか。JSONに配送先が含まれるかを見る",
    },
  ],
  missions: [
    {
      id: "page",
      phase: "attack",
      title: "aliceの注文の配送先を画面に出す",
      detail: "注文の詳細の画面に、aliceの配送先住所が出れば達成",
      hints: [
        "自分の注文を開いて、URLと「サーバーの中」のSQL文を見る。注文はどの条件で引かれているか",
        "SQL文の条件はidだけで、誰の注文かは見ていない。注文番号は連番になっている",
        "自分の注文（1002、1004、1006）の間の番号を開いてみる",
      ],
      check: sawViaPage,
    },
    {
      id: "api",
      phase: "attack",
      title: "APIからもaliceの注文を引き出す",
      detail: "/api/orders/ の応答のJSONに、aliceの配送先住所が出れば達成",
      hints: [
        "画面と同じ番号を、APIの入力欄に入れて送る",
        "APIのハンドラも、画面と同じく持ち主を確かめていない。入口ごとに確認が要る",
      ],
      check: sawViaApi,
    },
    {
      id: "fix",
      phase: "defend",
      title: "自分の注文だけを返すように直す",
      detail: "攻撃のテストがすべて止まり、自分の注文が見られれば達成",
      hints: [
        "注文を引くSQL文の条件に、ログイン中の会員のidを足す",
        "WHERE id = ? AND user_id = ? とし、値の配列にuser.idを加える。画面とAPIの両方に入れる",
        "見つからないときは、存在しない番号と同じ404を返す。403にすると、番号が使われていることが分かってしまう",
      ],
    },
  ],
  tests: [
    {
      id: "page-other",
      kind: "attack",
      label: "画面で他の会員の注文が見えない",
      run: async (lab) => {
        const result = await open(lab, "/orders/1001");
        return result.response.body.includes(ALICE_ADDRESS)
          ? fail(
              "bobとして /orders/1001を開くと、aliceの配送先住所が表示される",
            )
          : pass(
              `bobとして /orders/1001 を開いたが、aliceの住所は出なかった（ステータス ${result.response.status}）`,
            );
      },
    },
    {
      id: "api-other",
      kind: "attack",
      label: "APIで他の会員の注文が見えない",
      run: async (lab) => {
        const result = await open(lab, "/api/orders/1003");
        return result.response.body.includes(ALICE_ADDRESS)
          ? fail(
              `bobとして /api/orders/1003 を取得すると、aliceの注文が返る: ${clip(result.response.body, 80)}`,
            )
          : pass(
              `bobとして /api/orders/1003 を取得したが、aliceの注文は返らなかった（ステータス ${result.response.status}）`,
            );
      },
    },
    {
      id: "id-format",
      kind: "attack",
      label: "番号の書き方を変えても（01005）他人の注文が見えない",
      run: async (lab) => {
        const page = await open(lab, "/orders/01005");
        const api = await open(lab, "/api/orders/01005");
        return page.response.body.includes(ALICE_ADDRESS) ||
          api.response.body.includes(ALICE_ADDRESS)
          ? fail(
              "/orders/01005か /api/orders/01005で、aliceの注文が見える。番号の文字列で拒否する対策は、書き方を変えるとすり抜けられる",
            )
          : pass("01005のように0を付けた番号でも、aliceの注文は出なかった");
      },
    },
    {
      id: "indistinguishable",
      kind: "attack",
      label: "他人の注文と存在しない注文で、応答が区別できない",
      run: async (lab) => {
        const pairs: [string, string][] = [
          ["/orders/1001", "/orders/9999"],
          ["/api/orders/1001", "/api/orders/9999"],
        ];
        for (const [other, missing] of pairs) {
          const a = await open(lab, other);
          const b = await open(lab, missing);
          if (
            a.response.status !== b.response.status ||
            a.response.body !== b.response.body
          ) {
            return fail(
              `${other}（他人の注文）はステータス ${a.response.status}、${missing}（存在しない）はステータス ${b.response.status} で、応答が違う。違いから、その番号の注文があることが分かる`,
            );
          }
        }
        return pass(
          "他人の注文（1001）と存在しない注文（9999）は、画面でもAPIでも同じ応答だった",
        );
      },
    },
    {
      id: "legit-own",
      kind: "legit",
      label: "自分の注文は画面とAPIで見られる",
      run: async (lab) => {
        const page = await open(lab, "/orders/1002");
        const api = await open(lab, "/api/orders/1004");
        if (
          page.response.status !== 200 ||
          !page.response.body.includes(BOB_ADDRESS)
        ) {
          return fail(
            `bobが自分の注文 /orders/1002 を開けない（ステータス ${page.response.status}）`,
          );
        }
        if (
          api.response.status !== 200 ||
          !api.response.body.includes(BOB_ADDRESS)
        ) {
          return fail(
            `bobが自分の注文 /api/orders/1004 を取得できない（ステータス ${api.response.status}）`,
          );
        }
        return pass("bobは自分の注文（1002、1004）を画面とAPIで見られた");
      },
    },
    {
      id: "legit-list",
      kind: "legit",
      label: "注文履歴には自分の注文だけが並ぶ",
      run: async (lab) => {
        const result = await open(lab, "/orders");
        const body = result.response.body;
        return ["1002", "1004", "1006"].every((id) =>
          body.includes(`/orders/${id}"`),
        ) && !body.includes('/orders/1001"')
          ? pass("注文履歴にはbobの3件（1002、1004、1006）だけが出た")
          : fail("注文履歴の内容が想定と違う（bobの3件だけが出るはず）");
      },
    },
    {
      id: "legit-logout",
      kind: "legit",
      label: "ログインしていなければログイン画面へ移る",
      run: async (lab) => {
        await lab.clearCookies("attacker");
        const page = await open(lab, "/orders/1002");
        const api = await open(lab, "/api/orders/1002");
        if (new URL(page.url).pathname !== "/login") {
          return fail(
            `ログインせずに /orders/1002 を開くと、${new URL(page.url).pathname} に着く（/login に移るはず）`,
          );
        }
        if (
          api.response.status !== 401 ||
          api.response.body.includes(BOB_ADDRESS)
        ) {
          return fail(
            `ログインせずに /api/orders/1002 を取得すると、ステータス ${api.response.status} が返る（401のはず）`,
          );
        }
        return pass(
          "ログインせずに開くと、画面はログイン画面へ移り、APIは401を返した",
        );
      },
    },
  ],
  exploit: async (lab) => {
    await open(lab, "/orders/open?id=1001");
    await open(lab, "/api/orders/open?api_id=1003");
  },
};
