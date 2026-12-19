// セッション固定の演習。攻撃者が用意したセッションIDで被害者にログインさせ、同じIDでログイン後の状態を使う。

import type { Cookie, LabDriver, LabState, Scenario } from "../engine/types";
import {
  ALICE_PASSWORD,
  BOB_PASSWORD,
  COMMON_CODE,
  LOGOUT_CODE,
  SHOP,
  USERS,
  fail,
  login,
  parseForms,
  pass,
  sessionOf,
} from "./shared";

const LOGIN_URL = `${SHOP}/login`;
const ALICE_ID = 2;

const BASE = `${COMMON_CODE}
app.get('/', (req, res) => {
  const user = currentUser(req);
  res.send(page('ツバメ文具店', '<p>文具の通販サイトです。</p>', user));
});

function loginForm(error) {
  return (error ? '<p class="error">' + escapeHtml(error) + '</p>' : '')
    + '<form method="post" action="/login">'
    + '<label>会員名 <input name="name" autocomplete="off"></label>'
    + '<label>パスワード <input name="password" type="password"></label>'
    + '<button>ログイン</button></form>';
}

app.get('/login', (req, res) => {
  const user = currentUser(req);
  if (user) return res.redirect('/mypage');
  res.send(page('ログイン', loginForm(''), null));
});

app.get('/mypage', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.redirect('/login');
  res.send(page('マイページ',
    '<table><tr><th>会員名</th><td>' + escapeHtml(user.name) + '</td></tr>'
    + '<tr><th>メール</th><td>' + escapeHtml(user.email) + '</td></tr></table>', user));
});
${LOGOUT_CODE}`;

const VULNERABLE = `// セッションの設定とログインの処理。URLの ?sid= も受け付け、ログインしてもIDを変えない
app.session({
  idFromQuery: true,
  adoptUnknownId: true,
  httpOnly: false,
  secure: false,
  sameSite: null,
});

app.post('/login', (req, res) => {
  const rows = db.query(
    'SELECT id FROM users WHERE name = ? AND password = ?',
    [req.body.name || '', req.body.password || '']
  );
  if (rows.length === 0) {
    return res.status(401).send(page('ログイン', loginForm('会員名かパスワードが違います'), null));
  }
  req.session.userId = rows[0].id;
  res.redirect('/mypage');
});
`;

const SOLUTION = `// IDはCookieだけで受け取り、サーバーが発行したものだけを使う。ログインの成功時にIDを作り直す
app.session({
  idFromQuery: false,
  adoptUnknownId: false,
  httpOnly: true,
  secure: true,
  sameSite: 'Lax',
});

app.post('/login', (req, res) => {
  const rows = db.query(
    'SELECT id FROM users WHERE name = ? AND password = ?',
    [req.body.name || '', req.body.password || '']
  );
  if (rows.length === 0) {
    return res.status(401).send(page('ログイン', loginForm('会員名かパスワードが違います'), null));
  }
  req.session.regenerate();
  req.session.userId = rows[0].id;
  res.redirect('/mypage');
});
`;

/** その役のブラウザが持つ、ツバメ文具店のsidの値 */
function sidOf(state: LabState, actor: "attacker" | "victim"): string | null {
  const cookie = state.actors[actor].cookies.find(
    // 本文の直し方どおり __Host-sidに名前を変えても同じセッションとして数える
    (c) =>
      (c.name === "sid" || c.name === "__Host-sid") &&
      c.domain === "shop.example",
  );
  return cookie?.value ?? null;
}

/** サーバーがセッションIDに使っているCookieの名前（sidか、改名後の__Host-sid） */
function sessionCookieName(state: LabState): string {
  return state.sites[SHOP]?.sessionCookieName ?? "sid";
}

/** サーバーが読む名前のクエリーでIDを渡すログインのURL。Cookie名を変えた場合もURLからの受け付けを検査できる */
function loginUrlWithId(state: LabState, value: string): string {
  return `${LOGIN_URL}?${encodeURIComponent(sessionCookieName(state))}=${encodeURIComponent(value)}`;
}

function userIdOf(
  state: LabState,
  actor: "attacker" | "victim",
): number | null {
  const session = sessionOf(state, actor, SHOP, sessionCookieName(state));
  return typeof session?.userId === "number" ? session.userId : null;
}

