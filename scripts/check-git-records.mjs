// Gitマニュアルの端末（features/git）が返す出力を、手元のgitで同じ手順を動かした結果と比べる。
// pnpm check:git
//   記録（features/git/records/recorded.json）と、手元のgitの出力が同じかを確かめる
// pnpm check:git --write
//   記録を作り直す
// 端末の部品と記録が同じかは、単体テスト（records/records.test.ts）が確かめる。
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  FLOWS,
  isCompared,
  labelOf,
  maskOutput,
} from "../client/src/features/git/records/flows.ts";
import { gitVersion, replayReal } from "./lib/real-git.mjs";

const RECORD = join(
  resolve(import.meta.dirname, ".."),
  "client/src/features/git/records/recorded.json",
);
/** gitの文は、バージョンで変わることがある。いつも同じバージョンの出力と比べる */
const VERSION = "2.43.0";

const version = gitVersion();
if (version !== VERSION) {
  console.error(
    `git ${VERSION}の出力と比べるため、このバージョンが要る（いまは${version ?? "gitが無い"}）`,
  );
  process.exit(1);
}

const flows = Object.fromEntries(
  Object.entries(FLOWS).map(([name, flow]) => {
    const results = replayReal(flow);
    return [
      name,
      flow.steps.map((step, i) => ({
        step: labelOf(step),
        ...(isCompared(step)
          ? { ok: results[i].ok, output: maskOutput(results[i].output) }
          : {}),
      })),
    ];
  }),
);
const next = `${JSON.stringify({ git: VERSION, flows }, null, 2)}\n`;
const steps = Object.values(flows).flat().length;

if (process.argv.includes("--write")) {
  writeFileSync(RECORD, next);
  console.log(`${Object.keys(flows).length}個の流れ（${steps}手順）を記録した`);
} else if (!existsSync(RECORD) || readFileSync(RECORD, "utf8") !== next) {
  const old = existsSync(RECORD)
    ? JSON.parse(readFileSync(RECORD, "utf8")).flows
    : {};
  for (const [name, list] of Object.entries(flows))
    list.forEach((item, i) => {
      if (JSON.stringify(item) !== JSON.stringify(old[name]?.[i]))
        console.error(
          `${name} の${i + 1}番目: ${item.step}\n--- 記録\n${old[name]?.[i]?.output ?? "（無い）"}\n--- 手元のgit\n${item.output ?? ""}\n`,
        );
    });
  console.error(
    "記録と違う。手順を変えたときは「pnpm check:git --write」で取り直す",
  );
  process.exit(1);
} else
  console.log(
    `${Object.keys(flows).length}個の流れ（${steps}手順）が記録と同じ`,
  );
