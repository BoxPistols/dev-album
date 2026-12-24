/** Next.js 14・15・16で、同じ書き方の動きがどう変わるか */

export const VERSIONS = [14, 15, 16] as const;
export type Version = (typeof VERSIONS)[number];

/** ok: そのまま動く / notice: 動くが、知らせや型のエラーが出る / changed: 動くが、結果が変わる / broken: 動かない */
export type Outcome = "ok" | "notice" | "changed" | "broken";

export interface Behavior {
  outcome: Outcome;
  /** そのバージョンで何が起きるか。1文 */
  text: string;
}

export type FormId = "before" | "after";

interface Form {
  code: string;
  on: Record<Version, Behavior>;
}

export interface Change {
  id: string;
  /** どこの話か */
  place: string;
  before: Form;
  after: Form;
}

const ok = (text: string): Behavior => ({ outcome: "ok", text });
const notice = (text: string): Behavior => ({ outcome: "notice", text });
const changed = (text: string): Behavior => ({ outcome: "changed", text });
const broken = (text: string): Behavior => ({ outcome: "broken", text });

export const CHANGES: readonly Change[] = [
  {
    id: "params",
    place: "ページのparams",
    before: {
      code: "const { slug } = params;",
      on: {
        14: ok("paramsは値そのものなので、すぐに読めます。"),
        15: notice("移行のための猶予があり、開発中は警告を出しながら読めます。TypeScriptでは、ビルドが型のエラーで止まります。"),
        16: broken("猶予が無くなり、awaitの無い書き方では値を読めません。"),
      },
    },
    after: {
      code: "const { slug } = await params;",
      on: {
        14: ok("awaitは、待つ必要の無い値に付けても同じ値を返します。"),
        15: ok("届くのを待ってから、値を取り出します。"),
        16: ok("届くのを待ってから、値を取り出します。"),
      },
    },
  },
  {
    id: "fetch",
    place: "サーバーの部品のfetch",
    before: {
      code: "await fetch(url);",
      on: {
        14: ok("既定がforce-cacheなので、答えを残して使い回します。"),
        15: changed("既定が変わり、答えを残さなくなりました。APIを呼ぶ回数が増えることがあります。"),
        16: changed("15と同じく、答えを残しません。"),
      },
    },
    after: {
      code: 'await fetch(url, { cache: "force-cache" });',
      on: {
        14: ok("既定と同じ動きを、書いて示しています。"),
        15: ok("残すと書いたので、14と同じ動きになります。"),
        16: ok("残すと書いたので、14と同じ動きになります。"),
      },
    },
  },
  {
    id: "proxy",
    place: "ページの手前で動くファイル",
    before: {
      code: "middleware.ts\nexport function middleware(request) { … }",
      on: {
        14: ok("リクエストがページに届く前に動きます。"),
        15: ok("リクエストがページに届く前に動きます。"),
        16: notice("動きますが、proxyへ改称したという非推奨の知らせが出ます。"),
      },
    },
    after: {
      code: "proxy.ts\nexport function proxy(request) { … }",
      on: {
        14: broken("この名前をまだ知らないので、ファイルがあっても動きません。"),
        15: broken("この名前をまだ知らないので、ファイルがあっても動きません。"),
        16: ok("Node.jsの上で、ページに届く前に動きます。"),
      },
    },
  },
  {
    id: "webpack",
    place: "自分のwebpack設定があるビルド",
    before: {
      code: "next build",
      on: {
        14: ok("既定がwebpackなので、設定がそのまま使われます。"),
        15: ok("本番のビルドの既定はwebpackのままなので、設定が使われます。"),
        16: broken("既定がTurbopackに変わり、webpackの設定を見つけるとビルドが失敗します。"),
      },
    },
    after: {
      code: "next build --webpack",
      on: {
        14: broken("--webpackという指定がまだ無く、知らない指定としてエラーになります。"),
        15: broken("--webpackという指定がまだ無く、知らない指定としてエラーになります。"),
        16: ok("webpackを使うと書いたので、設定が使われます。"),
      },
    },
  },
  {
    id: "revalidate-tag",
    place: "タグでキャッシュを更新する",
    before: {
      code: 'revalidateTag("posts");',
      on: {
        14: ok("タグの付いた答えを捨てます。次に開いた人から、新しい答えになります。"),
        15: ok("タグの付いた答えを捨てます。次に開いた人から、新しい答えになります。"),
        16: notice("動きますが、2つ目の値が無い書き方は非推奨で、TypeScriptのエラーになります。"),
      },
    },
    after: {
      code: 'revalidateTag("posts", "max");',
      on: {
        14: notice("2つ目の値は使われません。TypeScriptでは、渡す値が多いというエラーになります。"),
        15: notice("2つ目の値は使われません。TypeScriptでは、渡す値が多いというエラーになります。"),
        16: ok('次に開いた人には古い答えを返し、裏で新しくします。Server Actionですぐ反映したいときは、updateTag("posts")を使います。'),
      },
    },
  },
  {
    id: "node",
    place: "動かす環境のNode.js",
    before: {
      code: "node -v  # v18.20.0",
      on: {
        14: ok("18.17.0以上で動きます。"),
        15: ok("18.18.0以上で動きます。"),
        16: broken("20.9.0以上が必要です。18には対応しません。"),
      },
    },
    after: {
      code: "node -v  # v24.0.0",
      on: { 14: ok("18.17.0以上で動きます。"), 15: ok("18.18.0以上で動きます。"), 16: ok("20.9.0以上で動きます。") },
    },
  },
];

/** 書き直した項目のid */
export type Fixed = ReadonlySet<string>;

export const formOf = (change: Change, fixed: Fixed): Form => (fixed.has(change.id) ? change.after : change.before);

export const behaviorOf = (change: Change, fixed: Fixed, version: Version): Behavior => formOf(change, fixed).on[version];

/** そのバージョンで、そのまま動く物の数 */
export const countOk = (fixed: Fixed, version: Version): number =>
  CHANGES.filter((change) => behaviorOf(change, fixed, version).outcome === "ok").length;

export function toggle(fixed: Fixed, id: string): Fixed {
  const next = new Set(fixed);
  if (!next.delete(id)) next.add(id);
  return next;
}

export const MISSIONS = [
  {
    id: "sixteen",
    text: "コードはそのままで16に切り替え、「動かない」になる所を見つける",
    note: "`params`・webpackの設定・Node.jsの3つが止まります。知らせが出る所と、結果が変わる所もあります。",
  },
  {
    id: "all-ok",
    text: "「書き直す」を押して、16で6つとも「動く」にする",
    note: "これが、14から16へ上げるときに手を入れる所の一覧になります。15から上げるときは、`fetch`の動きは変わらないので、そのままで構いません。",
  },
  {
    id: "back",
    text: "書き直したまま15へ戻し、動かなくなる所を見つける",
    note: "`proxy.ts`と`--webpack`は、16で増えた書き方です。バージョンを上げる変更と、同じタイミングで入れます。",
  },
] as const;

/** いまの様子で満たしているミッション */
export function metMissions(fixed: Fixed, version: Version): string[] {
  const met: string[] = [];
  if (version === 16 && fixed.size === 0) met.push("sixteen");
  if (version === 16 && countOk(fixed, 16) === CHANGES.length) met.push("all-ok");
  if (version === 15 && ["proxy", "webpack"].every((id) => fixed.has(id))) met.push("back");
  return met;
}