/**
 * 別の経路（同じサイトの別の画面の不具合など）でCookieを仕込まれた状態を作る。
 * サーバーが読む名前で仕込む。__Host- で始まる名前はSecureが必須
 */
function sidCookie(state: LabState, value: string): Cookie {
  const name = sessionCookieName(state);
  return {
    name,
    value,
    domain: "shop.example",
    hostOnly: true,
    path: "/",
    httpOnly: false,
    secure: name.startsWith("__Host-"),
  };
}

/** 攻撃者がトップページを開き、サーバーが発行したセッションIDを手に入れる */
async function attackerSid(lab: LabDriver): Promise<string> {
  await lab.navigate("attacker", { url: `${SHOP}/`, initiator: null });
  return sidOf(await lab.state(), "attacker") ?? "";
}

/**
 * 被害者がリンクを開き、表示されたログインのフォームからaliceとしてログインする。
 * フォームの送信先は /loginでクエリを引き継がないので、IDはCookieとして運ばれる
 */
async function victimOpensAndLogsIn(
  lab: LabDriver,
  link: string,
): Promise<void> {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return;
  }
  const opened = await lab.navigate("victim", {
    url: url.href,
    initiator: null,
  });
  const form = parseForms(opened.response.body, opened.url).find(
    (f) => "name" in f.fields && "password" in f.fields,
  );
  if (!form) return;
  await lab.navigate("victim", {
    method: form.method,
    url: form.action,
    body: { ...form.fields, name: "alice", password: ALICE_PASSWORD },
    initiator: opened.url,
  });
}

