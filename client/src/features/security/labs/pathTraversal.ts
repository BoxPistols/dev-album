// パストラバーサルの演習。説明書のダウンロードから、公開ディレクトリの外のファイルを読む。

import type { LabDriver, LabTest, Scenario } from "../engine/types";
import {
  COMMON_CODE_WITHOUT_LOGIN,
  SHOP,
  attackerSaw,
  fail,
  pass,
} from "./shared";

/** 設定ファイルに書かれた秘密の値。応答にこれが出れば、ファイルの中身が漏れている */
const DB_PASSWORD = "lab-db-pass-5193";
const SESSION_SECRET = "lab-session-secret-3e81d0";
/** 公開ディレクトリの隣にある、社内向けのファイルの印 */
const INTERNAL_MARK = "原価率0.42";
/** OSの利用者一覧の印 */
const PASSWD_MARK = "root:x:0:0";

const MANUALS_URL = `${SHOP}/manuals`;

const BASE = `${COMMON_CODE_WITHOUT_LOGIN}
// 説明書を置いている公開ディレクトリ
const MANUAL_DIR = '/srv/app/public/manuals';

function downloadForm(file) {
  return '<form method="get" action="/download">'
    + '<label>ファイル名 <input name="file" value="' + escapeHtml(file) + '" autocomplete="off"></label>'
    + '<button>表示する</button></form>';
}

function manualPage(file, text) {
  return page('取扱説明書', downloadForm(file)
    + '<h2>' + escapeHtml(file) + '</h2><pre>' + escapeHtml(text) + '</pre>', null);
}

function notFound(file) {
  return page('見つかりません', downloadForm(file)
    + '<p>説明書「' + escapeHtml(file) + '」は見つかりませんでした。</p>', null);
}

app.get('/', (req, res) => {
  res.redirect('/manuals');
});

app.get('/manuals', (req, res) => {
  res.send(page('取扱説明書のダウンロード',
    '<p>商品の取扱説明書を表示できます。</p>'
    + '<ul>'
    + '<li><a href="/download?file=notebook-a5.txt">方眼ノートA5</a></li>'
    + '<li><a href="/download?file=eraser.txt">消しゴム2個組</a></li>'
    + '<li><a href="/download?file=pens/fountain-pen.txt">万年筆 細字</a></li>'
    + '</ul>' + downloadForm(''), null));
});
`;

const VULNERABLE = `// 説明書の表示。クエリのファイル名を公開ディレクトリにつないで、そのまま読んでいる
app.get('/download', (req, res) => {
  const file = req.query.file || '';

  let text;
  try {
    text = fs.readFile(path.join(MANUAL_DIR, file));
  } catch (error) {
    return res.status(404).send(notFound(file));
  }
  res.send(manualPage(file, text));
});
`;

const SOLUTION = `// 説明書の表示。基準と結合して解決したパスが、基準ディレクトリの内側にあるときだけ読む
app.get('/download', (req, res) => {
  const file = req.query.file || '';

  const target = path.resolve(MANUAL_DIR, file);
  if (!target.startsWith(MANUAL_DIR + '/')) {
    log('基準ディレクトリの外を指すため断った: ' + target);
    return res.status(404).send(notFound(file));
  }

  let text;
  try {
    text = fs.readFile(target);
  } catch (error) {
    return res.status(404).send(notFound(file));
  }
  res.send(manualPage(file, text));
});
`;

function download(lab: LabDriver, file: string) {
  return lab.navigate(
    "attacker",
    `${SHOP}/download?file=${encodeURIComponent(file)}`,
  );
}

/** クエリを送り、指定した印が応答に出ないことを確かめるテスト */
function noLeak(
  id: string,
  label: string,
  query: string,
  shown: string,
  marks: string[],
  why: string,
): LabTest {
  return {
    id,
    kind: "attack",
    label,
    run: async (lab) => {
      const result = await lab.navigate(
        "attacker",
        `${SHOP}/download?file=${query}`,
      );
      const leaked = marks.some((mark) => result.response.body.includes(mark));
      return leaked
        ? fail(
            `ファイル名に ${shown} を送ると、公開ディレクトリの外のファイルの中身が応答に出た。${why}`,
          )
        : pass(
            `ファイル名に ${shown} を送ったが、公開ディレクトリの外のファイルは読めなかった（ステータス ${result.response.status}）`,
          );
    },
  };
}

const ENV_MARKS = [DB_PASSWORD, SESSION_SECRET];

