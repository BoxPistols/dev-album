// 演習に共通する舞台。架空の通販サイト「ツバメ文具店」と、攻撃者のサイト。
// ドメインは予約済みの .exampleを使う（RFC 2606。実在のサイトには決して解決されない）。

import type { SqlRow } from "../engine/miniSql";
import type {
  Actor,
  BrowserResult,
  LabDriver,
  LabState,
  LabTestResult,
  SiteDef,
} from "../engine/types";
import { ATTACKER_SITE_CODE } from "../engine/world";

export const SHOP = "https://shop.example";
export const EVIL = "https://evil.example";

export const ADMIN_PASSWORD = "Zq7!vN2#kLp9";
export const ALICE_PASSWORD = "sunflower2024";
export const BOB_PASSWORD = "bob-pass-1234";

/** 会員。パスワードを平文で持つのは、認証の章で直す対象。ここでは話を1つに絞るためそのままにする */
export const USERS: SqlRow[] = [
  {
    id: 1,
    name: "admin",
    password: ADMIN_PASSWORD,
    role: "admin",
    email: "admin@shop.example",
  },
  {
    id: 2,
    name: "alice",
    password: ALICE_PASSWORD,
    role: "member",
    email: "alice@mail.example",
  },
  {
    id: 3,
    name: "bob",
    password: BOB_PASSWORD,
    role: "member",
    email: "bob@mail.example",
  },
  {
    id: 4,
    name: "o'brien",
    password: "shamrock77",
    role: "member",
    email: "obrien@mail.example",
  },
];

export const PRODUCTS: SqlRow[] = [
  { id: 1, name: "方眼ノートA5", price: 480, stock: 120 },
  { id: 2, name: "万年筆 細字", price: 3200, stock: 14 },
  { id: 3, name: "消しゴム2個組", price: 180, stock: 300 },
  { id: 4, name: "ノート用しおり", price: 260, stock: 75 },
];

/**
 * 画面の枠と、ログイン中の会員を引く関数。各演習のサーバーのコードの先頭に置く。
 * page()はタイトルを必ずエスケープし、本文（body）はHTMLとしてそのまま入れる。
 * 本文に利用者の入力を入れるときにエスケープするかどうかは、各ハンドラの責任になる。
 * memberPathは、ログイン中のヘッダーの会員名から開くページ（演習ごとにある画面を指す）。
 * guestNavは、ログインしていないときのヘッダーの右側
 */
export function commonCode(
  memberPath = "/mypage",
  guestNav = '<a href="/login">ログイン</a>',
): string {
  return `
function page(title, body, user) {
  const nav = user
    ? '<a href="${memberPath}">' + escapeHtml(user.name) + ' さん</a> <form method="post" action="/logout" class="inline"><button>ログアウト</button></form>'
    : '${guestNav}';
  return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>' + escapeHtml(title) + '</title></head><body>'
    + '<header><a class="brand" href="/">ツバメ文具店</a><nav>' + nav + '</nav></header>'
    + '<main><h1>' + escapeHtml(title) + '</h1>' + body + '</main></body></html>';
}

function currentUser(req) {
  const id = req.session.userId;
  if (!id) return null;
  return db.query('SELECT id, name, role, email FROM users WHERE id = ?', [id])[0] || null;
}
`;
}

export const COMMON_CODE = commonCode();

/** ログインの画面が無い演習用。ヘッダーに、行き先の無い「ログイン」のリンクを出さない */
export const COMMON_CODE_WITHOUT_LOGIN = commonCode("/mypage", "");

export const LOGOUT_CODE = `
app.post('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});
`;

export function attackerSite(): SiteDef {
  return {
    origin: EVIL,
    ip: "198.51.100.7",
    label: "攻撃者のサイト",
    attacker: true,
    code: ATTACKER_SITE_CODE,
  };
}

// ── 達成判定とテストで使う小道具 ──

/** その役のブラウザが持つセッションCookieから、サーバー側のセッションの中身を引く */
export function sessionOf(
  state: LabState,
  actor: Actor,
  origin = SHOP,
  cookieName = "sid",
): Record<string, unknown> | null {
  const host = new URL(origin).hostname;
  const cookie = state.actors[actor].cookies.find(
    (c) => c.name === cookieName && c.domain === host,
  );
  if (!cookie) return null;
  return state.sites[origin]?.sessions[cookie.value] ?? null;
}

