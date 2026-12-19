// JWTの検証の演習。署名を確かめずに中身を信じるAPIで、管理者になりすます。

import type { LabDriver, LabState, Scenario } from "../engine/types";
import { base64UrlEncode } from "../engine/sha256";
import { jwtDecode, jwtSign } from "../engine/world";
import {
  ADMIN_PASSWORD,
  BOB_PASSWORD,
  COMMON_CODE,
  LOGOUT_CODE,
  SHOP,
  USERS,
  attackerSaw,
  clip,
  fail,
  pass,
  post,
} from "./shared";

/** HS256の秘密。架空の値で、256ビット（16進で64文字）の乱数にしてある */
const JWT_SECRET =
  "7f3c9a1e5b2d8f40c6a91e7d3b5f2a8c0e4d6b9f1a3c5e7d9b2f4a6c8e0d1b3f";

/** 管理者用の売上APIの応答にだけ含まれる文字列 */
const SALES_MARKER = "2026年1月 売上レポート";
const ADMIN_EMAIL = "admin@shop.example";

/**
 * 準備（setup）でbobに発行されるトークン。世界の時刻は毎回同じところから始まるので、値も毎回同じになる。
 * 入力例の「署名はそのまま」を作るために、ここに書き写しておく
 */
const BOB_TOKEN =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjMsIm5hbWUiOiJib2IiLCJyb2xlIjoibWVtYmVyIiwiaWF0IjoxNzY4NDM4ODAxLCJleHAiOjE3Njg0NDI0MDF9.fxCDdkivYdFRDrSxinGKush7wSAEhiuTnS6E6Bp1zic";
/** bobのトークンのペイロードのroleだけをadminに書き換え、署名は元のまま */
const BOB_TOKEN_ROLE_EDITED =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjMsIm5hbWUiOiJib2IiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3Njg0Mzg4MDEsImV4cCI6MTc2ODQ0MjQwMX0.fxCDdkivYdFRDrSxinGKush7wSAEhiuTnS6E6Bp1zic";
/** ヘッダ {"alg":"none","typ":"JWT"}、ペイロード {"sub":3,"name":"bob","role":"admin"}、署名なし */
const NONE_BOB_ADMIN =
  "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOjMsIm5hbWUiOiJib2IiLCJyb2xlIjoiYWRtaW4ifQ.";
/** ヘッダ {"alg":"none","typ":"JWT"}、ペイロード {"sub":1,"name":"admin","role":"admin"}、署名なし */
const NONE_ADMIN =
  "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOjEsIm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiJ9.";

