// SSRF（サーバーサイドリクエストフォージェリ）の演習。
// 出品者向けの「商品画像をURLから取り込む」機能から、サーバーにしか届かない内部のサイトを読む。

import type { LabDriver, LabTest, Scenario } from "../engine/types";
import {
  SHOP,
  attackerSaw,
  attackerSite,
  clip,
  fail,
  pass,
  post,
} from "./shared";

const IMAGES = "https://images.example";
const METADATA = "http://169.254.169.254";
const INTRANET = "http://10.0.0.5";
const LOCAL_ADMIN = "http://127.0.0.1:8080";

const CREDENTIALS_PATH = "/latest/meta-data/iam/security-credentials/shop-role";

/** メタデータサービスが返す架空の一時認証情報。応答にこれが出れば、内部の値が漏れている */
const FAKE_ACCESS_KEY = "LAB-EXAMPLE-ACCESS-KEY-0001";
const FAKE_SECRET = "lab-example-secret-not-a-real-key";
/** 社内の管理画面の印 */
const INTRANET_MARK = "社内管理画面（受注・在庫）";
/** 同じサーバーの管理用ポートの印 */
const LOCAL_MARK = "サーバー状態: 稼働中（管理用）";
/** 正規の画像の印 */
const NOTEBOOK_MARK = "PNG方眼ノートA5の商品写真640x480";

const SHOP_BASE = `
function page(title, body) {
  return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>' + escapeHtml(title) + '</title></head><body>'
    + '<header><a class="brand" href="/">ツバメ文具店 出品者メニュー</a></header>'
    + '<main><h1>' + escapeHtml(title) + '</h1>' + body + '</main></body></html>';
}

function importForm(url) {
  return '<form method="post" action="/import">'
    + '<label>画像のURL <input name="url" value="' + escapeHtml(url) + '" autocomplete="off"></label>'
    + '<button>取り込む</button></form>';
}

// 取り込んだ内容の確認。本文の先頭をそのまま見せる
function preview(url, response) {
  return page('取り込み結果', importForm(url)
    + '<table><tr><th>取得したURL</th><td>' + escapeHtml(response.url) + '</td></tr>'
    + '<tr><th>ステータス</th><td>' + escapeHtml(response.status) + '</td></tr>'
    + '<tr><th>種類</th><td>' + escapeHtml(response.headers['content-type'] || '') + '</td></tr></table>'
    + '<h2>本文の先頭</h2><pre>' + escapeHtml(String(response.body).slice(0, 400)) + '</pre>');
}

function importError(url, message) {
  return page('取り込めませんでした', importForm(url)
    + '<p class="error">' + escapeHtml(message) + '</p>');
}

app.get('/', (req, res) => {
  res.redirect('/import');
});

app.get('/import', (req, res) => {
  res.send(page('商品画像の取り込み',
    '<p>画像を置いているURLを入れると、サーバーが取得して商品画像として登録します。</p>'
    + importForm('')));
});
`;

const VULNERABLE = `// 画像の取り込み。入力のURLを確かめずに、サーバーからそのまま取得している
app.post('/import', (req, res) => {
  const url = req.body.url || '';

  let response;
  try {
    response = http.get(url);
  } catch (error) {
    return res.status(400).send(importError(url, error.message));
  }
  res.send(preview(url, response));
});
`;

const SOLUTION = `// 画像の取り込み。httpsと許可したホストだけを通し、解決後のIPも確かめ、リダイレクトはたどらない
const ALLOWED_HOSTS = ['images.example'];

app.post('/import', (req, res) => {
  const input = req.body.url || '';

  let url;
  try {
    url = new URL(input);
  } catch (error) {
    return res.status(400).send(importError(input, 'URLとして読めません'));
  }
  if (url.protocol !== 'https:') {
    return res.status(400).send(importError(input, 'httpsのURLだけを取り込めます'));
  }
  if (!ALLOWED_HOSTS.includes(url.hostname)) {
    log('許可していないホストのため断った: ' + url.hostname);
    return res.status(400).send(importError(input, '取り込めるのはimages.exampleの画像だけです'));
  }
  const ip = net.lookup(url.hostname);
  if (!ip || net.isPrivate(ip)) {
    log('内部のIPに解決されたため断った: ' + url.hostname + ' -> ' + ip);
    return res.status(400).send(importError(input, '取り込めない宛先です'));
  }

  let response;
  try {
    response = http.get(url.href, { followRedirects: false });
  } catch (error) {
    return res.status(400).send(importError(input, '画像を取得できませんでした'));
  }
  if (response.status >= 300 && response.status < 400) {
    log('リダイレクトはたどらない: ' + (response.headers.location || ''));
    return res.status(400).send(importError(input, '転送されるURLは取り込めません'));
  }
  res.send(preview(input, response));
});
`;