/** 攻撃者役が受け取った応答のどれかに、その文字列が含まれるか */
export function attackerSaw(state: LabState, text: string): boolean {
  return state.network.some(
    (entry) =>
      (entry.actor === "attacker" || entry.actor === "script") &&
      entry.response.body.includes(text),
  );
}

export function post(
  lab: LabDriver,
  actor: Actor,
  url: string,
  body: Record<string, string>,
  initiator?: string,
): Promise<BrowserResult> {
  return lab.navigate(actor, {
    method: "POST",
    url,
    body,
    initiator: initiator ?? new URL(url).origin + "/",
  });
}

export function login(
  lab: LabDriver,
  actor: Actor,
  name: string,
  password: string,
  origin = SHOP,
): Promise<BrowserResult> {
  return post(
    lab,
    actor,
    `${origin}/login`,
    { name, password },
    `${origin}/login`,
  );
}

export function pass(detail: string): LabTestResult {
  return { pass: true, detail };
}

export function fail(detail: string): LabTestResult {
  return { pass: false, detail };
}

/** 画面に出す用に、長い文字列を切り詰める */
export function clip(text: string, max = 80): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

// ── HTMLを読む小道具（Workerの中にはDOMParserがないので、正規表現で必要な分だけ読む） ──

export interface ParsedForm {
  action: string;
  method: string;
  fields: Record<string, string>;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

/** HTMLの文字参照を1回だけ解く（&amp;lt; は &lt; になり、< にはならない） */
export function decodeEntities(text: string): string {
  return text.replace(
    /&(#[xX][0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g,
    (whole, ref: string) => {
      if (ref.startsWith("#")) {
        const code =
          ref[1] === "x" || ref[1] === "X"
            ? parseInt(ref.slice(2), 16)
            : parseInt(ref.slice(1), 10);
        return code >= 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : whole;
      }
      return NAMED_ENTITIES[ref.toLowerCase()] ?? whole;
    },
  );
}

function attribute(tag: string, name: string): string | undefined {
  const match = new RegExp(
    `\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`,
    "i",
  ).exec(tag);
  if (!match) return undefined;
  return match[2] ?? match[3] ?? match[4] ?? "";
}

/** HTMLの中のフォームを読み、送信先と送られる値を取り出す。値の文字参照は解いて返す */
export function parseForms(html: string, baseUrl: string): ParsedForm[] {
  const forms: ParsedForm[] = [];
  const formPattern = /<form\b([^>]*)>([\s\S]*?)<\/form>/gi;
  let match: RegExpExecArray | null;
  while ((match = formPattern.exec(html))) {
    const open = `<form${match[1]}>`;
    const fields: Record<string, string> = {};
    const inputPattern =
      /<(input|textarea|select)\b([^>]*)>(?:([\s\S]*?)<\/\1>)?/gi;
    let input: RegExpExecArray | null;
    while ((input = inputPattern.exec(match[2]))) {
      const tag = `<${input[1]}${input[2]}>`;
      const name = attribute(tag, "name");
      if (!name) continue;
      const type = (attribute(tag, "type") ?? "").toLowerCase();
      if (type === "submit" || type === "button") continue;
      fields[name] = decodeEntities(
        input[1].toLowerCase() === "textarea"
          ? (input[3] ?? "")
          : (attribute(tag, "value") ?? ""),
      );
    }
    let action = baseUrl;
    try {
      action = new URL(attribute(open, "action") ?? "", baseUrl).href;
    } catch {
      // 読めない送信先は、元のページに送る
    }
    forms.push({
      action,
      method: (attribute(open, "method") ?? "GET").toUpperCase(),
      fields,
    });
  }
  return forms;
}

/**
 * 応答のHTMLに、ブラウザがスクリプトとして解釈する要素があるか。
 * <script>、on〜 のイベントハンドラ属性、javascript: のURLを数える。
 * 引数のmarkerを渡すと、それを含む要素だけを数える（教材のページにもとからあるスクリプトを除くため）
 */
export function findScriptableMarkup(html: string, marker?: string): string[] {
  const found: string[] = [];
  const patterns = [
    /<script\b[^>]*>[\s\S]*?<\/script>/gi,
    /<[a-z][^>]*\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)[^>]*>/gi,
    /<[a-z][^>]*\s(?:href|src|action|formaction)\s*=\s*["']?\s*javascript:[^>]*>/gi,
  ];
  for (const pattern of patterns) {
    for (const match of html.matchAll(pattern)) {
      if (!marker || match[0].includes(marker)) found.push(match[0]);
    }
  }
  return found;
}