export const sessionFixation: Scenario = {
  id: "session-fixation",
  title: "用意したセッションIDでログインさせる",
  summary:
    "ツバメ文具店のログイン。URLの ?sid= で渡されたセッションIDも受け付け、ログインに成功してもIDを作り直さない。",
  sites: [
    {
      origin: SHOP,
      ip: "203.0.113.10",
      label: "ツバメ文具店",
      code: BASE,
      db: { users: USERS },
    },
  ],
  target: SHOP,
  vulnerableCode: VULNERABLE,
  solutionCode: SOLUTION,
  solutionNotes: [
    "ログインなど権限が変わるたびに、req.session.regenerate() でIDを作り直す。ログイン前に知られたIDは、ログイン後には使えなくなる",
    "セッションIDをURLに載せない（idFromQueryをfalseにする）。URLは履歴、Refererヘッダ、アクセスログに残り、リンクとして他人に渡せてしまう",
    "サーバーが発行していないIDは採用しない（adoptUnknownIdをfalseにする）。IDはCSPRNGで作り、64ビット以上のエントロピーを持たせる。この演習のIDは128ビット",
    "CookieにHttpOnly・Secure・SameSite=Laxを付ける。名前を __Host-sidにすると、Secure・Path=/・Domainなしが必須になり、サブドメインからCookieを上書きして仕込まれにくくなる",
    "URLでのIDの受け渡しを止めても、別の経路（サブドメインやXSS）でCookieを仕込まれることがある。ログイン時の再生成は、どの経路にも効く対策として必ず入れる",
  ],
  actors: ["attacker", "victim"],
  startUrl: { attacker: `${SHOP}/`, victim: `${SHOP}/` },
  examples: [
    {
      label: "正規のログイン",
      field: "name",
      value: "alice",
      note: "パスワード欄にsunflower2024を入れる。ログインの前後で、Cookieタブのsidの値が変わらないことを見る",
    },
    {
      label: "未登録の会員名",
      field: "name",
      value: "nobody",
      note: "ログインには失敗する。Cookieタブのsidは、トップページを開いたときに発行されたまま。IDはログインの前から決まっている",
    },
    {
      label: "自分の会員",
      field: "name",
      value: "bob",
      note: `攻撃者自身の会員（パスワード ${BOB_PASSWORD}）でログインする。sessionのregenerateが出ず、同じIDのままログイン済みになる`,
    },
    {
      label: "間違ったパスワード",
      field: "password",
      value: "wrong-password",
      note: "アドレスバーで https://shop.example/login?sid=（自分のsid）を開いてから送る。URLで渡したIDがそのまま読み込まれることを確かめる",
    },
  ],
  missions: [
    {
      id: "plant",
      phase: "attack",
      title: "被害者のブラウザに攻撃者のセッションIDを使わせる",
      detail:
        "被害者のブラウザのsidが、攻撃者のブラウザのsidと同じ値になれば達成",
      hints: [
        "トップページを開き、Cookieタブでsidの値を見る。サーバーの中にはsessionのcreateが出る",
        "ログインのURLに ?sid=（値）を付けて開くと、サーバーはそのIDのセッションを読み込み、同じ値をCookieに入れて返す",
        "自分のsidを付けたログインのURL（https://shop.example/login?sid=...）を、「被害者がリンクを開いてログインする」の入力に入れる",
      ],
      check: (state) => {
        const attacker = sidOf(state, "attacker");
        return attacker !== null && attacker === sidOf(state, "victim");
      },
    },
    {
      id: "hijack",
      phase: "attack",
      title: "攻撃者のブラウザをaliceとしてログインした状態にする",
      detail:
        "攻撃者はaliceのパスワードを知らない。攻撃者のブラウザのセッションがaliceのものになれば達成",
      hints: [
        "被害者がログインした後、自分のブラウザでマイページを開き直す",
        "サーバーはログインの成功時にreq.session.userIdを入れるだけで、IDを作り直していない",
        "被害者と同じIDを持つ攻撃者のブラウザも、そのセッションの持ち主として扱われる",
      ],
      check: (state) => userIdOf(state, "attacker") === ALICE_ID,
    },
    {
      id: "fix",
      phase: "defend",
      title: "ログイン前に知られたIDを、ログイン後に使えないように直す",
      detail:
        "攻撃のテストがすべて止まり、正規のログインとログアウトが通れば達成",
      hints: [
        "ログインに成功したら、userIdを入れる前にreq.session.regenerate()を呼ぶ",
        "app.sessionのidFromQueryとadoptUnknownIdをfalseにする。URLのIDも、サーバーが発行していないIDも受け付けない",
        "Cookieの属性はhttpOnly: true、secure: true、sameSite: 'Lax' にする",
      ],
    },
  ],
  victimActions: [
    {
      id: "open-link",
      label: "被害者がリンクを開いてログインする",
      detail:
        "被害者（alice）がメールで届いたリンクを開き、表示されたログイン画面に自分の会員名とパスワードを入れて送る。被害者はこのサイトのCookieを持っていない状態から始める",
      input: {
        label: "リンクのURL",
        initial: `${LOGIN_URL}?sid=`,
      },
      run: async (lab, input) => {
        await lab.clearCookies("victim");
        await victimOpensAndLogsIn(lab, input);
      },
    },
  ],
  tests: [
    {
      id: "url-sid",
      kind: "attack",
      label: "URLで渡したセッションIDが採用されない",
      run: async (lab) => {
        const sid = await attackerSid(lab);
        await lab.navigate("victim", {
          url: loginUrlWithId(await lab.state(), sid),
          initiator: null,
        });
        const state = await lab.state();
        return sidOf(state, "victim") !== sid
          ? pass(
              "攻撃者のsidを付けた /login?sid=... を被害者が開いたが、被害者には別のIDが発行された",
            )
          : fail(
              "攻撃者のsidを付けた /login?sid=... を被害者が開くと、被害者のCookieに同じIDが入る",
            );
      },
    },
    {
      id: "cookie-planted",
      kind: "attack",
      label: "Cookieで仕込まれたログイン前のIDが、ログイン後に使えない",
      run: async (lab) => {
        // URLの受け付けを止めただけでは足りないことを確かめる。別の経路でCookieを仕込まれた想定
        const sid = await attackerSid(lab);
        await lab.setCookie("victim", sidCookie(await lab.state(), sid));
        await login(lab, "victim", "alice", ALICE_PASSWORD);
        await lab.navigate("attacker", `${SHOP}/mypage`);
        const state = await lab.state();
        return userIdOf(state, "attacker") !== ALICE_ID
          ? pass(
              "被害者に攻撃者のsidを持たせてログインさせたが、攻撃者のブラウザはログイン状態にならなかった",
            )
          : fail(
              "被害者に攻撃者のsidを持たせてログインさせると、攻撃者のブラウザでaliceのマイページが開ける。ログインの成功時にIDを作り直していない",
            );
      },
    },
    {
      id: "unknown-cookie",
      kind: "attack",
      label: "サーバーが発行していないIDをCookieで送っても採用されない",
      run: async (lab) => {
        const chosen = "chosen-by-attacker-0001";
        await lab.setCookie("victim", sidCookie(await lab.state(), chosen));
        await lab.navigate("victim", `${SHOP}/`);
        const state = await lab.state();
        return !(chosen in (state.sites[SHOP]?.sessions ?? {}))
          ? pass(
              `sid=${chosen} を送ったが、サーバーはこのIDでセッションを作らなかった`,
            )
          : fail(
              `sid=${chosen} を送ると、サーバーがそのIDのままセッションを作る。攻撃者はサイトを開かなくても、好きなIDを決めて渡せる`,
            );
      },
    },
    {
      id: "unknown-url",
      kind: "attack",
      label: "自分で決めたIDをURLで渡しても、ログイン後のセッションに使えない",
      run: async (lab) => {
        const chosen = "chosen-by-attacker-0002";
        await victimOpensAndLogsIn(
          lab,
          loginUrlWithId(await lab.state(), chosen),
        );
        await lab.setCookie("attacker", sidCookie(await lab.state(), chosen));
        await lab.navigate("attacker", `${SHOP}/mypage`);
        const state = await lab.state();
        return userIdOf(state, "attacker") !== ALICE_ID
          ? pass(
              `被害者が /login?sid=${chosen} からログインした後、攻撃者が同じsidで開いてもログイン状態にならなかった`,
            )
          : fail(
              `被害者が /login?sid=${chosen} からログインすると、攻撃者が同じsidでaliceのマイページを開ける`,
            );
      },
    },
    {
      id: "cookie-attributes",
      kind: "attack",
      label: "セッションCookieにHttpOnly・Secure・SameSiteが付いている",
      run: async (lab) => {
        await lab.navigate("victim", `${SHOP}/`);
        const state = await lab.state();
        const cookie = state.actors.victim.cookies.find(
          (c) => c.name === "sid" || c.name === "__Host-sid",
        );
        if (!cookie)
          return fail(
            "トップページを開いても、セッションCookieが発行されなかった",
          );
        const missing = [
          cookie.httpOnly ? "" : "HttpOnly",
          cookie.secure ? "" : "Secure",
          cookie.sameSite === "Lax" || cookie.sameSite === "Strict"
            ? ""
            : "SameSite=Lax",
        ].filter(Boolean);
        return missing.length === 0
          ? pass(
              `トップページで発行された ${cookie.name} に、HttpOnly・Secure・SameSite=${cookie.sameSite} が付いていた`,
            )
          : fail(
              `トップページで発行された ${cookie.name} に ${missing.join("・")} が付いていない。HttpOnlyが無いと、スクリプトからIDを読める`,
            );
      },
    },
    {
      id: "legit-login",
      kind: "legit",
      label: "サイトを見てからログインしても、マイページが開ける",
      run: async (lab) => {
        await lab.navigate("victim", `${SHOP}/`);
        await login(lab, "victim", "alice", ALICE_PASSWORD);
        const result = await lab.navigate("victim", `${SHOP}/mypage`);
        return result.url === `${SHOP}/mypage` &&
          result.response.body.includes("alice@mail.example")
          ? pass(
              "トップページを開いた後にaliceでログインし、マイページが開けた",
            )
          : fail(
              `aliceでログインした後、マイページを開くと ${result.url} に移った`,
            );
      },
    },
    {
      id: "legit-logout",
      kind: "legit",
      label: "ログアウトするとセッションが消える",
      run: async (lab) => {
        await login(lab, "victim", "alice", ALICE_PASSWORD);
        const before = sidOf(await lab.state(), "victim");
        await lab.navigate("victim", {
          method: "POST",
          url: `${SHOP}/logout`,
          body: {},
          initiator: `${SHOP}/mypage`,
        });
        const result = await lab.navigate("victim", `${SHOP}/mypage`);
        const state = await lab.state();
        const gone =
          before !== null && !(before in (state.sites[SHOP]?.sessions ?? {}));
        return gone && result.url === LOGIN_URL
          ? pass(
              "ログアウトの後、ログイン中のIDはサーバーから消え、マイページを開くとログイン画面に移った",
            )
          : fail(
              `ログアウトの後も、ログイン中のIDが残っているか、マイページが開ける（移った先: ${result.url}）`,
            );
      },
    },
  ],
  exploit: async (lab) => {
    const sid = await attackerSid(lab);
    await lab.clearCookies("victim");
    await victimOpensAndLogsIn(lab, `${LOGIN_URL}?sid=${sid}`);
    await lab.navigate("attacker", `${SHOP}/mypage`);
  },
};