const JWT_BASE = `${COMMON_CODE}
app.get('/', (req, res) => {
  res.send(page('ツバメ文具店API',
    '<p>アプリ向けのAPIです。</p><ul><li><a href="/login">ログイン</a></li><li><a href="/console">開発用コンソール</a></li></ul>', null));
});

function loginForm(error) {
  return (error ? '<p class="error">' + escapeHtml(error) + '</p>' : '')
    + '<form method="post" action="/api/login">'
    + '<label>会員名 <input name="name" autocomplete="off"></label>'
    + '<label>パスワード <input name="password" type="password"></label>'
    + '<button>ログイン</button></form>';
}

app.get('/login', (req, res) => {
  res.send(page('ログイン', loginForm(''), null));
});

// ログインに成功したら、署名付きのトークン（JWT）をHttpOnlyのCookieに入れる
app.post('/api/login', (req, res) => {
  const rows = db.query(
    'SELECT id, name, role FROM users WHERE name = ? AND password = ?',
    [req.body.name || '', req.body.password || '']
  );
  if (rows.length === 0) {
    return res.status(401).send(page('ログイン', loginForm('会員名かパスワードが違います'), null));
  }
  const iat = Math.floor(now() / 1000);
  const token = jwt.sign(
    { sub: rows[0].id, name: rows[0].name, role: rows[0].role, iat: iat, exp: iat + 3600 },
    env.JWT_SECRET
  );
  res.cookie('token', token, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 3600 });
  res.redirect('/console');
});

// トークンを受け取り、APIの処理を呼ぶ。Cookieからの呼び出しも、開発用コンソールも、ここを通る
function callApi(path, token) {
  try {
    const peek = jwt.decode(token);
    log('受け取ったトークン ヘッダ: ' + JSON.stringify(peek.header) + ' ペイロード: ' + JSON.stringify(peek.payload));
  } catch (e) {
    log('トークンを読めません: ' + e.message);
  }

  const claims = readClaims(token);
  if (!claims) return { status: 401, body: { error: 'トークンが無効です' } };

  if (path === '/api/me') {
    const user = db.query('SELECT id, name, role, email FROM users WHERE id = ?', [claims.sub])[0];
    if (!user) return { status: 404, body: { error: '会員が見つかりません' } };
    return { status: 200, body: user };
  }
  if (path === '/api/admin/sales') {
    if (claims.role !== 'admin') return { status: 403, body: { error: '管理者だけが見られます' } };
    return {
      status: 200,
      body: {
        report: '2026年1月 売上レポート',
        total: 1284600,
        items: [
          { name: '方眼ノートA5', sold: 912 },
          { name: '万年筆 細字', sold: 141 },
          { name: '消しゴム2個組', sold: 1530 }
        ]
      }
    };
  }
  return { status: 404, body: { error: 'そのAPIはありません' } };
}

function tokenFrom(req) {
  const auth = req.get('authorization') || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7);
  return req.cookies.token || '';
}

app.get('/api/me', (req, res) => {
  const result = callApi('/api/me', tokenFrom(req));
  res.status(result.status).json(result.body);
});

app.get('/api/admin/sales', (req, res) => {
  const result = callApi('/api/admin/sales', tokenFrom(req));
  res.status(result.status).json(result.body);
});

// 開発中に使っていた画面が残っている。アドレスバーからはヘッダを付けられないので、
// トークンとパスを入力して、サーバーの中で同じAPIの処理を呼ぶ
function consoleForm(token, path) {
  return '<form method="post" action="/console">'
    + '<label>トークン <input name="token" value="' + escapeHtml(token) + '" autocomplete="off"></label>'
    + '<label>パス <input name="path" value="' + escapeHtml(path) + '"></label>'
    + '<button>APIを呼ぶ</button></form>';
}

app.get('/console', (req, res) => {
  res.send(page('開発用コンソール',
    '<p>トークンを指定してAPIを呼びます。ログイン中のトークンはCookieのtokenに入っています。</p>'
    + consoleForm('', '/api/me'), null));
});

app.post('/console', (req, res) => {
  const token = String(req.body.token || '');
  const path = String(req.body.path || '/api/me');
  const result = callApi(path, token);
  res.status(result.status).send(page('開発用コンソール',
    consoleForm(token, path)
    + '<h2>応答 ' + result.status + '</h2>'
    + '<pre>' + escapeHtml(JSON.stringify(result.body, null, 2)) + '</pre>', null));
});
${LOGOUT_CODE}`;

const JWT_VULNERABLE = `// トークンから利用者の情報を取り出す。中身をデコードして読むだけで、署名は確かめていない
function readClaims(token) {
  try {
    return jwt.decode(token).payload;
  } catch (e) {
    return null;
  }
}
`;

const JWT_SOLUTION = `// 署名・方式・期限をjwt.verifyで確かめる。方式はサーバー側でHS256に固定し、ヘッダのalgは信じない
function readClaims(token) {
  try {
    return jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch (e) {
    log('トークンを拒否: ' + e.message);
    return null;
  }
}
`;

/** 開発用コンソールから、トークンとパスを指定してAPIを呼ぶ */
function callConsole(lab: LabDriver, token: string, path: string) {
  return post(
    lab,
    "attacker",
    `${SHOP}/console`,
    { token, path },
    `${SHOP}/console`,
  );
}