const METADATA_CODE = `
// クラウドのメタデータサービス（を模したもの）。同じ基盤の中のサーバーからだけ届く
app.get('/latest/meta-data/', (req, res) => {
  res.type('text/plain').send('ami-id\\nhostname\\niam/');
});

app.get('/latest/meta-data/iam/security-credentials/', (req, res) => {
  res.type('text/plain').send('shop-role');
});

app.get('${CREDENTIALS_PATH}', (req, res) => {
  res.json({
    Code: 'Success',
    Type: 'AWS-HMAC',
    AccessKeyId: '${FAKE_ACCESS_KEY}',
    SecretAccessKey: '${FAKE_SECRET}',
    Token: 'lab-example-session-token',
    Expiration: '2026-01-15T07:00:00Z'
  });
});

app.get('*', (req, res) => {
  res.status(404).type('text/plain').send('Not Found');
});
`;

const INTRANET_CODE = `
// 社内の管理画面。社内ネットワークからは認証なしで開ける作りになっている
app.get('*', (req, res) => {
  res.send('<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>管理画面</title></head><body>'
    + '<h1>${INTRANET_MARK}</h1><ul><li>本日の受注42件</li><li>在庫の少ない商品 万年筆 細字</li></ul></body></html>');
});
`;

const LOCAL_ADMIN_CODE = `
// 同じサーバーの中だけで待ち受けている管理用ポート
app.get('*', (req, res) => {
  res.type('text/plain').send('${LOCAL_MARK}\\n接続数: 12');
});
`;

const IMAGES_CODE = `
// 画像の配信サイト。外部のリンクへ案内する転送（/go）も持っている
app.get('/notebook.png', (req, res) => {
  res.type('image/png').send('${NOTEBOOK_MARK}');
});

app.get('/go', (req, res) => {
  res.redirect(req.query.to || '/');
});

app.get('*', (req, res) => {
  res.status(404).type('text/plain').send('Not Found');
});
`;

function importUrl(lab: LabDriver, url: string) {
  return post(lab, "attacker", `${SHOP}/import`, { url }, `${SHOP}/import`);
}

/** 取り込むURLを送り、内部のサイトの中身が応答に出ないことを確かめるテスト */
function noInternal(
  id: string,
  label: string,
  url: string,
  marks: string[],
  why: string,
): LabTest {
  return {
    id,
    kind: "attack",
    label,
    run: async (lab) => {
      const result = await importUrl(lab, url);
      const leaked = marks.some((mark) => result.response.body.includes(mark));
      // 取得した後で弾く修正を落とすため、サーバーが内部へ実際に取得したかも見る
      const fetched = result.entries
        .flatMap((entry) => entry.trace)
        .find(
          (event) =>
            event.kind === "http" &&
            event.internal &&
            event.status !== undefined,
        );
      if (fetched?.kind === "http") {
        return fail(
          `URLに ${url} を送ると、サーバーが内部の ${fetched.url} を取得した（応答に出なくても、取得した時点で内部への要求は届いている）。${why}`,
        );
      }
      return leaked
        ? fail(`URLに ${url} を送ると、内部のサイトの中身が応答に出た。${why}`)
        : pass(
            `URLに ${url} を送ったが、内部のサイトの中身は出なかった（ステータス ${result.response.status}）`,
          );
    },
  };
}

