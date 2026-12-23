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
    "@tutorials/rust/step-10-totals/**/*.{rs,toml,csv}",
    {
      query: "?raw",
      import: "default",
      eager: true,
    },
  ),
  import.meta.glob<string>("@tutorials/rust/step-09-file/**/*.{rs,toml,csv}", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
);

/** summary.rsの書き方を、TypeScriptのMapで書いたときと並べる */
export const PAIRS = [
  { ts: "(row) => row.month.label()", rust: "|row| row.month.label()" },
  {
    ts: "totals.set(name, (totals.get(name) ?? 0) + row.yen)",
    rust: "*totals.entry(name).or_insert(0) += row.yen",
  },
  {
    ts: "[...totals].map(([name, yen]) => ({ name, yen }))",
    rust: `totals
    .into_iter()
    .map(|(name, yen)| Total { name, yen })
    .collect()`,
  },
  {
    ts: "totals.sort((a, b) => b.yen - a.yen)",
    rust: "totals.sort_by_key(|total| Reverse(total.yen))",
  },
];

export const FIXES = {
  key: {
    title: "演習: 店ごとの箱の名前を作る",
    broken: snippets.fixKey,
    question: "箱の名前を返す関数を、どう直す？",
    choices: [
      {
        snippet: snippets.fixKeyBorrow,
        label: "|row| &row.shop",
        why: "keyは、Stringを返す関数と決めてある。&row.shopは、店名を借りただけの値なので、型が合わない。",
      },
      {
        snippet: snippets.fixKeyPair,
        label: '|row| format!("{} {}円", row.shop, row.yen)',
        why: "format!は新しい文字列を作るので、動く。ただし、箱の名前に金額が入ったため、同じ店が2つに分かれた。",
      },
      {
        snippet: snippets.fixKeyClone,
        label: "|row| row.shop.clone()",
        why: "店名を複製して返すので、明細の行はそのまま残る。同じ店の2件が、1つの箱に入った。",
      },
    ],
  },
} satisfies Record<string, Fix>;