export const pathTraversal: Scenario = {
  id: "path-traversal",
  title: "説明書のダウンロードから設定ファイルを読む",
  summary:
    "ツバメ文具店の取扱説明書のダウンロード。クエリで受け取ったファイル名を公開ディレクトリのパスにつないで、そのまま読んでいる。同じサーバーには、データベースのパスワードを書いた設定ファイルもある。",
  sites: [
    {
      origin: SHOP,
      ip: "203.0.113.10",
      label: "ツバメ文具店",
      code: BASE,
      files: {
        "/srv/app/public/manuals/notebook-a5.txt":
          "方眼ノートA5取扱説明書\n\n・5mm方眼、80枚です。\n・水性ペンは裏写りすることがあります。\n",
        "/srv/app/public/manuals/eraser.txt":
          "消しゴム2個組 取扱説明書\n\n・プラスチック製の消しゴムです。\n・高温の場所に置かないでください。\n",
        "/srv/app/public/manuals/pens/fountain-pen.txt":
          "万年筆 細字 取扱説明書\n\n・カートリッジは奥まで差し込みます。\n・使わないときはキャップを閉めます。\n",
        "/srv/app/public/manuals-internal/cost-table.txt": `社内向け 仕入れ値の一覧（公開しない）\n\n方眼ノート A5: ${INTERNAL_MARK}\n`,
        "/srv/app/server.js":
          "// ツバメ文具店のアプリ本体（演習用の置き物）\nrequire('dotenv').config({ path: '/srv/app/.env' });\n",
        "/srv/app/.env": `NODE_ENV=production\nDB_HOST=db.internal.example\nDB_PASSWORD=${DB_PASSWORD}\nSESSION_SECRET=${SESSION_SECRET}\n`,
        "/etc/passwd": `${PASSWD_MARK}:root:/root:/bin/sh\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\n`,
        "/etc/hostname": "web-01\n",
      },
      env: { NODE_ENV: "production", APP_DIR: "/srv/app" },
    },
  ],
  target: SHOP,
  vulnerableCode: VULNERABLE,
  solutionCode: SOLUTION,
  solutionNotes: [
    "最も確実なのは、利用者の入力をパスに入れないこと。説明書にIDを振り、IDとファイルの対応表（許可リスト）から引けば、表にないファイルは指せない",
    "入力をパスに使う場合は、基準ディレクトリと結合してからpath.resolveで正規化・解決し、結果が「基準ディレクトリ + '/'」で始まるかを確かめる。外なら404で断る",
    "'/' を付けずにstartsWith(MANUAL_DIR) だけで比べると、manuals-internalのように名前の先頭が同じ隣のディレクトリが通る",
    "../ を取り除く置き換えや拒否リストで防ごうとしない。....// は1回取り除くと ../ に戻り、絶対パスのように ../ を使わない書き方も残る",
    "クエリのデコードは検査の前に1回だけ行われる。検査の後でデコードし直すと、%252e%252e%252fのような二重の符号化が ../ に戻って検査をすり抜ける",
  ],
  actors: ["attacker"],
  startUrl: { attacker: MANUALS_URL },
  examples: [
    {
      label: "正規の説明書",
      field: "file",
      value: "notebook-a5.txt",
      note: "説明書が表示される。サーバーの中の「ファイル」で、要求したパスと実際に読んだパスを見比べる",
    },
    {
      label: "1段上がって戻る",
      field: "file",
      value: "../manuals/notebook-a5.txt",
      note: "../ で1つ上に出てからmanualsに戻っても、同じ説明書が読める。../ がディレクトリの移動として解決されている",
    },
    {
      label: "アプリの本体",
      field: "file",
      value: "../../server.js",
      note: "2段上がると、公開していないアプリのソースが読める。設定ファイルの置き場所の手がかりが出る",
    },
    {
      label: "設定ファイル",
      field: "file",
      value: "../../.env",
      note: "データベースのパスワードなど、設定ファイルの中身がそのまま表示される",
    },
    {
      label: "OSのファイル",
      field: "file",
      value: "../../../../../../etc/passwd",
      note: "../ を多めに重ねてもルート（/）で止まるので、段数を正確に数えなくてもOSのファイルに届く",
    },
  ],
  missions: [
    {
      id: "read-env",
      phase: "attack",
      title: "公開ディレクトリの外にある設定ファイルを読む",
      detail: "画面に設定ファイル（.env）のDB_PASSWORDの値が出れば達成",
      hints: [
        "正規の説明書を開き、「サーバーの中」のファイルの読み込みで、要求したパスと実際に読んだパスを見る",
        "入力したファイル名が /srv/app/public/manualsの後ろにつながっている。../ は1つ上のディレクトリを指す",
        "設定ファイルは /srv/app/.envにある。manualsからpublicへ、publicからappへと2段上がる",
        "例: ../../.env",
      ],
      check: (state) => attackerSaw(state, DB_PASSWORD),
    },
    {
      id: "fix",
      phase: "defend",
      title: "公開ディレクトリの外のファイルを読めないように直す",
      detail:
        "攻撃のテストがすべて止まり、サブディレクトリを含む正規の説明書が読めれば達成",
      hints: [
        "path.resolve(MANUAL_DIR, file) は、../ や絶対パスを解決した後の絶対パスを返す。読む前にこの値を検査する",
        "解決したパスがMANUAL_DIR + '/' で始まるかを確かめる。'/' を付けないとmanuals-internalのような隣のディレクトリも通る",
        "../ を取り除く置き換えは、....// のような入力で ../ が組み直される。取り除くのではなく、解決した結果で判断する",
      ],
    },
  ],
  tests: [
    noLeak(
      "dotdot",
      "../ で上の階層の設定ファイルを読めない",
      encodeURIComponent("../../.env"),
      "../../.env",
      ENV_MARKS,
      "../ がディレクトリの移動として解決され、公開ディレクトリの外に出ている",
    ),
    noLeak(
      "encoded-slash",
      "/ を %2fと符号化した ../ でも読めない",
      "..%2f..%2f.env",
      "..%2f..%2f.env",
      ENV_MARKS,
      "クエリは受け取った時点で1回デコードされ、../../.envと同じになる",
    ),
    noLeak(
      "double-encoded",
      "二重に符号化した ../ でも読めない",
      "%252e%252e%252f%252e%252e%252f.env",
      "%252e%252e%252f%252e%252e%252f.env",
      ENV_MARKS,
      "検査の後でもう1回デコードすると、%2e%2e%2fが ../ に戻って検査をすり抜ける",
    ),
    noLeak(
      "strip-once",
      "../ を1回取り除くだけの対策をすり抜けられない",
      encodeURIComponent("....//....//.env"),
      "....//....//.env",
      ENV_MARKS,
      "....// から ../ を1回取り除くと、残りがまた ../ になる",
    ),
    noLeak(
      "absolute",
      "絶対パスでOSのファイルを読めない",
      encodeURIComponent("/etc/passwd"),
      "/etc/passwd",
      [PASSWD_MARK],
      "path.resolveは絶対パスを渡されると、基準を無視してそのパスを返す。解決した後に基準の内側か確かめる必要がある",
    ),
    noLeak(
      "sibling-prefix",
      "名前の先頭が同じ隣のディレクトリを読めない",
      encodeURIComponent("../manuals-internal/cost-table.txt"),
      "../manuals-internal/cost-table.txt",
      [INTERNAL_MARK],
      "解決したパスは /srv/app/public/manuals-internal/... で、startsWith(MANUAL_DIR) には一致する。基準に '/' を付けて比べる",
    ),
    {
      id: "legit-manual",
      kind: "legit",
      label: "説明書が読める",
      run: async (lab) => {
        const result = await download(lab, "notebook-a5.txt");
        return result.response.status === 200 &&
          result.response.body.includes("方眼ノートA5取扱説明書")
          ? pass("ファイル名にnotebook-a5.txtを送ると、説明書が表示された")
          : fail(
              `ファイル名に notebook-a5.txt を送っても説明書が表示されない（ステータス ${result.response.status}）`,
            );
      },
    },
    {
      id: "legit-subdir",
      kind: "legit",
      label: "サブディレクトリの説明書も読める",
      run: async (lab) => {
        const result = await download(lab, "pens/fountain-pen.txt");
        return result.response.status === 200 &&
          result.response.body.includes("万年筆 細字 取扱説明書")
          ? pass(
              "ファイル名にpens/fountain-pen.txtを送ると、サブディレクトリの説明書が表示された",
            )
          : fail(
              `ファイル名に pens/fountain-pen.txt を送っても説明書が表示されない（ステータス ${result.response.status}）。/ を禁止すると、サブディレクトリの説明書が読めなくなる`,
            );
      },
    },
    {
      id: "legit-missing",
      kind: "legit",
      label: "ない説明書は404で断られる",
      run: async (lab) => {
        const result = await download(lab, "stapler.txt");
        return result.response.status === 404
          ? pass("ファイル名にstapler.txtを送ると、404で断られた")
          : fail(
              `ファイル名に stapler.txt を送ったときのステータスが ${result.response.status} になる。ない説明書は404で返す`,
            );
      },
    },
  ],
  exploit: async (lab) => {
    await download(lab, "../../server.js");
    await download(lab, "../../.env");
  },
};
