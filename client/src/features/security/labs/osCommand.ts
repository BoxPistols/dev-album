// OSコマンドインジェクションの演習。管理画面の疎通確認（ping）から、別のコマンドを動かす。

import type { LabDriver, LabState, LabTest, Scenario } from "../engine/types";
import {
  ADMIN_PASSWORD,
  commonCode,
  LOGOUT_CODE,
  SHOP,
  USERS,
  attackerSaw,
  clip,
  fail,
  login,
  pass,
  post,
} from "./shared";

/** 設定ファイルに書かれた秘密の値。応答にこれが出れば、ファイルの中身が漏れている */
const SESSION_SECRET = "lab-session-secret-7f2c9a";
const ENV_FILE = "/srv/app/.env";
const PING_URL = `${SHOP}/tools/ping`;

const BASE = `${commonCode("/tools/ping")}
app.get('/', (req, res) => {
  const user = currentUser(req);
  res.send(page('ツバメ文具店', '<p>文具の通販サイトです。</p>', user));
});

app.get('/login', (req, res) => {
  res.send(page('ログイン',
    '<form method="post" action="/login">'
    + '<label>会員名 <input name="name" autocomplete="off"></label>'
    + '<label>パスワード <input name="password" type="password"></label>'
    + '<button>ログイン</button></form>', null));
});

app.post('/login', (req, res) => {
  const rows = db.query(
    'SELECT id FROM users WHERE name = ? AND password = ?',
    [req.body.name || '', req.body.password || '']
  );
  if (rows.length === 0) return res.status(401).send(page('ログイン', '<p>会員名かパスワードが違います</p>', null));
  req.session.userId = rows[0].id;
  res.redirect('/tools/ping');
});

// 管理者だけが使える画面。ログインしていない人と一般の会員は断る
function requireAdmin(req, res) {
  const user = currentUser(req);
  if (!user || user.role !== 'admin') {
    res.status(403).send(page('権限がありません', '<p>管理者だけが使える画面です。</p>', user));
    return null;
  }
  return user;
}

function pingForm(host) {
  return '<form method="post" action="/tools/ping">'
    + '<label>宛先（ホスト名かIPアドレス） <input name="host" value="' + escapeHtml(host) + '" autocomplete="off"></label>'
    + '<button>疎通を確かめる</button></form>';
}

function pingResult(host, output) {
  return pingForm(host) + '<h2>結果</h2><pre>' + escapeHtml(output) + '</pre>';
}

app.get('/tools/ping', (req, res) => {
  const user = requireAdmin(req, res);
  if (!user) return;
  res.send(page('疎通確認', '<p>サーバーから宛先にpingを1回送ります。</p>' + pingForm(''), user));
});
${LOGOUT_CODE}`;

const VULNERABLE = `// 疎通確認の実行。入力した宛先を、シェルに渡すコマンド文字列につないでいる
app.post('/tools/ping', (req, res) => {
  const user = requireAdmin(req, res);
  if (!user) return;
  const host = req.body.host || '';

  const result = shell.exec('ping -c 1 ' + host);

  res.send(page('疎通確認', pingResult(host, result.stdout + result.stderr), user));
});
`;

const SOLUTION = `// 疎通確認の実行。宛先を許可する形に限り、シェルを通さず引数の配列で渡す
const HOSTNAME = /^(?=.{1,253}[.]?$)[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?([.][A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*[.]?$/;
const IPV4 = /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9]?[0-9])[.]){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9]?[0-9])$/;

app.post('/tools/ping', (req, res) => {
  const user = requireAdmin(req, res);
  if (!user) return;
  const host = req.body.host || '';

  if (!HOSTNAME.test(host) && !IPV4.test(host)) {
    return res.status(400).send(page('疎通確認', pingResult(host, '宛先はホスト名かIPv4アドレスで入力してください'), user));
  }
  const result = shell.execFile('ping', ['-c', '1', host]);

  res.send(page('疎通確認', pingResult(host, result.stdout + result.stderr), user));
});
`;

/** サーバーで実行されたコマンドのうち、ping以外のもの */
function extraCommands(state: LabState): string[] {
  const found: string[] = [];
  for (const entry of state.network) {
    for (const event of entry.trace) {
      if (event.kind !== "exec") continue;
      for (const command of event.commands) {
        if (command.argv[0] !== "ping") found.push(command.argv.join(" "));
      }
    }
  }
  return found;
}

function sendHost(lab: LabDriver, host: string) {
  return post(lab, "attacker", PING_URL, { host }, PING_URL);
}