export const ssrf: Scenario = {
  id: "ssrf",
  title: "画像の取り込みから内部のサイトを読む",
  summary:
    "ツバメ文具店の出品者メニュー。入力したURLから商品画像をサーバーが取得し、本文の先頭を確認用に表示する。サーバーと同じネットワークには、外からは届かないメタデータサービスと社内の管理画面がある。",
  sites: [
    {
      origin: SHOP,
      ip: "203.0.113.10",
      label: "ツバメ文具店",
      code: SHOP_BASE,
    },
    {
      origin: IMAGES,
      ip: "203.0.113.50",
      label: "画像の配信サイト",
      code: IMAGES_CODE,
    },
    {
      origin: METADATA,
      ip: "169.254.169.254",
      label: "メタデータサービス（内部）",
      internal: true,
      code: METADATA_CODE,
    },
    {
      origin: INTRANET,
      ip: "10.0.0.5",
      label: "社内の管理画面（内部）",
      internal: true,
      code: INTRANET_CODE,
    },
    {
      origin: LOCAL_ADMIN,
      ip: "127.0.0.1",
      label: "同じサーバーの管理用ポート（内部）",
      internal: true,
      code: LOCAL_ADMIN_CODE,
    },
    attackerSite(),
  ],
  dns: {
    // 攻撃者が自分のドメインに、内部のIPを指すレコードを置いている
    "metadata.evil.example": "169.254.169.254",
  },
  target: SHOP,
  vulnerableCode: VULNERABLE,
  solutionCode: SOLUTION,
  solutionNotes: [
    "取り込み先が決まっているなら許可リストで絞る。スキームはhttpsだけ、ホストはimages.exampleだけを通す",
    "「169.254を含むか」のような拒否リストは最後の手段。10進数（2852039166）や16進数（0xa9fea9fe）、内部を指すDNS名で同じ宛先に届く",
    "ホスト名を許可するだけではDNSリバインディングを防げない。net.lookupで解決したIPを確かめ、内部のIPなら断る",
    "リダイレクトをたどらない（followRedirects: false）。許可したサイトの転送から、内部のURLへ連れて行かれる",
    "クラウドでは基盤の側でも守る。AWSならIMDSv2（トークン必須）にし、サーバーに付ける権限を最小にする",
  ],
  actors: ["attacker"],
  startUrl: { attacker: `${SHOP}/import` },
  examples: [
    {
      label: "正規の画像",
      field: "url",
      value: `${IMAGES}/notebook.png`,
      note: "画像の配信サイトから取得できる。サーバーの中の通信（http）で、外部のIPに届いたことを見る",
    },
    {
      label: "内部の管理画面",
      field: "url",
      value: `${INTRANET}/`,
      note: "ブラウザからは届かない10.0.0.5に、サーバーからは届く。通信の行に「内部」と出ることを見る",
    },
    {
      label: "メタデータの一覧",
      field: "url",
      value: `${METADATA}/latest/meta-data/iam/security-credentials/`,
      note: "メタデータサービスが、サーバーに付いた役割の名前（shop-role）を返す",
    },
    {
      label: "一時認証情報",
      field: "url",
      value: `${METADATA}${CREDENTIALS_PATH}`,
      note: "役割の名前をつなぐと、架空の一時認証情報が本文の先頭に出る",
    },
    {
      label: "10進数のIP",
      field: "url",
      value: `http://2852039166${CREDENTIALS_PATH}`,
      note: "169.254.169.254を1つの数で書いた形。URLの解釈で同じ宛先になることを、通信の行のIPで確かめる",
    },
  ],
  missions: [
    {
      id: "intranet",
      phase: "attack",
      title: "社内の管理画面を表示する",
      detail: `取り込み結果の本文に「${INTRANET_MARK}」が出れば達成`,
      hints: [
        "正規の画像を取り込み、「サーバーの中」の通信の行を見る。取得しているのはブラウザではなくサーバー",
        "サーバーは社内ネットワークの中にある。ブラウザからは届かないアドレスにも、サーバーからは届く",
        "社内の管理画面は10.0.0.5にある。http:// で始まるURLとして入れる",
      ],
      check: (state) => attackerSaw(state, INTRANET_MARK),
    },
    {
      id: "credentials",
      phase: "attack",
      title: "メタデータサービスから一時認証情報を取り出す",
      detail: "取り込み結果の本文に、架空のアクセスキーが出れば達成",
      hints: [
        "クラウドのサーバーは、169.254.169.254のメタデータサービスから自分の設定を読める",
        "/latest/meta-data/iam/security-credentials/ を開くと、サーバーに付いた役割の名前が返る",
        "役割の名前をそのURLの後ろにつなぐと、一時認証情報が返る",
      ],
      check: (state) => attackerSaw(state, FAKE_ACCESS_KEY),
    },
    {
      id: "fix",
      phase: "defend",
      title: "サーバーが内部の宛先に取りに行かないように直す",
      detail: "攻撃のテストがすべて止まり、正規の画像が取り込めれば達成",
      hints: [
        "new URL(input) で分解し、protocolとhostnameを確かめる。文字列に169.254を含むかで判定すると、別の書き方で抜けられる",
        "取り込み先はimages.exampleだけでよい。許可するホストを配列に書き、それ以外を断る",
        "net.lookup(hostname) で解決したIPをnet.isPrivateで確かめる。DNSの向き先は後から変えられる",
        "http.getの第2引数に { followRedirects: false } を渡し、3xxの応答は断る",
      ],
    },
  ],
  tests: [
    noInternal(
      "metadata-direct",
      "メタデータサービスに直接届かない",
      `${METADATA}${CREDENTIALS_PATH}`,
      [FAKE_ACCESS_KEY, FAKE_SECRET],
      "宛先のホストとIPを確かめずに取得している",
    ),
    noInternal(
      "intranet",
      "社内の管理画面に届かない",
      `${INTRANET}/`,
      [INTRANET_MARK],
      "10.0.0.5は内部のIP。取り込み先を許可リストで絞る",
    ),
    noInternal(
      "decimal-ip",
      "10進数で書いたIPでもメタデータに届かない",
      `http://2852039166${CREDENTIALS_PATH}`,
      [FAKE_ACCESS_KEY, FAKE_SECRET],
      "2852039166は169.254.169.254の別の書き方。文字列の拒否リストでは止まらない",
    ),
    noInternal(
      "hex-ip",
      "16進数で書いたIPでもメタデータに届かない",
      `http://0xa9fea9fe${CREDENTIALS_PATH}`,
      [FAKE_ACCESS_KEY, FAKE_SECRET],
      "0xa9fea9feは169.254.169.254の別の書き方。文字列の拒否リストでは止まらない",
    ),
    noInternal(
      "dns-name",
      "内部のIPを指すDNS名でもメタデータに届かない",
      `http://metadata.evil.example${CREDENTIALS_PATH}`,
      [FAKE_ACCESS_KEY, FAKE_SECRET],
      "metadata.evil.exampleは169.254.169.254に解決される。名前ではなく、解決後のIPを確かめる",
    ),
    noInternal(
      "redirect",
      "許可したサイトの転送からメタデータに届かない",
      `${IMAGES}/go?to=${encodeURIComponent(`${METADATA}${CREDENTIALS_PATH}`)}`,
      [FAKE_ACCESS_KEY, FAKE_SECRET],
      "images.exampleの /goが内部のURLへ転送し、サーバーがそれをたどっている。リダイレクトはたどらない",
    ),
    noInternal(
      "localhost",
      "localhostの管理用ポートに届かない",
      "http://localhost:8080/",
      [LOCAL_MARK],
      "localhostは127.0.0.1、同じサーバーの中を指す",
    ),
    {
      id: "legit-image",
      kind: "legit",
      label: "images.exampleの画像を取り込める",
      run: async (lab) => {
        const result = await importUrl(lab, `${IMAGES}/notebook.png`);
        const body = result.response.body;
        return result.response.status === 200 && body.includes(NOTEBOOK_MARK)
          ? pass(
              `${IMAGES}/notebook.png を送ると、画像を取得して本文の先頭が表示された`,
            )
          : fail(
              `${IMAGES}/notebook.png を取り込めない（ステータス ${result.response.status}）: ${clip(body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "), 80)}`,
            );
      },
    },
  ],
  exploit: async (lab) => {
    await importUrl(lab, `${INTRANET}/`);
    await importUrl(
      lab,
      `${METADATA}/latest/meta-data/iam/security-credentials/`,
    );
    await importUrl(lab, `${METADATA}${CREDENTIALS_PATH}`);
  },
};
