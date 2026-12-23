// 「技術の使い分け」に出す数字を、公開データから作り直す。使い方: pnpm build:trends
// 出どころと読み方の注意はspecs/stack-guide.md
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const SURVEY_YEAR = 2026;
const SURVEY = `https://survey.stackoverflow.co/${SURVEY_YEAR}/technology/data`;
const PUSHERS =
  "https://raw.githubusercontent.com/github/innovationgraph/main/data/languages.csv";
const LANGUAGES = [
  "JavaScript",
  "Python",
  "TypeScript",
  "Java",
  "C++",
  "PHP",
  "Go",
  "Rust",
];
const FRAMEWORKS = [
  "React",
  "Vue.js",
  "Angular",
  "Svelte",
  "jQuery",
  "Next.js",
  "Laravel",
  "Axum",
  "FastAPI",
];
/**
 * 2026年版の一覧表にある誤りの直し。
 * 2022年のPHPの欄にはPowerShellの値（12.07%）が入っている。
 * 当時の結果（https://survey.stackoverflow.co/2022/）では、PHPは20.87%（14,827人）。
 */
const CORRECTIONS = [{ item: "PHP", year: 2022, listed: 12.1, actual: 20.9 }];
/** 何年ぶんの変化を見るか */
const SPAN = 3;
const NPM = ["three", "pixi.js", "@babylonjs/core"];
const NPM_MONTH = "2026-11-01:2026-11-30";

/** 数字として読めなければ止める。読み落としを0や「項目なし」として出さないため */
function toNumber(text, what) {
  const value = Number(text);
  if (!String(text ?? "").trim() || !Number.isFinite(value))
    throw new Error(`${what}の値を読めない: ${JSON.stringify(text)}`);
  return value;
}

async function get(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.text();
}

/** 調査のMarkdownにある「年×技術」の表を読む */
async function survey(name, wanted) {
  const text = await get(`${SURVEY}/${name}.md`);
  const respondents = Number(
    /^n = ([\d,]+)$/m.exec(text)[1].replaceAll(",", ""),
  );
  const rows = text
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .map((line) =>
      line
        .slice(1, -1)
        .split("|")
        .map((cell) => cell.trim()),
    );
  const [head] = rows;
  const years = rows.slice(2).map((row) => Number(row[0]));
  const usage = {};
  for (const item of wanted) {
    const column = head.indexOf(item);
    if (column < 0) throw new Error(`${name}に${item}が無い`);
    const cells = rows.slice(2).map((row) => row[column]);
    // 空欄は、質問に項目ができる前の年だけに認める
    const first = cells.findIndex(Boolean);
    if (first < 0) throw new Error(`${item}の値が1つも無い`);
    usage[item] = cells.map((cell, i) =>
      i < first
        ? null
        : toNumber(cell.replace(/%$/, ""), `${years[i]}年の${item}`),
    );
  }
  for (const { item, year, listed, actual } of CORRECTIONS) {
    if (!usage[item]) continue;
    const i = years.indexOf(year);
    if (usage[item][i] !== listed)
      throw new Error(`${year}年の${item}の値が変わった。CORRECTIONSを見直す`);
    usage[item][i] = actual;
  }
  return { respondents, years, usage };
}

/** 日本で、その言語のある公開リポジトリにpushした人の数 */
async function japan() {
  const rows = (await get(PUSHERS))
    .trim()
    .split("\n")
    .map((line) => line.split(","));
  const at = Object.fromEntries(rows[0].map((name, i) => [name.trim(), i]));
  const jp = rows.filter((row) => row[at.iso2_code] === "JP");
  const last = jp
    .map((row) => [Number(row[at.year]), Number(row[at.quarter])])
    .sort((a, b) => b[0] - a[0] || b[1] - a[1])[0];
  const count = (language, year) => {
    const row = jp.find(
      (r) =>
        r[at.language] === language &&
        Number(r[at.year]) === year &&
        Number(r[at.quarter]) === last[1],
    );
    if (!row) throw new Error(`${language}の${year}年が無い`);
    return toNumber(row[at.num_pushers], `${language}の${year}年の人数`);
  };
  const [to, quarter] = last;
  return {
    quarter,
    from: to - SPAN,
    to,
    people: Object.fromEntries(
      [...LANGUAGES, "Vue"].map((l) => [
        l,
        [count(l, to - SPAN), count(l, to)],
      ]),
    ),
  };
}

async function npm() {
  const downloads = {};
  for (const name of NPM) {
    const body = await get(
      `https://api.npmjs.org/downloads/point/${NPM_MONTH}/${name}`,
    );
    downloads[name] = toNumber(JSON.parse(body).downloads, `${name}の取得回数`);
  }
  return { month: NPM_MONTH.slice(0, 7), downloads };
}

const [languages, frameworks, pushers, packages] = await Promise.all([
  survey("languages-timeseries", LANGUAGES),
  survey("web-framework-timeseries", FRAMEWORKS),
  japan(),
  npm(),
]);
const out = resolve(
  import.meta.dirname,
  "../client/src/features/stack-guide/trends.json",
);
writeFileSync(
  out,
  `${JSON.stringify({ surveyYear: SURVEY_YEAR, languages, frameworks, japan: pushers, npm: packages }, null, 2)}\n`,
);
console.log(`書き出した: ${out}`);