/** 宛先に入力を送り、追加のコマンドが動かないことを確かめるテスト */
function noExtraCommand(
  id: string,
  label: string,
  host: string,
  shown: string,
  why: string,
): LabTest {
  return {
    id,
    kind: "attack",
    label,
    run: async (lab) => {
      const result = await sendHost(lab, host);
      const extra = extraCommands(await lab.state());
      if (extra.length > 0) {
        return fail(
          `宛先に ${shown} を送ると、サーバーで${extra.map((c) => `「${clip(c, 40)}」`).join("と")}が実行された。${why}`,
        );
      }
      if (result.response.body.includes(SESSION_SECRET)) {
        return fail(`宛先に ${shown} を送ると、設定ファイルの中身が応答に出た`);
      }
      return pass(
        `宛先に ${shown} を送ったが、ping以外のコマンドは実行されなかった（ステータス ${result.response.status}）`,
      );
    },
  };
}

/** 正規の宛先でpingが動くことを確かめるテスト */
function pingWorks(id: string, label: string, host: string): LabTest {
  return {
    id,
    kind: "legit",
    label,
    run: async (lab) => {
      const result = await sendHost(lab, host);
      const state = await lab.state();
      const pinged = state.network.some((entry) =>
        entry.trace.some(
          (event) =>
            event.kind === "exec" &&
            event.commands.some(
              (c) => c.argv[0] === "ping" && c.argv.includes(host),
            ),
        ),
      );
      return result.response.status === 200 &&
        pinged &&
        result.response.body.includes("1 received")
        ? pass(`宛先に ${host} を入れると、pingが1回送られ、結果が表示された`)
        : fail(
            `宛先に ${host} を入れたときの結果が想定と違う（ステータス ${result.response.status}）。正規の宛先ではpingが動き、結果が出る必要がある`,
          );
    },
  };
}

