import { withOutputs, withResults } from "../core/records";
import { stepFiles } from "../core/step-files";
import type { Fix } from "../ui/FixLab";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const snippets = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FILES = stepFiles(
  import.meta.glob<string>(
    "@tutorials/rust/step-08-result/**/*.{rs,toml,csv}",
    {
      query: "?raw",
      import: "default",
      eager: true,
    },
  ),
  import.meta.glob<string>(
    "@tutorials/rust/step-07-option/**/*.{rs,toml,csv}",
    {
      query: "?raw",
      import: "default",
      eager: true,
    },
  ),
);

export const FIXES = {
  find: {
    title: "演習: 無い列の名前を伝える",
    broken: snippets.fixFind,
    question: "positionの後ろの?を、どう直す？",
    choices: [
      {
        snippet: snippets.fixFindUnwrap,
        label: ".unwrap()",
        why: "unwrapは、必ずあるとみなして中身を取り出す。無い列を探すと、そこでプログラムが止まる。",
      },
      {
        snippet: snippets.fixFindReason,
        label: '.ok_or("列が見つかりません")?',
        why: "止まらずに理由が返る。ただし、どの列が足りないのかは分からない。",
      },
      {
        snippet: snippets.fixFindName,
        label: '.ok_or(format!("「{name}」の列が見つかりません"))?',
        why: "Noneを、探した列の名前が入ったErrに変えてから返す。呼び出し元は、受け取った理由をそのまま表示できる。",
      },
    ],
  },
} satisfies Record<string, Fix>;
