// 使い方: node merge.mjs <差分のファイル> codex=<結果.json> agy=<結果.json>
// 近い行への指摘を1つにまとめ、引用したコードが本当にあるかを確かめる
import { readFileSync } from "node:fs";

const NEAR = 3;
const RANK = { high: 0, medium: 1, low: 2 };
const [diffPath, ...inputs] = process.argv.slice(2);
const diff = readFileSync(diffPath, "utf8");

const read = (path) => {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
};

const groups = [];
for (const input of inputs) {
  const at = input.indexOf("=");
  const who = input.slice(0, at);
  const { findings } = JSON.parse(readFileSync(input.slice(at + 1), "utf8"));
  for (const finding of findings) {
    const quote = String(finding.evidence ?? "").trim();
    const found =
      quote !== "" &&
      (read(finding.file).includes(quote) || diff.includes(quote));
    const file = String(finding.file ?? "").replace(/^\.\//, "");
    const item = { ...finding, file, who, found };
    const same = groups.find(
      ([first]) =>
        first.file === item.file && Math.abs(first.line - item.line) <= NEAR,
    );
    if (same) same.push(item);
    else groups.push([item]);
  }
}

const rank = (group) => Math.min(...group.map((f) => RANK[f.severity]));
groups.sort((a, b) => rank(a) - rank(b));

const readers = inputs.map((input) => input.split("=")[0]);
console.log(`# 指摘: ${groups.length}件（読んだCLI: ${readers.join("、")}）\n`);
for (const group of groups) {
  console.log(`## ${group[0].file}:${group[0].line}`);
  for (const f of group) {
    const mark = f.found ? "" : "【引用なし】";
    console.log(`- ${f.who} [${f.severity}] ${mark}${f.claim}`);
    console.log(`  確かめ方: ${f.check}`);
  }
  console.log("");
}