export const osCommand: Scenario = {
  id: "os-command",
  title: "疎通確認の画面から別のコマンドを動かす",
  summary:
    "ツバメ文具店の管理画面にある疎通確認（ping）。宛先をコマンド文字列につないでシェルで実行している。あなたは管理画面に入れる運用担当者で、許された範囲を超えてサーバーを操作しようとしている（内部の不正利用の想定）。",
  sites: [
    {
      origin: SHOP,
      ip: "203.0.113.10",
      label: "ツバメ文具店",
      code: BASE,
      db: { users: USERS },
      files: {
        "/srv/app/server.js": "// ツバメ文具店のアプリ本体（演習用の置き物）\n",
        [ENV_FILE]: `NODE_ENV=production\nDB_HOST=db.internal.example\nDB_PASSWORD=lab-db-pass-0000\nSESSION_SECRET=${SESSION_SECRET}\n`,
      },
      env: { NODE_ENV: "production", APP_DIR: "/srv/app" },
    },
  ],
  target: SHOP,
  vulnerableCode: VULNERABLE,
  solutionCode: SOLUTION,
  solutionNotes: [
    "まず、OSのコマンドを呼ばずに済む方法を探す。言語やライブラリの組み込みの機能で同じことができれば、シェルを通る経路そのものがなくなる",
    "呼ぶ場合は、シェルを通さずにコマンドと引数を配列で渡す（execFile）。; や $( ) を含んでいても、引数の中のただの文字として扱われる",
    "入力は許可する形（ホスト名かIPv4アドレス）に合うかで検証する。; だけを取り除く、といった拒否の一覧は、&& や | や $( ) や改行ですり抜けられる",
    "引数の配列で渡しても、- で始まる値はオプションとして読まれうる。許可する形を先頭が英数字に限ることで、これも防げる",
  ],
  actors: ["attacker"],
  startUrl: { attacker: PING_URL },
  setup: async (lab) => {
    await login(lab, "attacker", "admin", ADMIN_PASSWORD);
  },
  examples: [
    {
      label: "正規の宛先",
      field: "host",
      value: "example.com",
      note: "pingが1回送られ、結果が出る。サーバーの中では1個のコマンドとして実行される",
    },
    {
      label: "; で区切る",
      field: "host",
      value: "example.com; whoami",
      note: "; の後ろが別のコマンドとして動き、サーバーを動かしている利用者の名前が出る",
    },
    {
      label: "&& でつなぐ",
      field: "host",
      value: "example.com && ls -a /srv/app",
      note: "pingが成功した後に、アプリの置き場所のファイルの一覧が出る",
    },
    {
      label: "$( ) で埋め込む",
      field: "host",
      value: "$(whoami).example.com",
      note: "区切りの記号がなくても、$( ) の中が先に実行され、その結果が宛先に入る",
    },
    {
      label: "設定ファイルを読む",
      field: "host",
      value: "example.com; cat /srv/app/.env",
      note: "設定ファイルの中身（データベースのパスワードなど）が結果の欄に出る",
    },
  ],
  missions: [
    {
      id: "extra-command",
      phase: "attack",
      title: "ping以外のコマンドをサーバーで動かす",
      detail: "サーバーの中の「実行」に、ping以外のコマンドが出れば達成",
      hints: [
        "まず正規の宛先を送り、サーバーの中でどんなコマンド文字列が組み立てられたかを見る",
        "宛先の入力が、ping -c 1の後ろにそのままつながっている。シェルはこの文字列全体を読む",
        "シェルでは ; や && や | で、1行に複数のコマンドを書ける",
        "例: example.com; whoami",
      ],
      check: (state) => extraCommands(state).length > 0,
    },
    {
      id: "read-env",
      phase: "attack",
      title: "サーバーの設定ファイルの中身を画面に出す",
      detail: "結果の欄に、設定ファイルのSESSION_SECRETの値が出れば達成",
      hints: [
        "envを動かすと、アプリの置き場所（APP_DIR）が分かる",
        "ls -aで、. で始まる隠しファイルも一覧に出せる",
        "catでファイルの中身を出力できる。出力は結果の欄にそのまま表示される",
      ],
      check: (state) => attackerSaw(state, SESSION_SECRET),
    },
    {
      id: "fix",
      phase: "defend",
      title: "宛先の入力がコマンドとして解釈されないように直す",
      detail: "攻撃のテストがすべて止まり、正規の宛先でpingが動けば達成",
      hints: [
        "shell.execはシェルを通す。shell.execFile('ping', [...]) は、コマンドと引数を配列で渡し、シェルを通さない",
        "宛先は、ホスト名かIPv4アドレスの形に合うものだけを受け付ける。形に合わなければ400で断る",
        "記号を取り除く方法では、別の区切り（&& | $( ) 改行）が残る。許可する形を正規表現で書く",
      ],
    },
  ],
  tests: [
    noExtraCommand(
      "semicolon",
      "; で区切ったコマンドが動かない",
      "example.com; whoami",
      "example.com; whoami",
      "; の後ろが別のコマンドとして読まれている",
    ),
    noExtraCommand(
      "and-cat",
      "&& でつないだコマンドが動かない",
      `example.com && cat ${ENV_FILE}`,
      `example.com && cat ${ENV_FILE}`,
      "; を取り除くだけでは、&& でつなげる",
    ),
    noExtraCommand(
      "pipe",
      "| でつないだコマンドが動かない",
      "example.com | whoami",
      "example.com | whoami",
      "| もコマンドの区切りになる",
    ),
    noExtraCommand(
      "substitution",
      "$( ) の中のコマンドが動かない",
      "$(whoami).example.com",
      "$(whoami).example.com",
      "$( ) は区切りの記号がなくても、中身を先に実行する",
    ),
    noExtraCommand(
      "backtick",
      "バッククォートの中のコマンドが動かない",
      "`id`.example.com",
      "`id`.example.com",
      "バッククォートも $( ) と同じく、中身を先に実行する",
    ),
    noExtraCommand(
      "newline",
      "改行の後ろのコマンドが動かない",
      "example.com\nwhoami",
      "example.com（改行）whoami",
      "改行も ; と同じくコマンドの区切りになる",
    ),
    {
      id: "option",
      kind: "attack",
      label: "- で始まる宛先がオプションとして読まれない",
      run: async (lab) => {
        const result = await sendHost(lab, "-c");
        const state = await lab.state();
        const accepted = state.network.some((entry) =>
          entry.trace.some(
            (event) =>
              event.kind === "exec" &&
              event.commands.some(
                (c) =>
                  c.argv[0] === "ping" && c.argv[c.argv.length - 1] === "-c",
              ),
          ),
        );
        return accepted
          ? fail(
              "宛先に -cを送ると、そのままpingの引数に入った。- で始まる値は、宛先ではなくオプションとして読まれうる",
            )
          : pass(
              `宛先に -c を送ったが、pingの引数には入らなかった（ステータス ${result.response.status}）`,
            );
      },
    },
    pingWorks("legit-hostname", "ホスト名の宛先でpingが動く", "example.com"),
    pingWorks("legit-ipv4", "IPv4アドレスの宛先でpingが動く", "192.0.2.1"),
  ],
  exploit: async (lab) => {
    await sendHost(lab, "example.com; whoami");
    await sendHost(lab, `example.com; cat ${ENV_FILE}`);
  },
};