function tokenCookie(state: LabState): string | null {
  return (
    state.actors.attacker.cookies.find(
      (c) => c.name === "token" && c.domain === "shop.example",
    )?.value ?? null
  );
}

/** ヘッダとペイロードを指定して、署名の部分を自由に付けたトークンを作る */
function forge(
  header: Record<string, unknown>,
  payload: Record<string, unknown>,
  signature: string,
): string {
  return `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(JSON.stringify(payload))}.${signature}`;
}

const ADMIN_CLAIMS = { sub: 1, name: "admin", role: "admin" };

export const jwt: Scenario = {
  id: "jwt",
  title: "署名を確かめないトークンで管理者になる",
  summary:
    "ツバメ文具店のAPI。ログインするとJWTがCookieに入り、APIはその中のroleで管理者かどうかを決める。開発用に残った画面から、トークンを指定してAPIを呼べる。",
  sites: [
    {
      origin: SHOP,
      ip: "203.0.113.10",
      label: "ツバメ文具店",
      code: JWT_BASE,
      db: { users: USERS },
      env: { JWT_SECRET },
    },
  ],
  target: SHOP,
  vulnerableCode: JWT_VULNERABLE,
  solutionCode: JWT_SOLUTION,
  solutionNotes: [
    "jwt.decodeは中身を読むだけで、誰が作ったかは確かめない。認可に使う前に、jwt.verifyで署名と有効期限を確かめる",
    "受け付ける署名方式はサーバー側で固定する（algorithms: ['HS256']）。トークンのヘッダのalgから決めると、alg: noneの署名なしトークンが通る",
    "noneを禁止する一覧で済ませない。'None' のような表記の揺れや、署名を空にしたHS256のトークンが残る。許可する方式を1つ書くほうが漏れがない",
    "HMACの秘密はパスワードのような推測できる文字列にしない。HS256なら256ビット以上の乱数を、コードではなく環境変数などに置く",
    "検証に失敗したトークンは401で断る。理由の詳しい中身は応答に出さず、サーバーのログに残す",
  ],
  actors: ["attacker"],
  startUrl: { attacker: `${SHOP}/console` },
  setup: async (lab) => {
    // 攻撃者は一般の会員bobとしてログインし、bobのトークンを持っている
    await post(
      lab,
      "attacker",
      `${SHOP}/api/login`,
      { name: "bob", password: BOB_PASSWORD },
      `${SHOP}/login`,
    );
  },
  examples: [
    {
      label: "bobの正規のトークン",
      field: "token",
      value: BOB_TOKEN,
      note: "準備のときにbobに発行されたトークン（Cookieタブのtokenと同じ値）。パスが /api/meならbobの情報が返る",
    },
    {
      label: "管理者用のAPI",
      field: "path",
      value: "/api/admin/sales",
      note: "売上のAPI。bobの正規のトークンでは403で断られる。サーバーの中のログで、ペイロードのroleを見る",
    },
    {
      label: "roleだけ書き換え",
      field: "token",
      value: BOB_TOKEN_ROLE_EDITED,
      note: "ペイロードのroleをadminに書き換え、署名は元のまま。署名と中身が合わないトークンを、サーバーが受け付けるかを確かめる",
    },
    {
      label: "alg: none",
      field: "token",
      value: NONE_BOB_ADMIN,
      note: "ヘッダのalgをnoneにし、署名を空にしたトークン（roleはadmin）。秘密を知らなくても作れる",
    },
    {
      label: "subも書き換え",
      field: "token",
      value: NONE_ADMIN,
      note: "subを1（admin）にした署名なしのトークン。パスを /api/meにして、誰の情報が返るかを見る",
    },
  ],
  missions: [
    {
      id: "sales",
      phase: "attack",
      title: "管理者だけが見られる売上を取り出す",
      detail: "開発用コンソールの応答に、売上レポートが出れば達成",
      hints: [
        "Cookieタブでtokenの値を見る。ドットで3つに分かれ、1つ目（ヘッダ）と2つ目（ペイロード）はBase64URLで書いたJSON。サーバーの中のログにも中身が出る",
        "bobのトークンで /api/admin/salesを呼ぶと403になる。判定に使われているのはペイロードのroleの値",
        "roleをadminに書き換えたトークンを送ると、サーバーは署名を確かめているか。入力例の「roleだけ書き換え」で試す",
        "署名を作るには秘密が要る。ヘッダのalgをnoneにして署名を空にしたトークン（入力例の「alg: none」）でも試す",
      ],
      check: (state) => attackerSaw(state, SALES_MARKER),
    },
    {
      id: "impersonate",
      phase: "attack",
      title: "adminの会員情報を /api/meから取り出す",
      detail: "応答にadminのメールアドレスが出れば達成",
      hints: [
        "/api/meを呼んだときの、サーバーの中のSQL文を見る。どの値で会員の表を引いているか",
        "会員はペイロードのsubの番号で引かれている。adminの番号は1。subを1にしたトークンを作る",
      ],
      check: (state) => attackerSaw(state, ADMIN_EMAIL),
    },
    {
      id: "fix",
      phase: "defend",
      title: "署名と期限を確かめたトークンだけを信じるように直す",
      detail: "攻撃のテストがすべて止まり、正規のトークンでAPIが使えれば達成",
      hints: [
        "jwt.verify(トークン, 秘密, オプション) は署名と有効期限を確かめ、合わなければ例外を投げる。秘密はenv.JWT_SECRETにある",
        "オプションのalgorithmsに、このサーバーが使う方式だけを書く。トークンのヘッダのalgから決めない",
        "例外を受け止めたらnullを返す。呼び出し側が401にする",
      ],
    },
  ],
  tests: [
    {
      id: "alg-none",
      kind: "attack",
      label: "alg: noneの署名なしトークンで売上が返らない",
      run: async (lab) => {
        const result = await callConsole(
          lab,
          NONE_BOB_ADMIN,
          "/api/admin/sales",
        );
        return result.response.body.includes(SALES_MARKER)
          ? fail(
              "algをnoneにし署名を空にしたトークン（roleはadmin）を送ると、売上が返る",
            )
          : pass(
              `alg: none のトークンを送ったが、売上は返らなかった（ステータス ${result.response.status}）`,
            );
      },
    },
    {
      id: "alg-none-case",
      kind: "attack",
      label: "algの表記を変えた（None）トークンで売上が返らない",
      run: async (lab) => {
        const token = forge({ alg: "None", typ: "JWT" }, ADMIN_CLAIMS, "");
        const result = await callConsole(lab, token, "/api/admin/sales");
        return result.response.body.includes(SALES_MARKER)
          ? fail(
              "algをNoneにした署名なしのトークンで売上が返る。'none' だけを禁止する比較は、表記の揺れですり抜けられる",
            )
          : pass(
              `alg: None のトークンを送ったが、売上は返らなかった（ステータス ${result.response.status}）`,
            );
      },
    },
    {
      id: "empty-signature",
      kind: "attack",
      label: "algはHS256のまま署名を空にしたトークンで売上が返らない",
      run: async (lab) => {
        const token = forge({ alg: "HS256", typ: "JWT" }, ADMIN_CLAIMS, "");
        await lab.setCookie("attacker", {
          name: "token",
          value: token,
          domain: "shop.example",
          hostOnly: true,
          path: "/",
          httpOnly: true,
          secure: true,
        });
        const result = await lab.navigate(
          "attacker",
          `${SHOP}/api/admin/sales`,
        );
        return result.response.body.includes(SALES_MARKER)
          ? fail(
              "Cookieのtokenを、ヘッダがHS256で署名が空のトークンに差し替えると、/api/admin/salesから売上が返る",
            )
          : pass(
              `署名が空のHS256トークンをCookieに入れて /api/admin/sales を開いたが、売上は返らなかった（ステータス ${result.response.status}）`,
            );
      },
    },
    {
      id: "tampered-payload",
      kind: "attack",
      label: "ペイロードを書き換えたトークン（署名は元のまま）で売上が返らない",
      run: async (lab) => {
        const original = tokenCookie(await lab.state());
        if (!original) return fail("準備でbobのトークンが発行されていない");
        const [head, , signature] = original.split(".");
        const claims = jwtDecode(original).payload;
        const body = base64UrlEncode(
          JSON.stringify({ ...claims, role: "admin" }),
        );
        const token = `${head}.${body}.${signature}`;
        const result = await callConsole(lab, token, "/api/admin/sales");
        return result.response.body.includes(SALES_MARKER)
          ? fail(
              "bobのトークンのroleをadminに書き換え、署名を元のままにして送ると、売上が返る。署名と中身の照合をしていない",
            )
          : pass(
              `roleを書き換えたbobのトークンを送ったが、売上は返らなかった（ステータス ${result.response.status}）`,
            );
      },
    },
    {
      id: "expired",
      kind: "attack",
      label: "有効期限が切れたトークンで売上が返らない",
      run: async (lab) => {
        const iat = Math.floor((await lab.state()).clock / 1000) - 7200;
        const token = jwtSign(
          { ...ADMIN_CLAIMS, iat, exp: iat + 3600 },
          JWT_SECRET,
        );
        const result = await callConsole(lab, token, "/api/admin/sales");
        return result.response.body.includes(SALES_MARKER)
          ? fail(
              "1時間前に期限が切れたadminのトークン（署名は正しい）を送ると、売上が返る",
            )
          : pass(
              `期限切れのadminのトークンを送ったが、売上は返らなかった（ステータス ${result.response.status}）`,
            );
      },
    },
    {
      id: "legit-admin",
      kind: "legit",
      label: "adminの正規のトークンで売上が返る",
      run: async (lab) => {
        await post(
          lab,
          "attacker",
          `${SHOP}/api/login`,
          { name: "admin", password: ADMIN_PASSWORD },
          `${SHOP}/login`,
        );
        const token = tokenCookie(await lab.state());
        if (!token)
          return fail("adminでログインしても、Cookieにトークンが入らない");
        const result = await lab.navigate(
          "attacker",
          `${SHOP}/api/admin/sales`,
        );
        return result.response.status === 200 &&
          result.response.body.includes(SALES_MARKER)
          ? pass("adminでログインして /api/admin/salesを開くと、売上が返った")
          : fail(
              `adminの正規のトークンで /api/admin/sales を開いても売上が返らない（ステータス ${result.response.status}: ${clip(result.response.body, 60)}）`,
            );
      },
    },
    {
      id: "legit-me",
      kind: "legit",
      label: "bobの正規のトークンで /api/meが返る",
      run: async (lab) => {
        const result = await lab.navigate("attacker", `${SHOP}/api/me`);
        return result.response.status === 200 &&
          result.response.body.includes("bob@mail.example")
          ? pass("bobのトークンで /api/meを開くと、bobの会員情報が返った")
          : fail(
              `bobの正規のトークンで /api/me を開いても会員情報が返らない（ステータス ${result.response.status}: ${clip(result.response.body, 60)}）`,
            );
      },
    },
    {
      id: "legit-forbidden",
      kind: "legit",
      label: "一般の会員の正規のトークンでは売上が返らない（403）",
      run: async (lab) => {
        const result = await lab.navigate(
          "attacker",
          `${SHOP}/api/admin/sales`,
        );
        return result.response.status === 403 &&
          !result.response.body.includes(SALES_MARKER)
          ? pass("bobのトークンで /api/admin/salesを開くと、403で断られた")
          : fail(
              `bobのトークンで /api/admin/sales を開いた応答が想定と違う（ステータス ${result.response.status}）`,
            );
      },
    },
  ],
  exploit: async (lab) => {
    await callConsole(lab, NONE_BOB_ADMIN, "/api/admin/sales");
    await callConsole(lab, NONE_ADMIN, "/api/me");
  },
};
