#!/usr/bin/env node
// 出典レジストリの逐語引用を、実際に URL を取得して照合する。
//
// これがこの仕組みの核心。プロンプトで「正確に引用して」と頼むだけでは
// 捏造・言い換え・原文にない語の混入を検出できない。文字列一致なら決定的に取れる。
//
//   pnpm check:sources            全件を照合
//   pnpm check:sources <id>...    指定した出典だけ照合
//   pnpm check:sources --dry-run  読み込めた件数だけ出して終わる（ネットワークに出ない）
//
// sources.ts は TypeScript なので tsx で起動する（package.json の check:sources を参照）。
// ネットワークに出るため vitest には入れない（外部の障害で CI を落とさない）。

import { loadSources } from "./lib/load-sources.mjs";
import {
  closeBrowser,
  fetchText,
  forEachByHost,
  normalize,
  toPlainText,
} from "./lib/source-fetch.mjs";
import { decideOutcome } from "./lib/check-outcome.mjs";

/** 相手の都合で一時的に取れないだけの応答。404や403は出典が動いた合図なので含めない */
const TEMPORARY_STATUSES = new Set([429, 500, 502, 503, 504]);


async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const only = args.filter((a) => !a.startsWith("--"));
  const all = await loadSources();
  if (dryRun) {
    const measuredCount = all.filter((s) => s.kind === "measured").length;
    const quoteCount = all.reduce((n, s) => n + (s.quotes?.length ?? 0), 0);
    console.log(
      `出典 ${all.length} 件（うち実測 ${measuredCount} 件）/ 引用 ${quoteCount} 件を読み込んだ`,
    );
    return;
  }
  const targets = only.length ? all.filter((s) => only.includes(s.id)) : all;

  if (only.length) {
    const unknown = only.filter((id) => !all.some((s) => s.id === id));
    if (unknown.length) {
      console.error(`不明な出典 id: ${unknown.join(", ")}`);
      process.exitCode = 2;
      return;
    }
  }

  let failures = 0;
  let unreachable = 0;
  let checkedQuotes = 0;
  const measured = [];

  measured.push(...targets.filter((s) => s.kind === "measured"));
  const fetchable = targets.filter((s) => s.kind !== "measured");

  // 並行に進むので、1件分の行をためてから一度に出す（別の出典の行が混ざらないように）
  await forEachByHost(fetchable, (s) => s.url, async (s) => {
    const lines = [`\n[${s.id}] ${s.url}`];
    await verifyOne(s, lines);
    console.log(lines.join("\n"));
  });

  async function verifyOne(s, lines) {

    let fetched;
    try {
      fetched = await fetchText(s.url);
    } catch (err) {
      lines.push(`  ✗ 取得できない: ${err.message}`);
      unreachable++;
      return;
    }

    if (fetched.status !== 200) {
      lines.push(`  ✗ HTTP ${fetched.status}`);
      if (TEMPORARY_STATUSES.has(fetched.status)) unreachable++;
      else failures++;
      return;
    }
    lines.push(`  ✓ HTTP 200${fetched.usedMarkdown ? " (markdown)" : ""}`);
    if (fetched.finalUrl && fetched.finalUrl !== s.url) {
      lines.push(`  ! リダイレクト先: ${fetched.finalUrl}`);
    }

    const haystack = normalize(toPlainText(fetched.body, fetched.contentType));
    for (const quote of s.quotes ?? []) {
      checkedQuotes++;
      if (haystack.includes(normalize(quote))) {
        lines.push(`  ✓ 引用一致: ${truncate(quote)}`);
      } else {
        lines.push(`  ✗ 引用が本文に見つからない: ${truncate(quote)}`);
        failures++;
      }
    }
  }

  if (measured.length) {
    console.log(`\n実測の出典（自動照合の対象外・再現コマンドを手で回す）`);
    for (const s of measured) {
      console.log(`\n[${s.id}] ${s.title}`);
      console.log(`  $ ${s.reproduce}`);
    }
  }

  console.log(
    `\n照合した引用 ${checkedQuotes} 件 / 失敗 ${failures} 件 / 一時的に取得できない ${unreachable} 件 / 実測 ${measured.length} 件`,
  );
  if (failures > 0) {
    console.log(
      `\n引用が見つからない場合、原文が変わったか、引用が正確でないかのどちらか。` +
        `\n本文を読み直して、逐語に直すか記述そのものを改めること。`,
    );
  }

  // 一時的に取れなかった分の扱いは、監査の判定の照合（verify-verdicts.mjs）と揃える。
  // 割合が小さければ報告だけにし、多ければ検査が働いていないとみなして落とす
  // 実測の出典だけを指定したときは、取りに行くものが無いので判定しない
  if (fetchable.length === 0 && measured.length > 0) return;
  const { failed, tooManyUnreachable } = decideOutcome({
    mismatched: failures,
    problems: 0,
    unreachable,
    attempted: fetchable.length,
  });
  if (unreachable > 0) {
    console.log(
      tooManyUnreachable
        ? `\n一時的に取得できない出典が多すぎる。検査そのものが機能していない可能性が高い。`
        : `\n一時的に取得できない出典は少数なので、これだけでは落とさない。続けて落ちるなら差し替える。`,
    );
  }
  if (failed) process.exitCode = 1;
}

function truncate(s, n = 72) {
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > n ? `${one.slice(0, n)}…` : one;
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  // 許可リストの出典で起動した chromium を残さない
  .finally(() => closeBrowser());
